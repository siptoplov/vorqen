import type { Metadata } from "next";
import Link from "next/link";
import { PlatformHeader } from "@/components/vindex/PlatformHeader";

export const metadata: Metadata = {
  title: { absolute: "VORQEN INDEX — The intelligence behind digital business", template: "%s · VORQEN INDEX" },
  description:
    "Исследуйте цифровой мир: анализ технологий, функциональности, масштаба и стоимости цифровых продуктов по всему миру.",
  alternates: { canonical: "/index" },
};

export default function IndexLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* the marketing site holds the page behind its preloader; the platform has none */}
      <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.remove('is-loading')" }} />
      <PlatformHeader />
      <main id="main" className="min-h-[70vh]">{children}</main>
      <footer className="mt-24 border-t border-line">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-4 px-[var(--pad-x)] py-10 text-[13px] text-fg-3 sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="font-[family-name:var(--font-display)] text-[10px] tracking-[0.32em] text-fg-2">VORQEN INDEX</span>
            <span className="ml-3">The intelligence behind digital business.</span>
          </p>
          <p className="flex gap-6">
            <Link href="/index/methodology" className="vx-link">Методология</Link>
            <Link href="/" className="vx-link">VORQEN</Link>
          </p>
        </div>
      </footer>
    </>
  );
}
