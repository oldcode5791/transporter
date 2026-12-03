import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import type { Request, Response } from "express";
import { parseHTML } from "linkedom";
import { Readability } from "@mozilla/readability";
import DOMPurify from "dompurify";
import { generateHeaders } from "./headers";

export interface ExtractResult {
  title: string;
  content: string;
  author?: string;
  published?: string;
  excerpt?: string;
  siteName?: string;
  wordCount: number;
  readingTimeMinutes: number;
  finalUrl: string;
}

type ExtractOutcome =
  | { ok: true; data: ExtractResult }
  | { ok: false; status: number; error: string };

const FETCH_TIMEOUT_MS = 15_000;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const WORDS_PER_MINUTE = 238;

const BLOCKED_HOSTNAMES = new Set(["localhost", "localhost.localdomain"]);

// Initialize DOMPurify once against a Linkedom window (required when running under Node.js).
const { window: purifyWindow } = parseHTML("<!DOCTYPE html><html><body></body></html>");
const purify = DOMPurify(purifyWindow as unknown as Parameters<typeof DOMPurify>[0]);

// Force external links inside extracted articles to open safely without window.opener access.
purify.addHook("afterSanitizeAttributes", (node) => {
  if (node.tagName === "A" && node.hasAttribute("href")) {
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener noreferrer");
  }
});

/**
 * Returns true if an IPv4 or IPv6 address belongs to loopback, private,
 * link-local, carrier-grade NAT, or unspecified ranges (SSRF protection).
 */
function isPrivateIp(ip: string): boolean {
  const normalized = ip.toLowerCase();

  // Handle IPv4-mapped IPv6 addresses such as ::ffff:127.0.0.1
  if (normalized.startsWith("::ffff:")) {
    return isPrivateIp(normalized.slice("::ffff:".length));
  }

  const version = isIP(normalized);
  if (version === 4) {
    const [a, b] = normalized.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // Link-local & cloud metadata (169.254.169.254)
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT (RFC 6598)
    if (a >= 224) return true; // Multicast & reserved
    return false;
  }

  if (version === 6) {
    if (normalized === "::1" || normalized === "::") return true;
    if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // ULA fc00::/7
    if (
      normalized.startsWith("fe8") ||
      normalized.startsWith("fe9") ||
      normalized.startsWith("fea") ||
      normalized.startsWith("feb")
    ) {
      return true; // Link-local fe80::/10
    }
    return false;
  }

  return true;
}

/**
 * Validates that a URL uses http/https, has no embedded credentials, and resolves
 * exclusively to public IP addresses so the server cannot be used for SSRF.
 */
async function validatePublicUrl(rawUrl: string): Promise<{ url?: URL; error?: string }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { error: "Please enter a valid http:// or https:// URL." };
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    return { error: "Only http:// and https:// URLs are supported." };
  }

  if (parsed.username || parsed.password) {
    return { error: "URLs with embedded credentials are not allowed." };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    return { error: "Local and private network addresses cannot be fetched." };
  }

  if (isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      return { error: "Private or loopback IP addresses cannot be fetched." };
    }
    return { url: parsed };
  }

  if (!hostname.includes(".")) {
    return { error: "Please enter a full domain name (for example, example.com)." };
  }

  try {
    const records = await lookup(hostname, { all: true });
    if (records.length === 0 || records.some((r) => isPrivateIp(r.address))) {
      return { error: "This host resolves to a private network address and was blocked." };
    }
  } catch {
    return { error: "Could not resolve that domain name. Check the URL and try again." };
  }

  return { url: parsed };
}

/**
 * Reads a fetch Response body as UTF-8 text while enforcing a strict byte ceiling
 * so oversized payloads cannot exhaust server memory.
 */
async function readBoundedText(response: globalThis.Response, maxBytes: number): Promise<string | null> {
  const contentLength = Number(response.headers.get("content-length") || "0");
  if (contentLength > maxBytes) return null;

  if (!response.body) return "";

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    // eslint-disable-next-line no-await-in-loop -- Streaming body chunks sequentially to enforce byte cap.
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      // eslint-disable-next-line no-await-in-loop -- Cancel stream immediately before exiting loop.
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder("utf-8", { fatal: false }).decode(combined);
}

/**
 * Fetches an HTML document while manually validating every redirect hop against
 * SSRF rules and enforcing a 15-second timeout and 5 MB size cap.
 */
async function fetchSafeHtml(
  initialUrl: URL
): Promise<{ ok: true; html: string; finalUrl: string } | { ok: false; status: number; error: string }> {
  let currentUrl = initialUrl;
  const headers = generateHeaders();

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let response: globalThis.Response;
    try {
      // eslint-disable-next-line no-await-in-loop -- Redirect hops must be validated sequentially.
      response = await fetch(currentUrl.href, {
        headers,
        redirect: "manual",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === "TimeoutError";
      return {
        ok: false,
        status: isTimeout ? 504 : 502,
        error: isTimeout
          ? "The site took too long to respond (15s timeout)."
          : "Could not reach that site. It may be down or blocking automated requests.",
      };
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) {
        return { ok: false, status: 502, error: "The site returned an incomplete redirect." };
      }
      let nextUrl: URL;
      try {
        nextUrl = new URL(location, currentUrl);
      } catch {
        return { ok: false, status: 502, error: "The site redirected to an invalid URL." };
      }
      // eslint-disable-next-line no-await-in-loop -- Validate each redirect target before following.
      const check = await validatePublicUrl(nextUrl.href);
      if (!check.url) {
        return { ok: false, status: 400, error: check.error || "Redirect target was blocked." };
      }
      currentUrl = check.url;
      continue;
    }

    if (!response.ok) {
      return {
        ok: false,
        status: 502,
        error: `The site returned HTTP ${response.status}. It may require a login or block article readers.`,
      };
    }

    const contentType = response.headers.get("content-type") || "";
    if (
      contentType &&
      !contentType.includes("text/html") &&
      !contentType.includes("application/xhtml+xml") &&
      !contentType.includes("text/plain")
    ) {
      return {
        ok: false,
        status: 400,
        error: "That URL does not point to an HTML web page.",
      };
    }

    // eslint-disable-next-line no-await-in-loop -- Only reached on the final non-redirect response.
    const html = await readBoundedText(response, MAX_RESPONSE_BYTES);
    if (html === null) {
      return { ok: false, status: 413, error: "The page is too large to extract (over 5 MB)." };
    }

    return { ok: true, html, finalUrl: currentUrl.href };
  }

  return { ok: false, status: 502, error: "Too many redirects while fetching that URL." };
}

