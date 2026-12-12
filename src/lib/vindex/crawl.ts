import { FetchError, safeFetch } from "./fetcher";
import type { CrawlResult, PageSample } from "./types";

/**
 * Bounded crawl of public pages. The whole run fits inside one serverless
 * invocation (~9 s): the home page, robots.txt, the sitemap, then a handful of
 * internal pages chosen to cover different page types rather than many of one.
 */

const DEADLINE_MS = 8500;
const EXTRA_PAGES = 7;

// Paths that usually reveal a distinct page type; earlier = preferred.
const PRIORITY = [
  /catalog|katalog|shop|store|products?|collections?|category|categories|menu/,
  /cart|basket|korzina|checkout/,
  /login|signin|sign-in|account|profile|lk|cabinet|auth/,
  /search|poisk/,
  /pricing|tariff|tarif|price|plans?/,
  /about|o-nas|company|o-kompanii/,
  /contact|kontakty/,
  /blog|news|novosti|articles|press|journal/,
  /help|support|faq|docs/,
  /booking|book|reserve|tickets?|afisha|events?/,
];

/** Anti-bot interstitials (Cloudflare, AWS WAF, DDoS-Guard, Qrator, captchas) instead of the real page. */
export function isChallenge(status: number, html: string) {
  const visible = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const marker = /challenge-platform|cf-chl|cf_chl|awswaf|aws-waf-token|ddos-guard|__qrator|just a moment|checking your browser|verify you are human|are you a robot|access denied|доступ ограничен|подтвердите, что вы не робот/i.test(html);
  if (marker && visible.length < 1500) return true;
  // a refusal status with an empty body is a wall too; a 200 with little text is a JS-only app (analyzed as limited)
  return (status === 403 || status === 429 || status === 503) && visible.length < 400;
}

export function extractLinks(html: string, base: URL): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/<a\b[^>]*?href\s*=\s*["']([^"'#]+)["']/gi)) {
    const raw = m[1];
    if (!raw || /^(mailto|tel|javascript|data):/i.test(raw)) continue;
    try {
      const u = new URL(raw, base);
      if (u.hostname.replace(/^www\./, "") !== base.hostname.replace(/^www\./, "")) continue;
      if (/\.(jpe?g|png|gif|webp|svg|pdf|zip|mp4|mp3|xml|json|css|js)$/i.test(u.pathname)) continue;
      u.hash = "";
      out.add(u.toString());
    } catch {
      /* ignore malformed */
    }
  }
  return [...out];
}

function pickPages(links: string[], home: string): string[] {
  const chosen: string[] = [];
  const seenFirstSegment = new Set<string>();
  const homePath = new URL(home).pathname;
  const candidates = links.filter((l) => new URL(l).pathname !== homePath);
  for (const re of PRIORITY) {
    const hit = candidates.find((l) => re.test(new URL(l).pathname.toLowerCase()) && !chosen.includes(l));
    if (hit) {
      chosen.push(hit);
      seenFirstSegment.add(new URL(hit).pathname.split("/")[1] ?? "");
    }
    if (chosen.length >= EXTRA_PAGES) return chosen;
  }
  // fill with pages from sections not yet seen
  for (const l of candidates) {
    if (chosen.length >= EXTRA_PAGES) break;
    const seg = new URL(l).pathname.split("/")[1] ?? "";
    if (!seenFirstSegment.has(seg) && !chosen.includes(l)) {
      chosen.push(l);
      seenFirstSegment.add(seg);
    }
  }
  return chosen;
}

async function countSitemap(origin: string, robots: string | null, left: () => number): Promise<number | null> {
  const declared = robots?.match(/^\s*sitemap:\s*(\S+)/im)?.[1];
  const url = declared ?? `${origin}/sitemap.xml`;
  try {
    const r = await safeFetch(url, Math.min(3000, left()), "application/xml,text/xml");
    if (r.status !== 200) return null;
    const locs = (r.body.match(/<loc>/gi) ?? []).length;
    const isIndex = /<sitemapindex/i.test(r.body);
    if (!isIndex) return locs;
    // sitemap index: count the child sitemaps for real (children differ a lot in size,
    // so extrapolating from the first one overstates small sites)
    const children = [...r.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1]!).slice(0, 8);
    if (!children.length || left() < 1200) return null;
    const counts = await Promise.all(
      children.map((u) =>
        safeFetch(u, Math.min(2500, left()), "application/xml,text/xml")
          .then((c) => (c.body.match(/<loc>/gi) ?? []).length)
          .catch(() => 0),
      ),
    );
    const counted = counts.reduce((a, b) => a + b, 0);
    // more than eight children: extend by the average of the ones counted
    return locs > children.length ? Math.round((counted / children.length) * locs) : counted;
  } catch {
    return null;
  }
}

export async function crawl(target: URL): Promise<CrawlResult> {
  const startedAt = Date.now();
  const left = () => DEADLINE_MS - (Date.now() - startedAt);

  const home = await safeFetch(target.toString(), 6000);
  if (isChallenge(home.status, home.body)) throw new FetchError("protected", "bot challenge");
  if (home.status >= 400) throw new FetchError("unreachable", `HTTP ${home.status}`);
  const finalUrl = new URL(home.url);
  const origin = finalUrl.origin;
  const pages: PageSample[] = [{ url: home.url, status: home.status, html: home.body, headers: home.headers, ms: home.ms, bytes: home.bytes }];

  const robotsP = safeFetch(`${origin}/robots.txt`, Math.min(2500, left()), "text/plain")
    .then((r) => (r.status === 200 && !/<html/i.test(r.body) ? r.body.slice(0, 20000) : null))
    .catch(() => null);

  const internalLinks = extractLinks(home.body, finalUrl);
  const extra = pickPages(internalLinks, home.url);
  const robots = await robotsP;
  const disallowed = (robots?.match(/^\s*disallow:\s*(\S+)/gim) ?? []).map((l) => l.split(":")[1]!.trim()).filter((p) => p && p !== "/");
  const allowed = extra.filter((u) => !disallowed.some((p) => new URL(u).pathname.startsWith(p)));

  const [sitemapUrls, ...rest] = await Promise.all([
    countSitemap(origin, robots, left),
    ...allowed.map((u) =>
      left() < 800
        ? Promise.resolve(null)
        : safeFetch(u, Math.max(800, left() - 300))
            .then((r) => (r.status < 400 && /html/i.test(r.headers["content-type"] ?? "html") ? r : null))
            .catch(() => null),
    ),
  ]);
  for (const r of rest) if (r) pages.push({ url: r.url, status: r.status, html: r.body, headers: r.headers, ms: r.ms, bytes: r.bytes });

  for (const p of pages.slice(1)) for (const l of extractLinks(p.html, new URL(p.url))) if (!internalLinks.includes(l)) internalLinks.push(l);

  return {
    origin,
    finalUrl: home.url,
    pages,
    robots,
    sitemapUrls,
    internalLinks,
    tls: finalUrl.protocol === "https:",
    startedAt,
    elapsedMs: Date.now() - startedAt,
  };
}
