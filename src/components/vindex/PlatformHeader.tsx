"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Emblem } from "@/components/ui/Brand";

export const PLATFORM_NAV = [
  { href: "/index", label: "Обзор" },
  { href: "/index/catalog", label: "Каталог" },
  { href: "/index/rankings", label: "Рейтинги" },
  { href: "/index/compare", label: "Сравнение" },
  { href: "/index/builder", label: "Digital Builder" },
  { href: "/index/methodology", label: "Методология" },
];

export function PlatformHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const active = (href: string) => (href === "/index" ? path === "/index" : path.startsWith(href));

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-ink-0/85 backdrop-blur-md">
      <div className="mx-auto flex h-[60px] max-w-[1320px] items-center gap-8 px-[var(--pad-x)]">
        <span className="flex items-center gap-3 font-[family-name:var(--font-display)] text-[11px] tracking-[0.36em]">
          <Link href="/" className="flex items-center gap-3 text-fg transition-opacity hover:opacity-70" aria-label="VORQEN — главная">
            <Emblem className="h-[17px] w-auto" />
            VORQEN
          </Link>
          <Link href="/index" className="text-fg-3 transition-colors hover:text-fg" aria-label="VORQEN INDEX — обзор">INDEX</Link>
        </span>
        <nav aria-label="Навигация платформы" className="hidden flex-1 lg:block">
          <ul className="flex items-center gap-1">
            {PLATFORM_NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={active(n.href) ? "page" : undefined}
                  className={`rounded-full px-3.5 py-1.5 text-[13px] transition-colors ${active(n.href) ? "bg-white/[0.07] text-fg" : "text-fg-2 hover:text-fg"}`}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <Link href="/" className="vx-link hidden text-[13px] sm:inline">
            ← VORQEN
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="vx-menu"
            aria-label={open ? "Закрыть меню" : "Открыть меню"}
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-line-2 lg:hidden"
          >
            <span className={`absolute h-px w-3.5 bg-fg transition-transform ${open ? "rotate-45" : "-translate-y-[3px]"}`} />
            <span className={`absolute h-px w-3.5 bg-fg transition-transform ${open ? "-rotate-45" : "translate-y-[3px]"}`} />
          </button>
        </div>
      </div>
      {open && (
        <nav id="vx-menu" aria-label="Мобильная навигация платформы" className="border-t border-line px-[var(--pad-x)] pb-5 pt-2 lg:hidden">
          <ul>
            {PLATFORM_NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className={`block border-b border-line py-3.5 text-[16px] ${active(n.href) ? "text-fg" : "text-fg-2"}`}>
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/" className="block py-3.5 text-[16px] text-fg-3">
                ← Вернуться на VORQEN
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
