"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { siteHref } from "./ui";

const STEPS = ["Открываем сайт", "Смотрим разделы", "Ищем функции и технологии", "Считаем оценку и цену"];

type Match = { domain: string; name: string };

export function SearchBox({ initial = "", size = "lg", autoFocus }: { initial?: string; size?: "lg" | "md"; autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [matches, setMatches] = useState<Match[] | null>(null);

  useEffect(() => {
    if (!busy) return;
    setStep(0);
    const id = setInterval(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), 1700);
    return () => clearInterval(id);
  }, [busy]);

  async function run(query: string, force = false) {
    setBusy(true);
    setError(null);
    setMatches(null);
    try {
      const res = await fetch("/api/vindex/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, force }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string; kind?: string; domain?: string; matches?: Match[] };
      if (!data.ok) setError(data.error ?? "Не удалось выполнить анализ.");
      else if (data.kind === "passport" && data.domain) {
        router.push(siteHref(data.domain));
        router.refresh();
        return;
      } else setMatches(data.matches ?? []);
    } catch {
      setError("Нет соединения с сервером.");
    }
    setBusy(false);
  }

  const lg = size === "lg";
  return (
    <div className="w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim() && !busy) void run(q.trim());
        }}
        className={`relative flex items-center overflow-hidden rounded-[14px] border border-line-2 bg-ink-1/90 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)] transition-colors focus-within:border-white/30 ${lg ? "h-[64px] pl-5 pr-2" : "h-[52px] pl-4 pr-1.5"}`}
        role="search"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="shrink-0 text-fg-3" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <label htmlFor="vx-q" className="sr-only">Адрес сайта, домен или название компании</label>
        <input
          id="vx-q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="stripe.com, https://ozon.ru или название компании"
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
          disabled={busy}
          className={`vx-input ml-3.5 min-w-0 flex-1 ${lg ? "text-[17px]" : "text-[15px]"}`}
        />
        <button type="submit" disabled={busy || !q.trim()} className={`btn btn-chrome shrink-0 disabled:opacity-50 ${lg ? "h-12 px-6" : "h-10 px-5 text-[13px]"}`}>
          {busy ? "Анализ…" : "Анализировать"}
        </button>
        {busy && (
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-px overflow-hidden" aria-hidden>
            <span className="vx-scan block h-full w-1/2 bg-[linear-gradient(90deg,transparent,#e8f0ff,transparent)]" />
          </span>
        )}
      </form>
      <div className="mt-3 min-h-[22px] text-[13px]" aria-live="polite">
        {busy && <p className="text-fg-2">{STEPS[step]}…</p>}
        {error && <p className="text-[#f3b7b7]">{error}</p>}
        {matches && matches.length === 0 && (
          <p className="text-fg-3">В каталоге нет такой компании. Введите адрес её сайта, например <span className="text-fg-2">company.com</span>, чтобы запустить анализ.</p>
        )}
        {matches && matches.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {matches.map((m) => (
              <li key={m.domain}>
                <a href={siteHref(m.domain)} className="inline-flex items-center gap-2 rounded-full border border-line-2 px-3 py-1.5 text-fg-2 hover:text-fg">
                  {m.name} <span className="text-fg-3">{m.domain}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function ReanalyzeButton({ domain }: { domain: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setErr(null);
          const res = await fetch("/api/vindex/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: domain, force: true }) }).catch(() => null);
          const data = res ? ((await res.json()) as { ok: boolean; error?: string }) : { ok: false, error: "Нет соединения." };
          if (!data.ok) setErr(data.error ?? "Ошибка анализа.");
          router.refresh();
          setBusy(false);
        }}
        className="btn btn-sm btn-ghost disabled:opacity-50"
      >
        {busy ? "Обновляем…" : "Обновить анализ"}
      </button>
      {err && <span className="text-[12px] text-[#f3b7b7]">{err}</span>}
    </span>
  );
}
