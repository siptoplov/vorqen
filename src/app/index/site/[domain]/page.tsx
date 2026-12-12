import type { Metadata } from "next";
import Link from "next/link";
import { ReanalyzeButton, SearchBox } from "@/components/vindex/SearchBox";
import { Bar, Chip, LevelDots, Panel, SCORE_KEYS, SCORE_LABELS, ScoreRing, dateRu, usdRange } from "@/components/vindex/ui";
import { FEATURE_BY_ID, GROUPS } from "@/lib/vindex/features";
import { TIER_LABEL } from "@/lib/vindex/estimate";
import { getPassport } from "@/lib/vindex/store";
import { countryName, industryName } from "@/lib/vindex/taxonomy";
import { TECH_BY_ID, TECH_CATEGORIES, type TechCategory } from "@/lib/vindex/tech";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ domain: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { domain } = await params;
  const p = await getPassport(decodeURIComponent(domain));
  return p
    ? { title: `${p.name}: оценка сайта`, description: `Что умеет ${p.domain}, на чём сделан и сколько стоит сделать похожий. Оценка VORQEN: ${p.scores.overall} из 100.` }
    : { title: "Паспорт не найден" };
}

export default async function PassportPage({ params }: Props) {
  const domain = decodeURIComponent((await params).domain).toLowerCase();
  const p = await getPassport(domain);

  if (!p) {
    return (
      <div className="mx-auto max-w-[780px] px-[var(--pad-x)] pt-24">
        <h1 className="text-[34px] font-light tracking-[-0.03em] text-fg">{domain}</h1>
        <p className="mb-8 mt-3 text-[15px] text-fg-3">Этот сайт мы ещё не проверяли. Проверка займёт около десяти секунд.</p>
        <SearchBox initial={domain} />
      </div>
    );
  }

  const groups = Object.entries(GROUPS)
    .map(([g, label]) => ({ label, items: p.features.filter((f) => FEATURE_BY_ID[f.id]?.group === g) }))
    .filter((g) => g.items.length);
  const techByCat = new Map<TechCategory, string[]>();
  for (const t of p.tech) {
    const sig = TECH_BY_ID[t.id];
    if (!sig) continue;
    techByCat.set(sig.cat, [...(techByCat.get(sig.cat) ?? []), sig.name]);
  }
  const pick = (list: { id: string; value: number; note: string }[], ids: string[]) =>
    ids.map((id) => list.find((m) => m.id === id)).filter((m): m is { id: string; value: number; note: string } => !!m);
  const quality = [...pick(p.performance, ["ttfb", "weight", "scripts", "tls"]), ...pick(p.ux, ["mobile", "nav", "forms", "alt"])];
  const scale = pick(p.scale, ["pages", "sections", "modules", "languages"]);
  const e = p.estimate;
  const total = e.lines.reduce((s, l) => s + l.hours[1], 0) || 1;
  const fLines = e.lines.filter((l) => FEATURE_BY_ID[l.id]);

  return (
    <div className="mx-auto max-w-[1180px] px-[var(--pad-x)] pt-10">
      {/* -------------------------------------------------------- heading */}
      <nav aria-label="Хлебные крошки" className="mb-8 text-[12.5px] text-fg-3">
        <Link href="/index" className="vx-link">Обзор</Link> / <Link href="/index/catalog" className="vx-link">Каталог</Link> / <span className="text-fg-2">{p.domain}</span>
      </nav>
      <header className="flex flex-col gap-6 border-b border-line pb-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-[clamp(34px,4.4vw,60px)] font-light leading-[1] tracking-[-0.04em] text-fg">{p.name}</h1>
          <a href={p.url} target="_blank" rel="noopener noreferrer nofollow" className="vx-link mt-3 inline-block text-[14px]">{p.domain} ↗</a>
          {p.description && <p className="mt-4 max-w-[65ch] text-[14.5px] leading-relaxed text-fg-3">{p.description}</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            <Chip>{countryName(p.country?.code)}</Chip>
            <Chip>{industryName(p.industry?.id)}</Chip>
            {p.languages.length > 1 && <Chip>{p.languages.length} языков</Chip>}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-start gap-3 lg:items-end">
          <p className="text-[12.5px] text-fg-3">Проверено {dateRu(p.analyzedAt)}</p>
          <div className="flex flex-wrap gap-2">
            <ReanalyzeButton domain={p.domain} />
            <Link href={`/index/compare?a=${p.domain}`} className="btn btn-sm btn-ghost">Сравнить</Link>
          </div>
        </div>
      </header>

      {p.limited && (
        <p className="mt-6 rounded-[10px] border border-line-2 px-4 py-3 text-[13px] text-fg-2">
          Сайт показал нам не всё, поэтому оценка может быть ниже реальной.
        </p>
      )}

      {/* --------------------------------------------------------- scores */}
      <section className="grid gap-12 py-12 md:grid-cols-[auto_1fr] md:items-center">
        <div className="flex flex-col items-center pb-7">
          <ScoreRing value={p.scores.overall} size={150} label="Оценка VORQEN" />
        </div>
        <div>
          <p className="mb-2 max-w-[60ch] text-[14.5px] leading-relaxed text-fg-2">
            {p.industry
              ? `Оценка среди сайтов своей отрасли — «${industryName(p.industry.id)}»: сколько сайт умеет, насколько он большой, удобен ли и быстро ли открывается.`
              : "Оценка сайта: сколько он умеет, насколько он большой, удобен ли и быстро ли открывается."}
          </p>
          <div className="mb-6" />
          <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
            {SCORE_KEYS.map((k) => (
              <li key={k}>
                <div className="mb-1.5 flex justify-between text-[13.5px]">
                  <span className="text-fg-2">{SCORE_LABELS[k]}</span>
                  <span className="tabular-nums text-fg">{p.scores[k]}</span>
                </div>
                <Bar value={p.scores[k]} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ------------------------------------------------------- estimate */}
      <section className="rounded-[14px] border border-line-2 bg-[linear-gradient(160deg,#18191d,#0b0b0d)] p-7 sm:p-9">
        <p className="vx-label mb-4">Оценка проекта</p>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-end">
          <div>
            <p className="vx-num text-[clamp(36px,4.5vw,56px)] leading-none text-fg">{usdRange(e.costMin, e.costMax)}</p>
            <p className="mt-3 text-[14.5px] text-fg-2">столько возьмут студии за похожий сайт · {e.weeksMin}–{e.weeksMax} недель</p>
            <p className="mt-5 max-w-[58ch] text-[14px] leading-relaxed text-fg-3">
              Сделать похожий продукт намного дешевле, чем стоит сам {p.name}: в оригинал вложено время на доработки, бренд и текущий трафик. Цену в VORQEN обсуждаем под ваш проект.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-end">
            <Link href={`/?brief=${encodeURIComponent(`Хочу похожий сайт, как ${p.domain}.`)}#contact`} className="btn btn-chrome">Обсудить цену с VORQEN</Link>
            <Link href={`/index/builder?from=${p.domain}`} className="btn btn-ghost">Собрать похожий в Builder</Link>
          </div>
        </div>
        <div className="mt-8 border-t border-line pt-6">
          <p className="mb-4 text-[13px] text-fg-2">Из чего складывается цена — по тому, что мы нашли на сайте</p>
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-4 md:grid-cols-2">
            {e.lines.filter((l) => !FEATURE_BY_ID[l.id]).map((l) => (
              <li key={l.id}>
                <div className="flex items-baseline justify-between gap-3 text-[14px]">
                  <span className="text-fg">{l.label}</span>
                  {l.tier && <span className="text-[12px] text-fg-3">{TIER_LABEL[l.tier]}</span>}
                </div>
                <div className="mt-2 h-[3px] rounded-full bg-white/[0.06]"><div className="h-full rounded-full bg-fg/50" style={{ width: `${Math.max(4, Math.round((l.hours[1] / total) * 100))}%` }} /></div>
                {!!l.why?.length && <p className="mt-2 text-[12.5px] leading-relaxed text-fg-3">{l.why.join(" · ")}</p>}
              </li>
            ))}
            {fLines.length > 0 && (
              <li className="md:col-span-2">
                <div className="flex items-baseline justify-between gap-3 text-[14px]">
                  <span className="text-fg">Функции сайта</span>
                  <span className="text-[12px] text-fg-3">{fLines.length}</span>
                </div>
                <div className="mt-2 h-[3px] rounded-full bg-white/[0.06]"><div className="h-full rounded-full bg-fg/50" style={{ width: `${Math.max(4, Math.round((fLines.reduce((s, l) => s + l.hours[1], 0) / total) * 100))}%` }} /></div>
                <p className="mt-2 text-[12.5px] leading-relaxed text-fg-3">{fLines.map((l) => l.label.toLowerCase()).join(" · ")}</p>
              </li>
            )}
          </ul>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* ------------------------------------------------------- features */}
        <Panel title="Что умеет сайт" aside={<span className="text-[12px] text-fg-3">{p.features.length} функций</span>}>
          {groups.length ? (
            <div className="space-y-5">
              {groups.map((g) => (
                <div key={g.label}>
                  <p className="mb-2 text-[12px] text-fg-3">{g.label}</p>
                  <ul className="flex flex-wrap gap-2">
                    {g.items.map((f) => (
                      <li key={f.id} title={f.evidence.join(" · ")} className="flex items-center gap-2 rounded-full border border-line-2 px-3 py-1.5 text-[13px] text-fg">
                        {FEATURE_BY_ID[f.id]?.label}
                        <LevelDots level={f.level} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <p className="text-[12px] text-fg-3">Точки — насколько развита функция: одна — базово, три — продвинуто.</p>
            </div>
          ) : (
            <p className="text-[14px] text-fg-3">Заметных функций не найдено.</p>
          )}
        </Panel>

        {/* ---------------------------------------------------- quality */}
        <Panel title="Скорость и удобство">
          <ul className="space-y-3">
            {quality.map((m) => (
              <li key={m.id} title={m.note} className="flex items-center justify-between gap-4 border-b border-line pb-3 text-[13.5px]">
                <span className="text-fg-2">{PLAIN[m.id]}</span>
                <span className={m.value >= 80 ? "text-fg" : m.value >= 50 ? "text-fg-2" : "text-fg-3"}>
                  {m.value >= 80 ? "хорошо" : m.value >= 50 ? "средне" : "слабо"}
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        {/* ------------------------------------------------------------ tech */}
        <Panel title="На чём сделан">
          {techByCat.size ? (
            <dl className="space-y-3">
              {[...techByCat.entries()].map(([cat, names]) => (
                <div key={cat} className="flex gap-4 border-b border-line pb-3">
                  <dt className="w-[140px] shrink-0 text-[12.5px] text-fg-3">{TECH_CATEGORIES[cat]}</dt>
                  <dd className="text-[13.5px] text-fg">{names.join(", ")}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-[14px] text-fg-3">Снаружи технологии не видны.</p>
          )}
          <p className="mt-4 text-[12px] text-fg-3">Только то, что видно снаружи.</p>
        </Panel>

        {/* ---------------------------------------------------------- scale */}
        <Panel title="Размер">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-6">
            {scale.map((m) => (
              <div key={m.id}>
                <dt className="text-[12.5px] text-fg-3">{PLAIN[m.id]}</dt>
                <dd className="vx-num mt-1 text-[28px] leading-none text-fg">{m.id === "pages" && m.value === 0 ? "—" : m.value.toLocaleString("ru-RU")}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </div>
  );
}

/** Everyday names for the measurements shown on the passport. */
const PLAIN: Record<string, string> = {
  ttfb: "Открывается быстро",
  weight: "Лёгкая страница",
  scripts: "Мало лишних скриптов",
  tls: "Защищённое соединение",
  mobile: "Удобно на телефоне",
  nav: "Понятное меню",
  forms: "Понятные формы",
  alt: "Подписи к картинкам",
  pages: "Страниц",
  sections: "Разделов",
  modules: "Функций",
  languages: "Языков",
};

