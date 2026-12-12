import Link from "next/link";
import { CatalogTable } from "@/components/vindex/CatalogTable";
import { SearchBox } from "@/components/vindex/SearchBox";
import { Bar, Empty, Panel, SectionTitle, dateRu, siteHref } from "@/components/vindex/ui";
import { FEATURES } from "@/lib/vindex/features";
import { listCatalog, listChanges } from "@/lib/vindex/store";
import { countryName, industryName } from "@/lib/vindex/taxonomy";
import { TECH_BY_ID } from "@/lib/vindex/tech";
import type { CatalogEntry } from "@/lib/vindex/types";

export const dynamic = "force-dynamic";

function groupTop(rows: CatalogEntry[], key: "country" | "industry") {
  const g = new Map<string, CatalogEntry[]>();
  for (const r of rows) {
    const k = r[key];
    if (!k) continue;
    g.set(k, [...(g.get(k) ?? []), r]);
  }
  return [...g.entries()]
    .map(([k, list]) => ({ key: k, list: list.sort((a, b) => b.scores.overall - a.scores.overall) }))
    .sort((a, b) => b.list.length - a.list.length || b.list[0]!.scores.overall - a.list[0]!.scores.overall);
}

const changeLabel = (k: string) => {
  const [kind, id] = k.split(":") as [string, string];
  return kind === "tech" ? TECH_BY_ID[id]?.name ?? id : FEATURES.find((f) => f.id === id)?.label ?? id;
};

