"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { estimateFrom } from "@/lib/vindex/estimate";
import { FEATURES, GROUPS } from "@/lib/vindex/features";
import { usdRange } from "./ui";

type Sel = Record<string, 1 | 2 | 3>;
const DESIGN_LEVELS = [
  { v: 1, label: "Простой", hint: "Аккуратный шаблонный вид, без анимаций и видео." },
  { v: 2, label: "Свой", hint: "Свой фирменный стиль, шрифты, продуманные блоки." },
  { v: 3, label: "Сложный", hint: "Анимации, видео, 3D, много разных типов страниц." },
] as const;
const LEVELS = [
  { v: 1, label: "Базовый" },
  { v: 2, label: "Развитый" },
  { v: 3, label: "Продвинутый" },
] as const;

export function Builder({ initial, from }: { initial: Sel; from?: { name: string; domain: string } }) {
  const [sel, setSel] = useState<Sel>(initial);
  const [languages, setLanguages] = useState(1);
  const [sections, setSections] = useState(8);
  const [design, setDesign] = useState<1 | 2 | 3>(2);
  const est = useMemo(
    () => estimateFrom({ features: Object.entries(sel).map(([id, level]) => ({ id, level })), languages, sections, designTier: design }),
    [sel, languages, sections, design],
  );
  const toggle = (id: string) =>
    setSel((s) => {
      const n = { ...s };
      if (n[id]) delete n[id];
      else n[id] = 2;
      return n;
    });

  const brief = `Хочу обсудить разработку продукта.\nМодули: ${FEATURES.filter((f) => sel[f.id]).map((f) => f.label).join(", ") || "—"}.\nДизайн: ${DESIGN_LEVELS.find((d) => d.v === design)!.label.toLowerCase()}. Языков: ${languages}, разделов: ~${sections}.\nОриентир VORQEN INDEX: ${usdRange(est.costMin, est.costMax)}, ${est.weeksMin}–${est.weeksMax} нед.`;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      <div className="space-y-6">
        {from && (
          <p className="rounded-[10px] border border-line-2 px-4 py-3 text-[13.5px] text-fg-2">
            Модули предзаполнены по паспорту <Link href={`/index/site/${from.domain}`} className="text-fg underline">{from.name}</Link>. Уберите лишнее или добавьте своё.
          </p>
        )}
        {Object.entries(GROUPS).map(([g, label]) => (
          <section key={g} className="rounded-[14px] border border-line bg-ink-1/70">
            <h2 className="vx-label border-b border-line px-5 py-3.5">{label}</h2>
            <ul className="divide-y divide-line">
              {FEATURES.filter((f) => f.group === g).map((f) => {
                const on = !!sel[f.id];
                return (
                  <li key={f.id} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <label className="flex cursor-pointer items-center gap-3 text-[14px]">
                      <input type="checkbox" checked={on} onChange={() => toggle(f.id)} className="h-4 w-4 accent-[#e8f0ff]" />
                      <span className={on ? "text-fg" : "text-fg-2"}>{f.label}</span>
                      <span className="text-[12px] text-fg-3">{f.hours[0]}–{f.hours[1]} ч</span>
                    </label>
                    {on && (
                      <span className="flex gap-1" role="radiogroup" aria-label={`Уровень: ${f.label}`}>
                        {LEVELS.map((l) => (
                          <button
                            key={l.v}
                            type="button"
                            role="radio"
                            aria-checked={sel[f.id] === l.v}
                            onClick={() => setSel((s) => ({ ...s, [f.id]: l.v }))}
                            className={`rounded-full px-3 py-1 text-[12px] ${sel[f.id] === l.v ? "bg-white/[0.1] text-fg" : "text-fg-3 hover:text-fg"}`}
                          >
                            {l.label}
                          </button>
                        ))}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-[84px]">
        <div className="rounded-[14px] border border-line-2 bg-[linear-gradient(160deg,#18191d,#0b0b0d)] p-6">
          <p className="vx-label mb-4">Оценка проекта</p>
          <p className="vx-num text-[36px] leading-none text-fg">{usdRange(est.costMin, est.costMax)}</p>
          <p className="mt-2 text-[13px] text-fg-3">столько возьмут студии · {est.weeksMin}–{est.weeksMax} недель</p>
          <div className="mt-6 space-y-5">
            <div className="text-[13px] text-fg-2">
              <span>Дизайн</span>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {DESIGN_LEVELS.map((d) => (
                  <button key={d.v} type="button" onClick={() => setDesign(d.v)} title={d.hint} className={`rounded-[8px] border px-2 py-2 text-[12.5px] transition-colors ${design === d.v ? "border-fg/60 bg-white/[0.08] text-fg" : "border-line-2 text-fg-3 hover:text-fg"}`}>
                    {d.label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[12px] text-fg-3">{DESIGN_LEVELS.find((d) => d.v === design)!.hint}</p>
            </div>
            <label className="block text-[13px] text-fg-2">
              <span className="flex justify-between"><span>Языков</span><span className="tabular-nums text-fg">{languages}</span></span>
              <input type="range" min={1} max={8} value={languages} onChange={(e) => setLanguages(+e.target.value)} className="mt-2 w-full accent-[#e8f0ff]" />
            </label>
            <label className="block text-[13px] text-fg-2">
              <span className="flex justify-between"><span>Разделов сайта</span><span className="tabular-nums text-fg">{sections}</span></span>
              <input type="range" min={3} max={40} value={sections} onChange={(e) => setSections(+e.target.value)} className="mt-2 w-full accent-[#e8f0ff]" />
            </label>
          </div>
          <Link href={`/?brief=${encodeURIComponent(brief)}#contact`} className="btn btn-chrome mt-6 w-full">Обсудить цену с VORQEN</Link>
        </div>
        <p className="px-1 text-[12px] leading-relaxed text-fg-3">
          Средняя цена у студий на рынке. Цена в VORQEN — индивидуально, после обсуждения.
        </p>
      </aside>
    </div>
  );
}
