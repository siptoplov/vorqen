import type { Metadata } from "next";
import Link from "next/link";
import { Empty, LevelDots, Panel, Radar, SCORE_KEYS, SCORE_LABELS, siteHref, usdRange } from "@/components/vindex/ui";
import { FEATURES } from "@/lib/vindex/features";
import { getPassport, listCatalog } from "@/lib/vindex/store";
import { TECH_BY_ID } from "@/lib/vindex/tech";
import type { Passport } from "@/lib/vindex/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Сравнение цифровых продуктов" };

type Props = { searchParams: Promise<{ a?: string; b?: string }> };

export default async function ComparePage({ searchParams }: Props) {
  const sp = await searchParams;
  const catalog = (await listCatalog()).sort((x, y) => x.name.localeCompare(y.name));
  const [a, b] = await Promise.all([sp.a ? getPassport(sp.a) : null, sp.b ? getPassport(sp.b) : null]);

  return (
    <div className="mx-auto max-w-[1320px] px-[var(--pad-x)] pt-12">
      <p className="vx-label mb-3">Сравнение</p>
      <h1 className="text-[clamp(30px,3.6vw,48px)] font-light tracking-[-0.035em] text-fg">Сравнение цифровых продуктов</h1>

      <form action="/index/compare" className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        {(["a", "b"] as const).map((k) => (
          <select key={k} name={k} defaultValue={sp[k] ?? ""} aria-label={k === "a" ? "Первый продукт" : "Второй продукт"} className="h-11 rounded-[10px] border border-line-2 bg-ink-1 px-3 text-[14px] text-fg-2">
            <option value="">{k === "a" ? "Первый продукт" : "Второй продукт"}</option>
            {catalog.map((c) => <option key={c.domain} value={c.domain}>{c.name} — {c.domain}</option>)}
          </select>
        ))}
        <button className="btn btn-sm btn-chrome h-11">Сравнить</button>
      </form>

      {!a || !b ? (
        <div className="mt-8"><Empty>Выберите два продукта из каталога. Если нужного нет — проанализируйте его на <Link href="/index" className="underline">главной</Link>.</Empty></div>
      ) : (
        <Comparison a={a} b={b} />
      )}
    </div>
  );
}

function Comparison({ a, b }: { a: Passport; b: Passport }) {
  const fa = new Map(a.features.map((f) => [f.id, f.level]));
  const fb = new Map(b.features.map((f) => [f.id, f.level]));
  const ta = new Set(a.tech.map((t) => t.id));
  const tb = new Set(b.tech.map((t) => t.id));
  const shared = [...ta].filter((t) => tb.has(t));
  const onlyA = [...ta].filter((t) => !tb.has(t));
  const onlyB = [...tb].filter((t) => !ta.has(t));
  const tn = (id: string) => TECH_BY_ID[id]?.name ?? id;

  return (
    <div className="mt-8 space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
        <Panel>
          <div className="mb-5 grid grid-cols-[minmax(0,1fr)_56px_56px] gap-2 sm:grid-cols-[minmax(0,1fr)_70px_70px] sm:gap-3 text-[13px] text-fg-3">
            <span />
            <Link href={siteHref(a.domain)} className="truncate text-right text-fg hover:underline">{a.name}</Link>
            <Link href={siteHref(b.domain)} className="truncate text-right text-fg-2 hover:underline">{b.name}</Link>
          </div>
          <ul className="space-y-4">
            {(["overall", ...SCORE_KEYS] as const).map((k) => (
              <li key={k} className="grid grid-cols-[minmax(0,1fr)_56px_56px] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_70px_70px] sm:gap-3">
                <span className="text-[13.5px] text-fg-2">{SCORE_LABELS[k]}</span>
                <span className={`text-right tabular-nums ${a.scores[k] >= b.scores[k] ? "text-fg" : "text-fg-3"}`}>{a.scores[k]}</span>
                <span className={`text-right tabular-nums ${b.scores[k] >= a.scores[k] ? "text-fg" : "text-fg-3"}`}>{b.scores[k]}</span>
              </li>
            ))}
            <li className="grid grid-cols-[1fr_auto] items-center gap-3 border-t border-line pt-4 text-[13.5px]">
              <span className="text-fg-2">Оценка проекта</span>
              <span className="text-right text-fg-3">{usdRange(a.estimate.costMin, a.estimate.costMax)} · {usdRange(b.estimate.costMin, b.estimate.costMax)}</span>
            </li>
          </ul>
        </Panel>
        <Panel>
          <Radar a={a.scores} b={b.scores} size={260} />
          <p className="mt-2 flex justify-center gap-5 text-[12px] text-fg-3">
            <span className="flex items-center gap-1.5"><span className="h-px w-4 bg-glow" />{a.name}</span>
            <span className="flex items-center gap-1.5"><span className="h-px w-4 border-t border-dashed border-steel-2" />{b.name}</span>
          </p>
        </Panel>
      </div>

      <Panel title="Функциональные модули">
        <div className="-mx-5 overflow-x-auto px-5">
          <table className="vx-table min-w-[480px]">
            <thead>
              <tr><th>Модуль</th><th className="num">{a.name}</th><th className="num">{b.name}</th></tr>
            </thead>
            <tbody>
              {FEATURES.filter((f) => fa.has(f.id) || fb.has(f.id)).map((f) => (
                <tr key={f.id}>
                  <td className="text-fg-2">{f.label}</td>
                  <td className="num"><LevelDots level={fa.get(f.id) ?? 0} /></td>
                  <td className="num"><LevelDots level={fb.get(f.id) ?? 0} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Технологии">
        <div className="grid gap-6 sm:grid-cols-3">
          {[
            { t: `Только ${a.name}`, l: onlyA },
            { t: "Общие", l: shared },
            { t: `Только ${b.name}`, l: onlyB },
          ].map((c) => (
            <div key={c.t}>
              <p className="vx-label mb-3">{c.t}</p>
              <p className="text-[13.5px] leading-relaxed text-fg-2">{c.l.length ? c.l.map(tn).join(", ") : "—"}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
