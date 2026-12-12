import "server-only";
import { lookup } from "node:dns/promises";
import { assertSafeExternalUrl, isPrivateHostname } from "./validation";

/**
 * SSRF guard that also resolves DNS and re-validates every redirect hop.
 * The synchronous assertSafeExternalUrl only checks the literal hostname, so
 * a domain pointing to 127.0.0.1 (or a redirect to a private IP) would slip by.
 */
export async function assertPublicUrl(input: string | URL): Promise<URL> {
  const url = assertSafeExternalUrl(input.toString());
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = await lookup(hostname, { all: true });
  if (addresses.length === 0) throw new Error("unsafe_hostname");
  if (addresses.some((entry) => isPrivateHostname(entry.address))) throw new Error("unsafe_hostname");
  return url;
}

export interface SafeFetchOptions {
  maxBytes?: number;
  timeoutMs?: number;
  headers?: Record<string, string>;
  maxRedirects?: number;
}

export interface SafeFetchResult {
  ok: boolean;
  status: number;
  text: string;
  finalUrl: string;
}

const REDIRECT_STATUS = new Set([301, 302, 303, 307, 308]);

export async function fetchPublicText(input: string, options: SafeFetchOptions = {}): Promise<SafeFetchResult> {
  const { maxBytes = 512_000, timeoutMs = 8000, headers = {}, maxRedirects = 3 } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let current = await assertPublicUrl(input);
    for (let hop = 0; hop <= maxRedirects; hop++) {
      const response = await fetch(current, {
        redirect: "manual",
        signal: controller.signal,
        headers: { "user-agent": "TopChessWebsites verification", ...headers },
      });
      if (REDIRECT_STATUS.has(response.status)) {
        const location = response.headers.get("location");
        if (!location) return { ok: false, status: response.status, text: "", finalUrl: current.toString() };
        current = await assertPublicUrl(new URL(location, current));
        continue;
      }
      const text = (await response.text()).slice(0, maxBytes);
      return { ok: response.ok, status: response.status, text, finalUrl: current.toString() };
    }
    throw new Error("too_many_redirects");
  } finally {
    clearTimeout(timer);
  }
}
