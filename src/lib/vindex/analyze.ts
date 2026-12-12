import { crawl } from "./crawl";
import { FEATURE_BY_ID, detectFeatures, type FeatureContext } from "./features";
import { domainOf } from "./fetcher";
import { COUNTRY_TLD, INDUSTRIES } from "./taxonomy";
import { detectTech } from "./tech";
import { estimateOf } from "./estimate";
import { computeScores } from "./scores";
import type { CrawlResult, DesignSignals, FeatureHit, Metric, Passport, Scores, TechHit } from "./types";

export const ENGINE_VERSION = "1.0";

const strip = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

const meta = (html: string, key: string) =>
  html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${key}["'][^>]*content=["']([^"']*)["']`, "i"))?.[1] ??
  html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:name|property)=["']${key}["']`, "i"))?.[1] ??
  "";

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const sat = (x: number, k: number) => 100 * (1 - Math.exp(-x / k)); // saturating curve

function siteName(html: string, title: string, domain: string) {
  const tidy = (n: string) =>
    n.replace(/^(official|welcome to|home)\s*[\\|:–—-]?\s*/i, "").replace(/\s*[\\|:–—-]?\s*(official\s+)?(site|website|home ?page|home)$/i, "").trim();
  const og = tidy(decode(meta(html, "og:site_name")));
  if (og && og.length <= 40) return og;
  const label = domain.split(".")[0]!;
  const parts = title.split(/\s[|–—\-·:\\]\s/).map(tidy).filter(Boolean);
  // a title part naming the brand, without a slogan around it
  const brand = parts.find((p) => p.toLowerCase().includes(label.slice(0, 4)) && p.length <= label.length + 6);
  if (brand) return brand;
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function languagesOf(c: CrawlResult): string[] {
  const langs = new Set<string>();
  for (const p of c.pages) {
    const l = p.html.match(/<html[^>]*\slang=["']([a-z]{2})/i)?.[1];
    if (l) langs.add(l.toLowerCase());
    for (const m of p.html.matchAll(/hreflang=["']([a-z]{2})(?:-[a-z]{2})?["']/gi)) langs.add(m[1]!.toLowerCase());
  }
  return [...langs].slice(0, 40);
}

function countryOf(domain: string, text: string, languages: number): Passport["country"] {
  const tld = domain.split(".").pop()!;
  const two = domain.split(".").slice(-2).join(".");
  if (COUNTRY_TLD[two]) return { code: COUNTRY_TLD[two]!, basis: `домен .${two}` };
  if (COUNTRY_TLD[tld]) return { code: COUNTRY_TLD[tld]!, basis: `домен .${tld}` };
  // a generic domain with many language versions serves the world, not one country;
  // (the lang attribute's region is not used: sites set it from the visitor's location)
  if (languages >= 4) return { code: "INT", basis: `общий домен и ${languages} языковых версий` };
  const count = (re: RegExp) => (text.match(re) ?? []).length;
  // contact details repeated across pages are a site's own; a single number may be a partner's
  if (count(/\+7[\s(-]*\d{3}|8[\s(-]*800[\s)-]/g) + count(/₽|руб\./g) >= 3) return { code: "RU", basis: "телефоны и цены в рублях" };
  if (count(/\+44[\s(]|£\d/g) >= 3) return { code: "GB", basis: "телефоны и цены в фунтах" };
  if (count(/\+49[\s(]/g) >= 2) return { code: "DE", basis: "телефоны" };
  if (count(/\+1[\s(-]*\d{3}[\s)-]*\d{3}/g) >= 2) return { code: "US", basis: "телефоны" };
  return null;
}

function industryOf(text: string, self: string, features: FeatureHit[]): Passport["industry"] {
  const has = (id: string) => features.some((f) => f.id === id && f.level >= 2);
  // what a site says about itself (title, description) outweighs words that
  // happen to appear in footers and menus
  let best: { id: string; pts: number } | null = null;
  const body = text.slice(0, 60000);
  for (const ind of INDUSTRIES) {
    let pts = 0;
    for (const re of ind.keywords) {
      pts += Math.min(3, (self.match(re) ?? []).length) * 4;
      pts += Math.log2(1 + (body.match(re) ?? []).length);
    }
    if (ind.featureHint && ind.featureHint.every(has)) pts += 4;
    if (!best || pts > best.pts) best = { id: ind.id, pts };
  }
  return best && best.pts >= 5 ? { id: best.id, basis: "описание сайта, ключевые слова и функции" } : null;
}

function uxMetrics(home: string, all: string[]): Metric[] {
  const imgs = all.flatMap((h) => h.match(/<img\b[^>]*>/gi) ?? []);
  const withAlt = imgs.filter((i) => /\balt=["'][^"']+["']/i.test(i)).length;
  const inputs = all.flatMap((h) => h.match(/<input\b(?![^>]*type=["'](hidden|submit|button)["'])[^>]*>/gi) ?? []);
  const labelled = inputs.filter((i) => /aria-label|aria-labelledby|placeholder=|id=["'][^"']+["']/i.test(i)).length;
  const h1 = (home.match(/<h1\b/gi) ?? []).length;
  const headings = (home.match(/<h[1-6]\b/gi) ?? []).length;
  const landmarks = ["<header", "<nav", "<main", "<footer"].filter((t) => home.toLowerCase().includes(t)).length;
  const fontFamilies = new Set(
    [...all.join(" ").matchAll(/font-family:\s*["']?([a-z0-9 \-]+)/gi)].map((m) => m[1]!.trim().toLowerCase()).filter((f) => !/inherit|sans-serif|serif|system-ui|monospace/.test(f)),
  );
  const gf = (home.match(/family=([a-z+]+)/gi) ?? []).length;
  const families = Math.max(fontFamilies.size, gf);
  const viewport = /<meta[^>]+name=["']viewport["'][^>]*width=device-width/i.test(home);
  const lang = /<html[^>]*\slang=["'][a-z]/i.test(home);
  const textLen = strip(home).length;
  const navLinks = (home.match(/<nav[\s\S]*?<\/nav>/i)?.[0].match(/<a\b/gi) ?? []).length;
  return [
    { id: "mobile", label: "Мобильная адаптация", value: viewport ? 100 : 15, note: viewport ? "viewport с width=device-width" : "нет meta viewport — страница не адаптирована" },
    { id: "alt", label: "Альтернативный текст изображений", value: imgs.length ? clamp((withAlt / imgs.length) * 100) : 100, note: imgs.length ? `${withAlt} из ${imgs.length} изображений с alt` : "изображений в разметке нет" },
    { id: "forms", label: "Подписи полей форм", value: inputs.length ? clamp((labelled / inputs.length) * 100) : 100, note: inputs.length ? `${labelled} из ${inputs.length} полей с подписью` : "полей ввода нет" },
    { id: "hierarchy", label: "Иерархия заголовков", value: h1 === 1 && headings >= 4 ? 100 : h1 === 1 ? 75 : h1 === 0 ? 30 : 55, note: `H1: ${h1}, всего заголовков: ${headings}` },
    { id: "landmarks", label: "Семантическая структура", value: clamp(landmarks * 25), note: `${landmarks} из 4 областей (header, nav, main, footer)` },
    { id: "type", label: "Типографическая система", value: families === 0 ? 70 : families <= 3 ? 100 : families <= 5 ? 70 : 40, note: families ? `${families} гарнитур(ы) в стилях страницы` : "гарнитуры не объявлены в разметке" },
    { id: "lang", label: "Язык документа", value: lang ? 100 : 30, note: lang ? "атрибут lang задан" : "атрибут lang не задан — хуже для экранных дикторов" },
    { id: "nav", label: "Навигация", value: navLinks === 0 ? 50 : navLinks <= 40 ? 100 : navLinks <= 90 ? 75 : 55, note: navLinks ? `${navLinks} ссылок в основной навигации` : "нет элемента nav" },
    { id: "content", label: "Наличие текстового контента", value: textLen > 1500 ? 100 : textLen > 400 ? 70 : 35, note: `${Math.round(textLen / 100) / 10}k символов текста на главной (без JS)` },
  ];
}

function perfMetrics(c: CrawlResult): Metric[] {
  const home = c.pages[0]!;
  const h = home.headers;
  const scripts = (home.html.match(/<script\b[^>]*\bsrc=/gi) ?? []).length;
  const imgs = home.html.match(/<img\b[^>]*>/gi) ?? [];
  const lazy = imgs.filter((i) => /loading=["']lazy["']/i.test(i)).length;
  const kb = Math.round(home.bytes / 1024);
  const compressed = /br|gzip|zstd/.test(h["content-encoding"] ?? "");
  const cache = h["cache-control"] ?? "";
  const edgeCache = Object.keys(h).some((k) => /^(x-cache|cf-cache-status|x-vercel-cache|age|x-nf-request-id)$/.test(k));
  return [
    { id: "ttfb", label: "Время ответа главной", value: clamp(110 - home.ms / 20), note: `${home.ms} мс от нашего сервера до получения HTML` },
    { id: "weight", label: "Размер HTML", value: clamp(kb <= 100 ? 100 : 100 - (kb - 100) / 8), note: `${kb} КБ разметки главной` },
    { id: "scripts", label: "Внешние скрипты", value: clamp(scripts <= 10 ? 100 : Math.max(10, 100 - (scripts - 10) * 1.5)), note: `${scripts} подключаемых скриптов` },
    { id: "compression", label: "Сжатие ответа", value: compressed ? 100 : 40, note: compressed ? `content-encoding: ${h["content-encoding"]}` : "сжатие не обнаружено" },
    { id: "caching", label: "Кеширование", value: edgeCache ? 100 : /max-age=[1-9]|s-maxage/.test(cache) ? 80 : 50, note: edgeCache ? "ответ проходит через кеш CDN" : cache ? `cache-control: ${cache.slice(0, 60)}` : "заголовков кеширования нет" },
    { id: "lazy", label: "Отложенная загрузка изображений", value: imgs.length < 4 ? 100 : clamp((lazy / imgs.length) * 100 + 30), note: imgs.length ? `${lazy} из ${imgs.length} с loading=lazy` : "изображений в разметке нет" },
    { id: "tls", label: "HTTPS", value: c.tls ? 100 : 0, note: c.tls ? "сайт открывается по HTTPS" : "без HTTPS" },
  ];
}

function scaleMetrics(c: CrawlResult, features: FeatureHit[], tech: TechHit[], langs: string[]): Metric[] {
  const sections = new Set(c.internalLinks.map((l) => new URL(l).pathname.split("/").filter(Boolean)[0] ?? "").filter(Boolean));
  const thirdParty = tech.filter((t) => !["nginx", "apache", "hsts", "csp", "php", "iis", "litespeed", "openresty", "caddy", "envoy"].includes(t.id)).length;
  const subsystems = new Set(features.map((f) => FEATURE_BY_ID[f.id]?.group)).size;
  return [
    { id: "pages", label: "Страниц в sitemap", value: c.sitemapUrls ?? 0, note: c.sitemapUrls === null ? "sitemap не найден или закрыт" : "оценка по публичной карте сайта" },
    { id: "sections", label: "Разделов", value: sections.size, note: "уникальные первые сегменты внутренних ссылок" },
    { id: "modules", label: "Функциональных модулей", value: features.length, note: `в ${subsystems} подсистемах` },
    { id: "languages", label: "Языков", value: Math.max(1, langs.length), note: langs.length ? langs.join(", ") : "не указан" },
    { id: "integrations", label: "Сторонних сервисов", value: thirdParty, note: "обнаруженные технологии и сервисы" },
    { id: "links", label: "Внутренних ссылок", value: c.internalLinks.length, note: `с ${c.pages.length} проанализированных страниц` },
  ];
}

/** What the look is built from, read off the markup of the analyzed pages. */
function designSignals(c: CrawlResult, html: string, tech: TechHit[]): DesignSignals {
  const has = (id: string) => tech.some((t) => t.id === id);
  const motion = [
    has("gsap") && "GSAP",
    has("threejs") && "Three.js",
    /lottie(-web|files|\.js|-player)|bodymovin/.test(html) && "Lottie",
    /framer-motion|data-framer-appear/.test(html) && "Framer Motion",
    /locomotive-scroll/.test(html) && "Locomotive",
    /\blenis\b/.test(html) && "Lenis",
    /data-aos=|aos\.js|aos\.css/.test(html) && "AOS",
    /swup|barba\.js|data-barba/.test(html) && "переходы страниц",
  ].filter(Boolean) as string[];
  const home = c.pages[0]!.html.toLowerCase();
  const faces = new Set([...html.matchAll(/@font-face\s*\{[^}]*font-family:\s*["']?([^"';}]+)/g)].map((m) => m[1]!.trim()));
  const google = new Set([...html.matchAll(/fonts\.googleapis\.com\/css2?\?[^"']*/g)].flatMap((m) => [...m[0].matchAll(/family=([a-z0-9+]+)/g)].map((x) => x[1]!)));
  const images = new Set((home.match(/<img\b[^>]*\bsrc=["']([^"']+)/g) ?? []).map((m) => m.replace(/.*src=["']/, ""))).size;
  const tokens = new Set(html.match(/--[a-z][a-z0-9-]{2,}\s*:/g) ?? []).size;
  // pages built differently: same skeleton (the sequence of top-level tags) counts once
  const skeleton = (h: string) => (h.match(/<(header|nav|main|section|article|aside|footer|form|table|ul)\b/gi) ?? []).slice(0, 30).join("").toLowerCase();
  const templates = new Set(c.pages.map((p) => skeleton(p.html))).size;
  return {
    motion,
    webgl: has("threejs") || /getcontext\(["']webgl|babylon\.js|pixi(\.min)?\.js|playcanvas/.test(html),
    video: (html.match(/<video\b/g) ?? []).length,
    fonts: Math.max(faces.size, google.size),
    images,
    tokens,
    templates,
  };
}

export async function analyze(target: URL): Promise<Passport> {
  const c = await crawl(target);
  const home = c.pages[0]!;
  const htmls = c.pages.map((p) => p.html);
  const htmlLower = htmls.join("\n").toLowerCase();
  const text = htmls.map(strip).join("\n").toLowerCase();
  const scripts = [...htmlLower.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/g)].map((m) => m[1]).join("\n");
  const paths = c.internalLinks.map((l) => new URL(l).pathname.toLowerCase()).join("\n");
  const ctx: FeatureContext = { html: htmlLower, text, path: paths, script: scripts };
  const features = detectFeatures(ctx);

  const headers: Record<string, string> = {};
  for (const p of c.pages) for (const [k, v] of Object.entries(p.headers)) headers[k] ??= v;
  const cookies = c.pages.map((p) => p.headers["set-cookie"] ?? "").join(";").toLowerCase();
  const tech = detectTech({ html: htmlLower, scripts, headers, cookies });

  const domain = domainOf(target.hostname); // the address people know, not where it redirects
  const title = decode(home.html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? "").slice(0, 160);
  const description = decode(meta(home.html, "description") || meta(home.html, "og:description")).slice(0, 300);
  const languages = languagesOf(c);
  const scale = scaleMetrics(c, features, tech, languages);
  const ux = uxMetrics(home.html, htmls);
  const performance = perfMetrics(c);
  const industry = industryOf(text, `${title} ${description}`.toLowerCase(), features);
  const scores = computeScores({ features, tech, scale, ux, performance, industry: industry?.id ?? null });
  const design = designSignals(c, htmlLower, tech);
  const estimate = estimateOf({ features, languages, scale, tech, design });

  return {
    domain,
    name: siteName(home.html, title, domain),
    title,
    description,
    url: c.finalUrl,
    country: countryOf(domain, text, languages.length),
    industry,
    languages,
    features,
    tech,
    scale,
    ux,
    performance,
    scores,
    estimate,
    design,
    pagesAnalyzed: c.pages.length,
    // a one-page site is complete with one page; only flag when linked pages could not be read
    limited: (c.pages.length < 3 && c.internalLinks.length >= 3) || strip(home.html).length < 1200,
    analyzedAt: new Date().toISOString(),
    engine: ENGINE_VERSION,
  };
}
