import { FEATURE_BY_ID } from "./features";
import type { DesignSignals, Estimate, EstimateLine, Passport } from "./types";

/** Pure estimate model — shared by the analyzer and the Digital Builder (client). */

/** Typical market rates of web studios today — the estimate is what they would quote. Published on the methodology page. */
export const RATES = { usdPerHourMin: 15, usdPerHourMax: 20, teamHoursPerWeek: 80 };
/** Share of a module's full hours needed for a working first version (MVP) of it. */
export const LEVEL_FACTOR = { 1: 0.25, 2: 0.45, 3: 0.7 } as const;
const CRM = ["amocrm", "bitrix24", "retailcrm", "salesforce-crm", "hubspot", "mindbox"];
const PAY = ["stripe", "paypal", "yookassa", "cloudpayments", "tbank", "klarna", "adyen"];
const CHAT = ["intercom", "zendesk", "jivo", "crisp", "tawk", "carrot", "envybox"];
const TRACK = ["ga4", "gtm", "metrika", "hotjar", "clarity", "amplitude", "mixpanel", "segment", "posthog", "plausible", "matomo", "roistat", "calltouch", "fbpixel", "vkpixel", "tiktok", "linkedin"];
/** Functions that cannot live without a server, a database and an admin panel behind them. */
const SERVER = new Set(["catalog", "search", "filters", "compare", "cart", "checkout", "payments", "marketplace", "listings", "subscriptions", "loyalty", "booking", "tickets", "schemes", "auth", "signup", "accounts", "roles", "favorites", "reviews", "ratings", "notifications", "personalization", "recommendations", "ugc", "ai"]);

const DESIGN: Record<1 | 2 | 3, [number, number]> = { 1: [8, 16], 2: [16, 36], 3: [36, 80] };
const FRONT: Record<1 | 2 | 3, [number, number]> = { 1: [10, 24], 2: [20, 48], 3: [40, 100] };
export const TIER_LABEL = { 1: "простой", 2: "средний", 3: "сложный" } as const;

const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10, m100 = n % 100;
  return `${n} ${m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many}`;
};

/** How much design work the look takes, judged only by what the markup shows. */
export function designTier(d: DesignSignals | undefined, sections: number): { tier: 1 | 2 | 3; why: string[] } {
  if (!d) return { tier: 2, why: [] };
  let pts = 0;
  const why: string[] = [];
  if (d.motion.length) { pts += 2; why.push(`анимации: ${d.motion.join(", ")}`); }
  if (d.webgl) { pts += 2; why.push("3D-графика (WebGL)"); }
  if (d.video) { pts += 1; why.push(d.video > 1 ? plural(d.video, "видео", "видео", "видео") : "видео"); }
  if (d.fonts >= 2) { pts += 1; why.push(plural(d.fonts, "свой шрифт", "своих шрифта", "своих шрифтов")); }
  if (d.images >= 15) { pts += 1; why.push(plural(d.images, "изображение", "изображения", "изображений") + " на главной"); }
  if (d.tokens >= 40) { pts += 1; why.push("своя дизайн-система"); }
  if (d.templates >= 4) { pts += 1; why.push(plural(d.templates, "тип страниц", "типа страниц", "типов страниц")); }
  if (sections >= 15) { pts += 1; why.push(plural(sections, "раздел", "раздела", "разделов")); }
  if (!why.length) why.push("простой вид без анимаций и видео");
  return { tier: pts >= 6 ? 3 : pts >= 3 ? 2 : 1, why };
}

export type EstimateInput = {
  features: { id: string; level: 1 | 2 | 3 }[];
  languages: number;
  sections: number;
  tech?: string[];
  design?: DesignSignals;
  /** Builder: the visitor picks the design level instead of it being measured */
  designTier?: 1 | 2 | 3;
  pages?: number | null;
};

/** The estimate of an analyzed site, from what its passport recorded. */
export function estimateOf(p: Pick<Passport, "features" | "languages" | "scale" | "tech" | "design">): Estimate {
  return estimateFrom({
    features: p.features.map((f) => ({ id: f.id, level: f.level as 1 | 2 | 3 })),
    languages: Math.max(1, p.languages.length),
    sections: p.scale.find((m) => m.id === "sections")?.value ?? 0,
    pages: p.scale.find((m) => m.id === "pages")?.value || null,
    tech: p.tech.map((t) => t.id),
    design: p.design,
  });
}

const scale = (h: [number, number], k: number): [number, number] => [Math.round(h[0] * k), Math.round(h[1] * k)];

/**
 * Every part of the price follows something found on the site: the design from how its look
 * is built, the server from the functions that need one, integrations from the services it is
 * wired to, content from how many pages it has, plus the found functions themselves.
 */
