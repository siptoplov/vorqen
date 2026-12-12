import Link from "next/link";
import type { ReactNode } from "react";
import type { Scores } from "@/lib/vindex/types";

/** Small presentational pieces shared by every VORQEN INDEX page (server-safe). */

/** Full amounts with grouped thousands: $1 000, $12 500 (non-breaking space, same on server and client). */
export const usd = (n: number) => `$${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}`;
export const usdRange = (a: number, b: number) => `${usd(a)} – ${usd(b)}`;
export const dateRu = (iso: string) =>
  new Date(iso).toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" });
export const siteHref = (domain: string) => `/index/site/${encodeURIComponent(domain)}`;

export const SCORE_LABELS: Record<keyof Scores, string> = {
  overall: "Оценка",
  functionality: "Функциональность",
  scale: "Масштаб",
  technology: "Технологии",
  ux: "Дизайн и UX",
  performance: "Скорость",
};
export const SCORE_KEYS = ["functionality", "scale", "technology", "ux", "performance"] as const;

export function Panel({ title, aside, children, className = "" }: { title?: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[14px] border border-line bg-ink-1/70 ${className}`}>
      {title && (
        <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5">
          <h2 className="vx-label">{title}</h2>
          {aside}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function SectionTitle({ kicker, title, href, linkLabel }: { kicker: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-6">
      <div>
        <p className="vx-label mb-2.5">{kicker}</p>
        <h2 className="text-[22px] font-light tracking-[-0.02em] text-fg sm:text-[26px]">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="vx-link shrink-0 text-[13px]">
          {linkLabel ?? "Все"} →
        </Link>
      )}
    </div>
  );
}

export function Bar({ value, max = 100, muted }: { value: number; max?: number; muted?: boolean }) {
  const w = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <span className="relative block h-[3px] w-full overflow-hidden rounded-full bg-white/[0.06]" aria-hidden>
      <span className={`absolute inset-y-0 left-0 rounded-full ${muted ? "bg-steel-2" : "bg-[linear-gradient(90deg,#6b7078,#edeef0)]"}`} style={{ width: `${w}%` }} />
    </span>
  );
}

export function ScoreRing({ value, size = 132, label = "Индекс" }: { value: number; size?: number; label?: string }) {
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(255 255 255 / 0.07)" strokeWidth="3" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#vx-ring)" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${(c * value) / 100} ${c}`} />
        <defs>
          <linearGradient id="vx-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#6b7078" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="vx-num leading-none text-fg" style={{ fontSize: size * 0.28 }}>{value}</span>
        <span className="mt-1 text-[11px] text-fg-3">из 100</span>
      </div>
      {label && <span className="absolute inset-x-0 -bottom-7 text-center text-[12px] text-fg-3">{label}</span>}
    </div>
  );
}

/** Pentagon radar of the five sub-scores; optional second series for comparisons. */
export function Radar({ a, b, size = 240 }: { a: Scores; b?: Scores; size?: number }) {
  const cx = size / 2;
  const cy = size / 2 + 6;
  const R = size / 2 - 34;
  const pt = (i: number, v: number) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / SCORE_KEYS.length;
    return [cx + Math.cos(ang) * R * (v / 100), cy + Math.sin(ang) * R * (v / 100)] as const;
  };
  const poly = (s: Scores) => SCORE_KEYS.map((k, i) => pt(i, s[k]).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-auto w-full max-w-[280px]" role="img" aria-label="Профиль оценок">
      {[25, 50, 75, 100].map((g) => (
        <polygon key={g} points={SCORE_KEYS.map((_, i) => pt(i, g).join(",")).join(" ")} fill="none" stroke="rgb(255 255 255 / 0.07)" />
      ))}
      {SCORE_KEYS.map((_, i) => {
        const [x, y] = pt(i, 100);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgb(255 255 255 / 0.06)" />;
      })}
      {b && <polygon points={poly(b)} fill="rgb(107 112 120 / 0.18)" stroke="#6b7078" strokeDasharray="3 3" />}
      <polygon points={poly(a)} fill="rgb(232 240 255 / 0.10)" stroke="#e8f0ff" strokeWidth="1.2" />
      {SCORE_KEYS.map((k, i) => {
        const [x, y] = pt(i, 122);
        return (
          <text key={k} x={x} y={y} textAnchor="middle" dominantBaseline="middle" className="fill-[rgb(237_238_240_/_0.55)] text-[9.5px]">
            {SCORE_LABELS[k]}
          </text>
        );
      })}
    </svg>
  );
}

export function LevelDots({ level }: { level: number }) {
  return (
    <span className="inline-flex gap-[3px]" aria-label={`уровень ${level} из 3`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={`h-[6px] w-[6px] rounded-full ${i <= level ? "bg-fg" : "bg-white/10"}`} />
      ))}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-[10px] border border-dashed border-line-2 px-5 py-8 text-center text-[14px] text-fg-3">{children}</p>;
}

export function Chip({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center rounded-full border border-line-2 px-2.5 py-1 text-[12px] text-fg-2">{children}</span>;
}
