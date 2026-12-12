import type { Metadata } from "next";
import { Builder } from "@/components/vindex/Builder";
import { getPassport } from "@/lib/vindex/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Digital Builder — оценка проекта" };

type Props = { searchParams: Promise<{ from?: string }> };

const DEFAULT: Record<string, 1 | 2 | 3> = { catalog: 2, search: 1, auth: 1, signup: 1 };

export default async function BuilderPage({ searchParams }: Props) {
  const { from } = await searchParams;
  const p = from ? await getPassport(from) : null;
  const initial = p ? Object.fromEntries(p.features.map((f) => [f.id, f.level as 1 | 2 | 3])) : DEFAULT;

  return (
    <div className="mx-auto max-w-[1320px] px-[var(--pad-x)] pt-12">
      <p className="vx-label mb-3">Digital Builder</p>
      <h1 className="text-[clamp(30px,3.6vw,48px)] font-light tracking-[-0.035em] text-fg">Спроектируйте цифровой продукт</h1>
      <p className="mb-8 mt-3 max-w-[70ch] text-[14.5px] leading-relaxed text-fg-3">
        Отметьте нужные функции — и увидите, сколько за такой проект возьмут студии.
      </p>
      <Builder initial={initial} from={p ? { name: p.name, domain: p.domain } : undefined} />
    </div>
  );
}
