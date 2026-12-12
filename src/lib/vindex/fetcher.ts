import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * Fetching arbitrary user-supplied URLs from our server: every hop is checked
 * so the analyzer can never be pointed at private networks or cloud metadata
 * endpoints, and every response is size- and time-capped.
 */

export const UA = "VORQEN-INDEX/1.0 (+https://vorqen-znfh.netlify.app/index/methodology)";
// single-page sites often inline fonts and scripts; 4 MB still keeps a function well within memory
const MAX_BYTES = 4_000_000;
const MAX_REDIRECTS = 5;

function privateV4(ip: string) {
  const p = ip.split(".").map(Number);
  const [a = 0, b = 0] = p;
  return (
    a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224
  );
}
function privateIp(ip: string) {
  if (isIP(ip) === 4) return privateV4(ip);
  const v = ip.toLowerCase();
  if (v.startsWith("::ffff:")) return privateV4(v.slice(7));
  return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80");
}

export class FetchError extends Error {
  constructor(public code: "invalid" | "blocked" | "unreachable" | "timeout" | "too_large" | "protected", msg: string) {
    super(msg);
  }
}

async function assertPublic(u: URL) {
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new FetchError("invalid", "protocol");
  if (u.port && u.port !== "80" && u.port !== "443") throw new FetchError("blocked", "port");
  if (u.username || u.password) throw new FetchError("blocked", "credentials");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) throw new FetchError("blocked", "host");
  const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => []);
  if (!addrs.length) throw new FetchError("unreachable", "dns");
  if (addrs.some((a) => privateIp(a.address))) throw new FetchError("blocked", "private address");
}

export type Fetched = { url: string; status: number; headers: Record<string, string>; body: string; ms: number; bytes: number };

export async function safeFetch(input: string, timeoutMs: number, accept = "text/html,application/xhtml+xml"): Promise<Fetched> {
  const t0 = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    let url = new URL(input);
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      await assertPublic(url);
      const res = await fetch(url, {
        redirect: "manual",
        signal: ctrl.signal,
        headers: { "user-agent": UA, accept, "accept-language": "en,ru;q=0.8" },
      });
      if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
        url = new URL(res.headers.get("location")!, url);
        await res.body?.cancel();
        continue;
      }
      const headers: Record<string, string> = {};
      res.headers.forEach((v, k) => (headers[k] = v));
      const reader = res.body?.getReader();
      const chunks: Uint8Array[] = [];
      let bytes = 0;
      if (reader) {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          if (bytes > MAX_BYTES) {
            await reader.cancel();
            break;
          }
          chunks.push(value);
        }
      }
      const body = new TextDecoder("utf-8", { fatal: false }).decode(Buffer.concat(chunks));
      return { url: url.toString(), status: res.status, headers, body, ms: Date.now() - t0, bytes };
    }
    throw new FetchError("unreachable", "too many redirects");
  } catch (e) {
    if (e instanceof FetchError) throw e;
    if (ctrl.signal.aborted) throw new FetchError("timeout", "timeout");
    throw new FetchError("unreachable", e instanceof Error ? e.message : "fetch failed");
  } finally {
    clearTimeout(timer);
  }
}

/** Normalise user input (URL, bare domain) to an https origin, or null. */
export function normaliseTarget(raw: string): URL | null {
  const s = raw.trim().toLowerCase();
  if (!s || s.length > 300 || /\s/.test(s)) return null;
  try {
    const u = new URL(/^https?:\/\//.test(s) ? s : `https://${s}`);
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) && !/^xn--/.test(u.hostname)) return null;
    return u;
  } catch {
    return null;
  }
}

export const domainOf = (host: string) => host.replace(/^www\./, "");