export default async function IndexHome() {
  const [catalog, changes] = await Promise.all([listCatalog(), listChanges()]);
  const byScore = [...catalog].sort((a, b) => b.scores.overall - a.scores.overall);
  const recent = [...catalog].sort((a, b) => b.analyzedAt.localeCompare(a.analyzedAt)).slice(0, 6);
  const countries = groupTop(catalog, "country").slice(0, 8);
  const industries = groupTop(catalog, "industry").slice(0, 8);
  const pairs = industries
    .filter((g) => g.list.length >= 2)
    .slice(0, 4)
    .map((g) => ({ industry: g.key, a: g.list[0]!, b: g.list[1]! }));

  return (
    <>
      {/* ------------------------------------------------------------- hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div aria-hidden className="vx-grid-bg absolute inset-0" />
        <div className="relative mx-auto max-w-[1320px] px-[var(--pad-x)] pb-16 pt-20 sm:pb-20 sm:pt-28">
          <p className="vx-label mb-6">VORQEN INDEX</p>
          <h1 className="max-w-[16ch] text-[clamp(40px,6.4vw,88px)] font-light leading-[0.98] tracking-[-0.045em] text-fg">
            Explore the digital world.
          </h1>
          <p className="mt-5 text-[clamp(17px,1.5vw,21px)] font-light text-fg-2">Исследуйте цифровой мир.</p>
          <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-fg-3">
            Анализируйте технологии, функциональность, масштаб и стоимость цифровых продуктов по всему миру.
          </p>
          <div className="mt-10 max-w-[780px]">
            <SearchBox autoFocus />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1320px] space-y-20 px-[var(--pad-x)] pt-16">
        {/* --------------------------------------------------------- recent */}
        <section>
          <SectionTitle kicker="Новое" title="Недавно проверенные сайты" href="/index/catalog?sort=recent" linkLabel="Весь каталог" />
          {recent.length ? (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recent.map((r) => (
                <li key={r.domain}>
                  <Link href={siteHref(r.domain)} className="group block rounded-[14px] border border-line bg-ink-1/70 p-5 transition-colors hover:border-line-2">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="truncate text-[16px] text-fg">{r.name}</p>
                        <p className="truncate text-[12.5px] text-fg-3">{r.domain}</p>
                      </div>
                      <span className="vx-num text-[28px] leading-none text-fg">{r.scores.overall}</span>
                    </div>
                    <div className="mt-4"><Bar value={r.scores.overall} /></div>
                    <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-fg-3">
                      <span>{industryName(r.industry)}</span>
                      <span>{countryName(r.country)}</span>
                      <span>{dateRu(r.analyzedAt)}</span>
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Пока пусто. Введите адрес сайта выше.</Empty>
          )}
        </section>

        {/* -------------------------------------------------------- catalog */}
        {byScore.length > 0 && (
          <section>
            <SectionTitle kicker="Рейтинг" title="Лучшие сайты по оценке" href="/index/catalog" linkLabel="Открыть каталог" />
            <Panel>
              <CatalogTable rows={byScore.slice(0, 10)} />
            </Panel>
          </section>
        )}

        {/* ------------------------------------------------------- rankings */}
        {(countries.length > 0 || industries.length > 0) && (
          <section className="grid gap-6 lg:grid-cols-2">
            {[
              { title: "По странам", list: countries, by: "country" as const, name: countryName },
              { title: "По отраслям", list: industries, by: "industry" as const, name: industryName },
            ].map((block) => (
              <Panel key={block.by} title={block.title} aside={<Link href={`/index/rankings?by=${block.by}`} className="vx-link text-[12.5px]">Все →</Link>}>
                <ul className="divide-y divide-line">
                  {block.list.map((g) => (
                    <li key={g.key}>
                      <Link href={`/index/rankings?by=${block.by}&key=${g.key}`} className="group flex items-center justify-between gap-4 py-3">
                        <span className="min-w-0">
                          <span className="block text-[14.5px] text-fg group-hover:underline">{block.name(g.key)}</span>
                          <span className="block truncate text-[12.5px] text-fg-3">лидер: {g.list[0]!.name} · {g.list[0]!.scores.overall}</span>
                        </span>
                        <span className="shrink-0 text-[12.5px] text-fg-3">{g.list.length} {g.list.length === 1 ? "продукт" : "продуктов"}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Panel>
            ))}
          </section>
        )}

        {/* -------------------------------------------------------- compare */}
        {pairs.length > 0 && (
          <section>
            <SectionTitle kicker="Сравнение" title="Кто сильнее" href="/index/compare" linkLabel="Сравнить свои" />
            <ul className="grid gap-3 sm:grid-cols-2">
              {pairs.map((p) => (
                <li key={p.industry}>
                  <Link href={`/index/compare?a=${p.a.domain}&b=${p.b.domain}`} className="block rounded-[14px] border border-line bg-ink-1/70 p-5 transition-colors hover:border-line-2">
                    <p className="vx-label mb-4">{industryName(p.industry)}</p>
                    {[p.a, p.b].map((x) => (
                      <div key={x.domain} className="mb-3 last:mb-0">
                        <div className="mb-1.5 flex justify-between text-[14px]">
                          <span className="text-fg">{x.name}</span>
                          <span className="tabular-nums text-fg-2">{x.scores.overall}</span>
                        </div>
                        <Bar value={x.scores.overall} muted={x === p.b} />
                      </div>
                    ))}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* -------------------------------------------------------- changes */}
        {changes.length > 0 && (
          <section>
            <SectionTitle kicker="Изменения" title="Что поменялось на сайтах" />
            <Panel>
              <ul className="divide-y divide-line">
                {changes.slice(0, 8).map((c) => (
                  <li key={`${c.domain}-${c.at}`} className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:gap-6">
                    <Link href={siteHref(c.domain)} className="w-[200px] shrink-0 text-[14px] text-fg hover:underline">{c.domain}</Link>
                    <span className="flex flex-1 flex-wrap gap-1.5 text-[12.5px]">
                      {c.added.map((k) => <span key={k} className="rounded-full border border-white/20 px-2 py-0.5 text-fg-2">+ {changeLabel(k)}</span>)}
                      {c.removed.map((k) => <span key={k} className="rounded-full border border-line px-2 py-0.5 text-fg-3 line-through">{changeLabel(k)}</span>)}
                    </span>
                    <span className="shrink-0 text-[12.5px] text-fg-3">{dateRu(c.at)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          </section>
        )}

        {/* ------------------------------------------------ builder + method */}
        <section className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <Link href="/index/builder" className="group relative block overflow-hidden rounded-[14px] border border-line-2 bg-[linear-gradient(160deg,#18191d,#0b0b0d)] p-7 sm:p-9">
            <p className="vx-label mb-5">Digital Builder</p>
            <h2 className="max-w-[18ch] text-[clamp(26px,2.6vw,36px)] font-light leading-[1.08] tracking-[-0.03em] text-fg">
              Соберите свой сайт и получите оценку.
            </h2>
            <p className="mt-4 max-w-[48ch] text-[14.5px] leading-relaxed text-fg-3">
              Отметьте нужные функции — и сразу увидите оценку и срок.
            </p>
            <span className="btn btn-sm btn-chrome mt-7">Открыть Builder →</span>
          </Link>
          <Panel title="Как мы считаем">
            <ul className="space-y-3.5 text-[14px] leading-relaxed text-fg-2">
              <li>Смотрим только открытые страницы сайта.</li>
              <li>Находим функции и технологии, которые видно снаружи. Ничего не придумываем.</li>
              <li>Оценка проекта — сколько за похожий сайт возьмут студии.</li>
            </ul>
            <Link href="/index/methodology" className="vx-link mt-5 inline-block text-[13px]">Подробнее →</Link>
          </Panel>
        </section>
      </div>
    </>
  );
}
