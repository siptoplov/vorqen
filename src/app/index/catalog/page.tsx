import type { Metadata } from "next";
import Link from "next/link";
import { CatalogTable } from "@/components/vindex/CatalogTable";
import { SearchBox } from "@/components/vindex/SearchBox";
import { Empty, Panel } from "@/components/vindex/ui";
import { listCatalog } from "@/lib/vindex/store";
import { countryName, industryName } from "@/lib/vindex/taxonomy";
import type { CatalogEntry } from "@/lib/vindex/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Каталог исследованных продуктов" };

const SORTS: Record<string, { label: string; fn: (a: CatalogEntry, b: CatalogEntry) => number }> = {
  index: { label: "Оценка", fn: (a, b) => b.scores.overall - a.scores.overall },
  functionality: { label: "Функциональность", fn: (a, b) => b.scores.functionality - a.scores.functionality },
  scale: { label: "Масштаб", fn: (a, b) => b.scores.scale - a.scores.scale },
  ux: { label: "Удобство", fn: (a, b) => b.scores.ux - a.scores.ux },
  performance: { label: "Скорость", fn: (a, b) => b.scores.performance - a.scores.performance },
  cost: { label: "Оценка проекта", fn: (a, b) => b.costMax - a.costMax },
  recent: { label: "Новые", fn: (a, b) => b.analyzedAt.localeCompare(a.analyzedAt) },
};

type Props = { searchParams: Promise<{ country?: string; industry?: string; sort?: string; q?: string }> };

export default async function CatalogPage({ searchParams }: Props) {
  const sp = await searchParams;
  const all = await listCatalog();
  const sort = SORTS[sp.sort ?? ""] ? sp.sort! : "index";
  const q = (sp.q ?? "").trim().toLowerCase();
  const rows = all
    .filter((r) => (!sp.country || r.country === sp.country) && (!sp.industry || r.industry === sp.industry))
    .filter((r) => !q || r.name.toLowerCase().includes(q) || r.domain.includes(q))
    .sort(SORTS[sort]!.fn);
  const countries = [...new Set(all.map((r) => r.country).filter(Boolean) as string[])].sort((a, b) => countryName(a).localeCompare(countryName(b), "ru"));
  const industries = [...new Set(all.map((r) => r.industry).filter(Boolean) as string[])].sort((a, b) => industryName(a).localeCompare(industryName(b), "ru"));
  const href = (patch: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const merged = { country: sp.country, industry: sp.industry, sort, q: sp.q, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) u.set(k, v);
    return `/index/catalog?${u}`;
  };

  return (
    <div className="mx-auto max-w-[1320px] px-[var(--pad-x)] pt-12">
      <p className="vx-label mb-3">Каталог</p>
      <h1 className="text-[clamp(30px,3.6vw,48px)] font-light tracking-[-0.035em] text-fg">Каталог сайтов</h1>
      <p className="mt-3 text-[14.5px] text-fg-3">{all.length} сайтов проверено. Нет нужного — введите его адрес в поиске.</p>

      <form action="/index/catalog" className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
        <input name="q" defaultValue={sp.q} placeholder="Название или адрес сайта" className="vx-input h-11 rounded-[10px] border border-line-2 bg-ink-1 px-4 text-[14px]" />
        <select name="country" defaultValue={sp.country ?? ""} className="h-11 rounded-[10px] border border-line-2 bg-ink-1 px-3 text-[14px] text-fg-2" aria-label="Страна">
          <option value="">Все страны</option>
          {countries.map((c) => <option key={c} value={c}>{countryName(c)}</option>)}
        </select>
        <select name="industry" defaultValue={sp.industry ?? ""} className="h-11 rounded-[10px] border border-line-2 bg-ink-1 px-3 text-[14px] text-fg-2" aria-label="Индустрия">
          <option value="">Все отрасли</option>
          {industries.map((c) => <option key={c} value={c}>{industryName(c)}</option>)}
        </select>
        <input type="hidden" name="sort" value={sort} />
        <button className="btn btn-sm btn-ghost h-11">Применить</button>
      </form>

      <div className="mt-5 flex flex-wrap items-center gap-1.5 text-[13px]">
        <span className="mr-2 text-fg-3">Сортировка:</span>
        {Object.entries(SORTS).map(([k, v]) => (
          <Link key={k} href={href({ sort: k })} className={`rounded-full px-3 py-1 ${k === sort ? "bg-white/[0.08] text-fg" : "text-fg-2 hover:text-fg"}`}>{v.label}</Link>
        ))}
      </div>

      <Panel className="mt-6">
        {rows.length ? (
          <CatalogTable rows={rows} rank={sort !== "recent"} />
        ) : q ? (
          <div className="py-4">
            <p className="mb-5 text-[14.5px] text-fg-2">
              «{sp.q}» в каталоге пока нет. Введите адрес сайта и проверьте его — это займёт около десяти секунд.
            </p>
            <SearchBox initial={sp.q} size="md" />
          </div>
        ) : (
          <Empty>Ничего не найдено. Измените фильтры.</Empty>
        )}
      </Panel>
    </div>
  );
}
