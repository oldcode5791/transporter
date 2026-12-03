import { UAParser } from "ua-parser-js";

interface BrowserProfile {
  userAgent: string;
  isChromium: boolean;
}

const BROWSER_PROFILES: BrowserProfile[] = [
  {
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    isChromium: true,
  },
  {
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Safari/605.1.15",
    isChromium: false,
  },
  {
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:135.0) Gecko/20100101 Firefox/135.0",
    isChromium: false,
  },
  {
    userAgent:
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    isChromium: true,
  },
  {
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7_0; rv:135.0) Gecko/20100101 Firefox/135.0",
    isChromium: false,
  },
];

let lastIndex = 0;

function nextProfile(): BrowserProfile {
  lastIndex = (lastIndex + 1) % BROWSER_PROFILES.length;
  return BROWSER_PROFILES[lastIndex];
}

/**
 * Generates realistic browser navigation headers rotated across desktop profiles.
 * Sec-Ch-Ua Client Hints are attached only to Chromium profiles so Firefox and
 * Safari User-Agents do not send contradictory headers that trigger bot blocks.
 */
export function generateHeaders(): Record<string, string> {
  const profile = nextProfile();
  const parser = new UAParser(profile.userAgent);
  const osName = parser.getOS().name;

  const headers: Record<string, string> = {
    "User-Agent": profile.userAgent,
    Accept:
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "Accept-Encoding": "identity",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Site": "none",
    "Sec-Fetch-User": "?1",
    "Upgrade-Insecure-Requests": "1",
  };

  if (profile.isChromium) {
    const platform =
      osName === "macOS" ? "macOS" : osName === "Linux" ? "Linux" : "Windows";
    headers["Sec-Ch-Ua"] = `"Chromium";v="131", "Not_A Brand";v="24"`;
    headers["Sec-Ch-Ua-Mobile"] = "?0";
    headers["Sec-Ch-Ua-Platform"] = `"${platform}"`;
  }

  return headers;
}
