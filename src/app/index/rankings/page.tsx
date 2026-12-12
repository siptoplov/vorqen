import type { Metadata } from "next";
import Link from "next/link";
import { CatalogTable } from "@/components/vindex/CatalogTable";
import { Empty, Panel } from "@/components/vindex/ui";
import { listCatalog } from "@/lib/vindex/store";
import { countryName, industryName } from "@/lib/vindex/taxonomy";
import type { CatalogEntry } from "@/lib/vindex/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Рейтинги по странам и индустриям" };

type Props = { searchParams: Promise<{ by?: string; key?: string }> };

export default async function RankingsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const by = sp.by === "industry" ? "industry" : "country";
  const name = by === "country" ? countryName : industryName;
  const all = await listCatalog();
  const groups = new Map<string, CatalogEntry[]>();
  for (const r of all) {
    const k = r[by];
    if (k) groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  const list = [...groups.entries()]
    .map(([k, rows]) => {
      const sorted = rows.sort((a, b) => b.scores.overall - a.scores.overall);
      const avg = Math.round(sorted.reduce((s, r) => s + r.scores.overall, 0) / sorted.length);
      return { key: k, rows: sorted, avg };
    })
    .sort((a, b) => b.rows.length - a.rows.length || b.avg - a.avg);
  const selected = list.find((g) => g.key === sp.key) ?? list[0];

  return (
    <div className="mx-auto max-w-[1320px] px-[var(--pad-x)] pt-12">
      <p className="vx-label mb-3">Рейтинги</p>
      <h1 className="text-[clamp(30px,3.6vw,48px)] font-light tracking-[-0.035em] text-fg">
        {by === "country" ? "Рейтинги по странам" : "Рейтинги по индустриям"}
      </h1>
      <div className="mt-6 flex gap-1.5 text-[13.5px]">
        {(["country", "industry"] as const).map((b) => (
          <Link key={b} href={`/index/rankings?by=${b}`} className={`rounded-full px-4 py-1.5 ${b === by ? "bg-white/[0.08] text-fg" : "text-fg-2 hover:text-fg"}`}>
            {b === "country" ? "Страны" : "Индустрии"}
          </Link>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="mt-8"><Empty>Рейтинги появятся, когда в каталоге будут продукты с определённой {by === "country" ? "страной" : "индустрией"}.</Empty></div>
      ) : (
        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <Panel>
            <ul className="-my-1">
              {list.map((g) => (
                <li key={g.key}>
                  <Link
                    href={`/index/rankings?by=${by}&key=${g.key}`}
                    aria-current={g.key === selected?.key ? "true" : undefined}
                    className={`flex items-center justify-between gap-3 rounded-[8px] px-3 py-2.5 text-[14px] ${g.key === selected?.key ? "bg-white/[0.06] text-fg" : "text-fg-2 hover:text-fg"}`}
                  >
                    <span>{name(g.key)}</span>
                    <span className="text-[12px] tabular-nums text-fg-3">{g.rows.length} · ср. {g.avg}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
          {selected && (
            <Panel title={`${name(selected.key)} — ${selected.rows.length} продукт(ов), средний индекс ${selected.avg}`}>
              <CatalogTable rows={selected.rows} />
            </Panel>
          )}
        </div>
      )}
    </div>
  );
}
