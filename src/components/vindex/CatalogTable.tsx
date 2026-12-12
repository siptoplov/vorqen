import Link from "next/link";
import { countryName, industryName } from "@/lib/vindex/taxonomy";
import type { CatalogEntry } from "@/lib/vindex/types";
import { Bar, siteHref, usdRange } from "./ui";

export function CatalogTable({ rows, rank = true }: { rows: CatalogEntry[]; rank?: boolean }) {
  return (
    <div className="-mx-5 overflow-x-auto px-5">
      <table className="vx-table min-w-[720px]">
        <thead>
          <tr>
            {rank && <th className="w-10">#</th>}
            <th>Сайт</th>
            <th>Страна</th>
            <th>Отрасль</th>
            <th className="w-[150px]">Оценка</th>
            <th className="num">Функций</th>
            <th className="num">Оценка проекта</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.domain}>
              {rank && <td className="text-fg-3 tabular-nums">{i + 1}</td>}
              <td>
                <Link href={siteHref(r.domain)} className="group block">
                  <span className="block text-fg group-hover:underline">{r.name}</span>
                  <span className="block text-[12px] text-fg-3">{r.domain}</span>
                </Link>
              </td>
              <td className="text-fg-2">{countryName(r.country)}</td>
              <td className="text-fg-2">{industryName(r.industry)}</td>
              <td>
                <span className="flex items-center gap-3">
                  <span className="w-7 text-right tabular-nums text-fg">{r.scores.overall}</span>
                  <Bar value={r.scores.overall} />
                </span>
              </td>
              <td className="num text-fg-2">{r.features}</td>
              <td className="num whitespace-nowrap text-fg-2">{usdRange(r.costMin, r.costMax)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