export function estimateFrom(input: EstimateInput): Estimate {
  const { features, languages, sections, tech = [], pages = null } = input;
  const sizeK = 1 + Math.min(0.4, Math.max(0, sections - 8) * 0.02);
  const lines: EstimateLine[] = [];

  const measured = designTier(input.design, sections);
  const tier = input.designTier ?? measured.tier;
  lines.push({ id: "design", label: "Дизайн", hours: scale(DESIGN[tier], sizeK), tier, why: input.designTier ? [] : measured.why });
  lines.push({
    id: "frontend", label: "Вёрстка и адаптив", hours: scale(FRONT[tier], sizeK), tier,
    why: [sections ? plural(sections, "раздел", "раздела", "разделов") : "одна страница", "версия для телефона"],
  });

  const server = features.filter((f) => SERVER.has(f.id)).map((f) => FEATURE_BY_ID[f.id]?.label).filter(Boolean) as string[];
  const contentHeavy = (pages ?? 0) > 30 || features.some((f) => f.id === "media" || f.id === "ugc");
  if (server.length) lines.push({ id: "backend", label: "Сервер, база и админка", hours: server.length > 4 ? [24, 60] : [16, 40], tier: server.length > 4 ? 3 : 2, why: [`нужны для: ${server.slice(0, 4).join(", ").toLowerCase()}${server.length > 4 ? " и др." : ""}`] });
  else if (contentHeavy) lines.push({ id: "backend", label: "Админка для контента", hours: [8, 20], tier: 2, why: ["сайт с регулярно обновляемым контентом"] });
  else lines.push({ id: "backend", label: "Хостинг и запуск", hours: [2, 6], tier: 1, why: ["сервер и база не нужны"] });

  const crm = tech.filter((t) => CRM.includes(t));
  const pay = features.some((f) => f.id === "payments") ? [] : tech.filter((t) => PAY.includes(t)).slice(0, 1);
  const chat = tech.filter((t) => CHAT.includes(t)).slice(0, 2);
  const track = tech.filter((t) => TRACK.includes(t));
  const ih: [number, number] = [0, 0];
  const iwhy: string[] = [];
  if (crm.length) { ih[0] += 8 * crm.length; ih[1] += 20 * crm.length; iwhy.push(`CRM: ${crm.length} шт.`); }
  if (pay.length) { ih[0] += 8; ih[1] += 20; iwhy.push("приём оплаты"); }
  if (chat.length) { ih[0] += 2 * chat.length; ih[1] += 4 * chat.length; iwhy.push("онлайн-чат"); }
  if (track.length) { ih[0] += Math.min(6, track.length); ih[1] += Math.min(12, track.length * 2); iwhy.push(plural(track.length, "счётчик аналитики", "счётчика аналитики", "счётчиков аналитики")); }
  if (ih[1]) lines.push({ id: "integrations", label: "Интеграции", hours: ih, tier: crm.length || pay.length ? 2 : 1, why: iwhy });

  if (pages && pages > 40) lines.push({ id: "content", label: "Наполнение", hours: pages > 300 ? [16, 40] : [6, 16], tier: pages > 300 ? 3 : 2, why: [plural(pages, "страница", "страницы", "страниц") + " в карте сайта"] });

  for (const f of features) {
    const mod = FEATURE_BY_ID[f.id];
    if (!mod) continue;
    lines.push({ id: f.id, label: mod.label, hours: scale(mod.hours, LEVEL_FACTOR[f.level]), tier: f.level });
  }

  // planning the work, testing and launch: a share of everything above
  const sum = (i: 0 | 1) => lines.reduce((s, l) => s + l.hours[i], 0);
  lines.push({ id: "launch", label: "Проектирование, тесты, запуск", hours: [Math.round(sum(0) * 0.15), Math.round(sum(1) * 0.15)], why: [] });

  const lo = sum(0);
  const hi = sum(1);
  const langK = 1 + Math.min(0.3, Math.max(0, languages - 1) * 0.05);
  // a lean first version of the same feature set, not a copy of years of the original's work
  const min = Math.round((lo + (hi - lo) * 0.1) * langK);
  const max = Math.round((lo + (hi - lo) * 0.45) * langK);
  return {
    hoursMin: min,
    hoursMax: max,
    costMin: Math.round((min * RATES.usdPerHourMin) / 500) * 500,
    costMax: Math.round((max * RATES.usdPerHourMax) / 500) * 500,
    weeksMin: Math.max(1, Math.round(min / RATES.teamHoursPerWeek)),
    weeksMax: Math.max(2, Math.round(max / (RATES.teamHoursPerWeek * 0.8))),
    lines,
  };
}
