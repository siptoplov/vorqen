import { NextResponse } from "next/server";
import { analyze } from "@/lib/vindex/analyze";
import { FetchError, domainOf, normaliseTarget } from "@/lib/vindex/fetcher";
import { findByName, getPassport, listCatalog, savePassport } from "@/lib/vindex/store";

export const dynamic = "force-dynamic";
export const maxDuration = 26;

const FRESH_MS = 24 * 3600 * 1000;
const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 6;
}

const MESSAGES: Record<FetchError["code"], string> = {
  invalid: "Не похоже на адрес сайта.",
  blocked: "Этот адрес нельзя анализировать.",
  unreachable: "Сайт не ответил или недоступен.",
  timeout: "Сайт отвечает слишком долго.",
  too_large: "Страница слишком большая для анализа.",
  protected: "Сайт защищён от автоматического анализа (антибот-проверка). Паспорт по нему составить нельзя.",
};

export async function POST(req: Request) {
  let body: { query?: unknown; force?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Некорректный запрос." }, { status: 400 });
  }
  const query = typeof body.query === "string" ? body.query.trim().slice(0, 300) : "";
  if (!query) return NextResponse.json({ ok: false, error: "Введите адрес сайта или название компании." }, { status: 422 });

  const looksLikeDomain = /\.[a-z]{2,}(\/|$)/i.test(query) || /^https?:\/\//i.test(query);
  if (!looksLikeDomain) {
    const matches = findByName(query, await listCatalog());
    return NextResponse.json({ ok: true, kind: "matches", matches: matches.map((m) => ({ domain: m.domain, name: m.name })) });
  }

  const target = normaliseTarget(query);
  if (!target) return NextResponse.json({ ok: false, error: MESSAGES.invalid }, { status: 422 });
  const domain = domainOf(target.hostname);

  const existing = await getPassport(domain);
  if (existing && body.force !== true && Date.now() - Date.parse(existing.analyzedAt) < FRESH_MS) {
    return NextResponse.json({ ok: true, kind: "passport", domain, cached: true });
  }

  const ip = req.headers.get("x-nf-client-connection-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (process.env.NODE_ENV === "production" && limited(ip)) return NextResponse.json({ ok: false, error: "Слишком много запросов. Подождите минуту." }, { status: 429 });

  try {
    const passport = await analyze(new URL(`https://${target.host}${target.pathname === "/" ? "" : target.pathname}`));
    await savePassport(passport);
    return NextResponse.json({ ok: true, kind: "passport", domain: passport.domain, cached: false });
  } catch (e) {
    if (e instanceof FetchError) return NextResponse.json({ ok: false, error: MESSAGES[e.code] }, { status: 422 });
    console.error("vindex analyze", e);
    return NextResponse.json({ ok: false, error: "Не удалось выполнить анализ." }, { status: 500 });
  }
}