/**
 * Rewrites relative href and src attributes in the parsed DOM against the article's
 * final URL so links and images still resolve after extraction.
 */
function resolveRelativeUrls(document: ReturnType<typeof parseHTML>["document"], baseUrl: string): void {
  for (const anchor of document.querySelectorAll("a[href]")) {
    const href = anchor.getAttribute("href");
    if (!href) continue;
    try {
      const resolved = new URL(href, baseUrl);
      if (["http:", "https:"].includes(resolved.protocol)) {
        anchor.setAttribute("href", resolved.href);
      } else {
        anchor.removeAttribute("href");
      }
    } catch {
      anchor.removeAttribute("href");
    }
  }

  for (const img of document.querySelectorAll("img")) {
    const rawSrc = img.getAttribute("src") || img.getAttribute("data-src");
    if (!rawSrc) continue;
    if (rawSrc.startsWith("data:image/")) {
      img.setAttribute("src", rawSrc);
      continue;
    }
    try {
      const resolved = new URL(rawSrc, baseUrl);
      if (["http:", "https:"].includes(resolved.protocol)) {
        img.setAttribute("src", resolved.href);
      } else {
        img.removeAttribute("src");
      }
    } catch {
      img.removeAttribute("src");
    }
  }
}

/**
 * Extracts a publication date from standard HTML meta tags when Readability's
 * own publishedTime field is empty.
 */
function extractMetaPublishedDate(document: ReturnType<typeof parseHTML>["document"]): string | undefined {
  const selectors = [
    'meta[property="article:published_time"]',
    'meta[name="pubdate"]',
    'meta[name="publishdate"]',
    'meta[name="date"]',
    'meta[itemprop="datePublished"]',
    "time[datetime]",
  ];

  for (const selector of selectors) {
    const el = document.querySelector(selector);
    const value = el?.getAttribute("content") || el?.getAttribute("datetime");
    if (value && value.trim()) return value.trim();
  }

  return undefined;
}

/**
 * Fetches, extracts, and sanitizes an article from a public URL.
 */
export async function extractArticle(rawUrl: string): Promise<ExtractOutcome> {
  const validation = await validatePublicUrl(rawUrl);
  if (!validation.url) {
    return { ok: false, status: 400, error: validation.error || "Invalid URL." };
  }

  const fetched = await fetchSafeHtml(validation.url);
  if (!fetched.ok) return fetched;

  if (fetched.html.length < 100) {
    return { ok: false, status: 422, error: "The page returned too little content to extract." };
  }

  const { document } = parseHTML(fetched.html);
  const metaPublished = extractMetaPublishedDate(document);
  resolveRelativeUrls(document, fetched.finalUrl);

  const reader = new Readability(document as unknown as Document, {
    charThreshold: 200,
  });

  const article = reader.parse();
  if (!article || !article.content) {
    return {
      ok: false,
      status: 422,
      error: "Could not find a readable article on that page.",
    };
  }

  const sanitized = purify.sanitize(article.content, {
    ALLOWED_TAGS: [
      "h1", "h2", "h3", "h4", "h5", "h6",
      "hgroup", "p", "blockquote", "ul", "ol", "li",
      "a", "img", "figure", "figcaption", "pre", "code",
      "strong", "em", "b", "i", "mark", "small", "sub", "sup",
      "hr", "br", "table", "thead", "tbody", "tr", "th", "td",
    ],
    ALLOWED_ATTR: ["href", "src", "alt", "title", "rel", "target", "width", "height", "cite"],
  });

  const textContent = article.textContent || "";
  const wordCount = textContent.trim().split(/\s+/).filter(Boolean).length;

  return {
    ok: true,
    data: {
      title: article.title || "Untitled Article",
      content: sanitized,
      author: article.byline || undefined,
      published: article.publishedTime || metaPublished || undefined,
      excerpt: article.excerpt || undefined,
      siteName: article.siteName || undefined,
      wordCount,
      readingTimeMinutes: Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE)),
      finalUrl: fetched.finalUrl,
    },
  };
}

/**
 * Express route handler for POST /api/extract.
 */
export function extractHandler(req: Request, res: Response): void {
  const { url } = req.body as { url?: unknown };
  if (typeof url !== "string" || !url.trim()) {
    res.status(400).json({ error: "Missing or invalid 'url' in request body." });
    return;
  }

  extractArticle(url.trim())
    .then((outcome) => {
      if (!outcome.ok) {
        res.status(outcome.status).json({ error: outcome.error });
        return;
      }
      res.json(outcome.data);
    })
    .catch((err) => {
      console.error("Extraction error:", err);
      res.status(500).json({ error: "Internal server error during extraction." });
    });
}
