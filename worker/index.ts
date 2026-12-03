import { parseHTML } from "linkedom";
import { Readability } from "@mozilla/readability";
import DOMPurify from "dompurify";
import { generateHeaders } from "../server/headers";

export interface Env {
  ASSETS?: {
    fetch: (request: Request) => Promise<Response>;
  };
}

interface ExtractResult {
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

const FETCH_TIMEOUT_MS = 15_000;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const WORDS_PER_MINUTE = 238;

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const BLOCKED_HOSTNAMES = new Set(["localhost", "localhost.localdomain"]);

// Initialize DOMPurify once against Linkedom's DOM for the Worker isolate.
const { window: purifyWindow } = parseHTML("<!DOCTYPE html><html><body></body></html>");
const purify = DOMPurify(purifyWindow as unknown as Parameters<typeof DOMPurify>[0]);

purify.addHook("afterSanitizeAttributes", (node) => {
  if (node.tagName === "A" && node.hasAttribute("href")) {
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener noreferrer");
  }
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

/**
 * Checks whether a literal IPv4/IPv6 hostname belongs to private, loopback, or
 * link-local ranges so the Worker cannot be abused for SSRF.
 */
function isPrivateHostLiteral(host: string): boolean {
  const clean = host.replace(/^\[|\]$/g, "").toLowerCase();
  if (clean.startsWith("::ffff:")) return isPrivateHostLiteral(clean.slice("::ffff:".length));
  if (clean === "::1" || clean === "::") return true;
  if (clean.startsWith("fc") || clean.startsWith("fd") || /^fe[89ab]/.test(clean)) return true;

  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(clean);
  if (!ipv4) return false;
  const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

function validatePublicUrl(rawUrl: string): { url?: URL; error?: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { error: "Please enter a valid http:// or https:// URL." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { error: "Only http:// and https:// URLs are supported." };
  }

  if (parsed.username || parsed.password) {
    return { error: "URLs with embedded credentials are not allowed." };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return { error: "Local and private network addresses cannot be fetched." };
  }

  if (isPrivateHostLiteral(host)) {
    return { error: "Private or loopback IP addresses cannot be fetched." };
  }

  if (!host.includes(".")) {
    return { error: "Please enter a full domain name (for example, example.com)." };
  }

  return { url: parsed };
}

async function readBoundedText(response: Response, maxBytes: number): Promise<string | null> {
  const contentLength = Number(response.headers.get("content-length") || "0");
  if (contentLength > maxBytes) return null;
  if (!response.body) return "";

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    // eslint-disable-next-line no-await-in-loop -- Stream chunks sequentially to enforce byte cap.
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      // eslint-disable-next-line no-await-in-loop -- Cancel stream before returning.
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

function resolveRelativeUrls(document: ReturnType<typeof parseHTML>["document"], baseUrl: string): void {
  for (const anchor of document.querySelectorAll("a[href]")) {
    const href = anchor.getAttribute("href");
    if (!href) continue;
    try {
      const resolved = new URL(href, baseUrl);
      if (resolved.protocol === "http:" || resolved.protocol === "https:") {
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
      if (resolved.protocol === "http:" || resolved.protocol === "https:") {
        img.setAttribute("src", resolved.href);
      } else {
        img.removeAttribute("src");
      }
    } catch {
      img.removeAttribute("src");
    }
  }
}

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

async function handleExtract(request: Request): Promise<Response> {
  let body: { url?: unknown };
  try {
    body = (await request.json()) as { url?: unknown };
  } catch {
    return jsonResponse({ error: "Request body must be valid JSON." }, 400);
  }

  if (typeof body.url !== "string" || !body.url.trim()) {
    return jsonResponse({ error: "Missing or invalid 'url' in request body." }, 400);
  }

  const initial = validatePublicUrl(body.url.trim());
  if (!initial.url) {
    return jsonResponse({ error: initial.error || "Invalid URL." }, 400);
  }

  let currentUrl = initial.url;
  const headers = generateHeaders();
  let html = "";

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let upstream: Response;
    try {
      // eslint-disable-next-line no-await-in-loop -- Validate each redirect hop sequentially.
      upstream = await fetch(currentUrl.href, {
        headers,
        redirect: "manual",
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === "TimeoutError";
      return jsonResponse(
        {
          error: isTimeout
            ? "The site took too long to respond (15s timeout)."
            : "Could not reach that site. It may be down or blocking automated requests.",
        },
        isTimeout ? 504 : 502
      );
    }

    if (upstream.status >= 300 && upstream.status < 400) {
      const location = upstream.headers.get("location");
      if (!location) {
        return jsonResponse({ error: "The site returned an incomplete redirect." }, 502);
      }
      let nextUrl: URL;
      try {
        nextUrl = new URL(location, currentUrl);
      } catch {
        return jsonResponse({ error: "The site redirected to an invalid URL." }, 502);
      }
      const check = validatePublicUrl(nextUrl.href);
      if (!check.url) {
        return jsonResponse({ error: check.error || "Redirect target was blocked." }, 400);
      }
      currentUrl = check.url;
      continue;
    }

    if (!upstream.ok) {
      return jsonResponse(
        {
          error: `The site returned HTTP ${upstream.status}. It may require a login or block article readers.`,
        },
        502
      );
    }

    const contentType = upstream.headers.get("content-type") || "";
    if (
      contentType &&
      !contentType.includes("text/html") &&
      !contentType.includes("application/xhtml+xml") &&
      !contentType.includes("text/plain")
    ) {
      return jsonResponse({ error: "That URL does not point to an HTML web page." }, 400);
    }

    // eslint-disable-next-line no-await-in-loop -- Only reached on the final non-redirect response.
    const bounded = await readBoundedText(upstream, MAX_RESPONSE_BYTES);
    if (bounded === null) {
      return jsonResponse({ error: "The page is too large to extract (over 5 MB)." }, 413);
    }
    html = bounded;
    break;
  }

  if (!html || html.length < 100) {
    return jsonResponse({ error: "The page returned too little content to extract." }, 422);
  }

  const { document } = parseHTML(html);
  const metaPublished = extractMetaPublishedDate(document);
  resolveRelativeUrls(document, currentUrl.href);

  const reader = new Readability(document as unknown as Document, {
    charThreshold: 200,
  });

  const article = reader.parse();
  if (!article || !article.content) {
    return jsonResponse({ error: "Could not find a readable article on that page." }, 422);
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

  const result: ExtractResult = {
    title: article.title || "Untitled Article",
    content: sanitized,
    author: article.byline || undefined,
    published: article.publishedTime || metaPublished || undefined,
    excerpt: article.excerpt || undefined,
    siteName: article.siteName || undefined,
    wordCount,
    readingTimeMinutes: Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE)),
    finalUrl: currentUrl.href,
  };

  return jsonResponse(result, 200);
}

/**
 * Cloudflare Worker entry point serving POST /api/extract at the edge and
 * delegating all other requests to the static Vite SPA assets binding.
 */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS" && url.pathname === "/api/extract") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === "/api/extract") {
      if (request.method !== "POST") {
        return jsonResponse({ error: "Method not allowed. Use POST." }, 405);
      }
      return handleExtract(request);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Not Found", { status: 404 });
  },
};
