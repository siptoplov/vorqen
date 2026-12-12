import { LEVEL_FACTOR } from "./estimate";
import { FEATURE_BY_ID } from "./features";
import { industryScope } from "./taxonomy";
import type { FeatureHit, Metric, Scores, TechHit } from "./types";

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const sat = (x: number, k: number) => 100 * (1 - Math.exp(-x / k)); // saturating curve

export type ScoreInput = {
  features: FeatureHit[];
  tech: TechHit[];
  scale: Metric[];
  ux: Metric[];
  performance: Metric[];
  /** industry id; null scores on the shared scale, where a full platform is the norm */
  industry: string | null;
};

/**
 * Five sub-scores and the overall index. Functionality, scale and technology are measured
 * against what a complete product looks like in the site's industry (INDUSTRY_SCOPE), so a
 * gym site is compared with the norm for gyms, not with a marketplace. UX and speed don't
 * depend on the industry.
 */
export function computeScores({ features, tech, scale, ux, performance: perf, industry }: ScoreInput): Scores {
  const k = industryScope(industry);
  const funcWeight = features.reduce((s, f) => {
    const h = FEATURE_BY_ID[f.id]?.hours ?? [0, 0];
    return s + ((h[0] + h[1]) / 2) * LEVEL_FACTOR[f.level as 1 | 2 | 3];
  }, 0);
  // breadth (how many modules, how developed) and depth (how heavy they are to build) together
  const breadth = features.reduce((s, f) => s + f.level, 0);
  const functionality = clamp(sat(breadth, 10 * k) * 0.6 + sat(funcWeight, 250 * k) * 0.4);
  const cats = new Set(tech.map((t) => t.id)).size;
  const sec = tech.filter((t) => ["hsts", "csp"].includes(t.id)).length;
  const technology = clamp(sat(cats, 9 * Math.max(0.5, k)) * 0.8 + sec * 10);
  const v = (id: string) => scale.find((m) => m.id === id)?.value ?? 0;
  const scaleScore = clamp(
    sat(Math.log10(1 + v("pages")), 2.2 * k) * 0.35 + sat(v("sections"), 12 * k) * 0.2 + sat(v("modules"), 8 * k) * 0.25 + sat(v("languages") - 1, 3) * 0.2,
  );
  const avg = (m: Metric[]) => clamp(m.reduce((s, x) => s + x.value, 0) / Math.max(1, m.length));
  const uxScore = avg(ux);
  const performance = avg(perf);
  const overall = clamp(functionality * 0.3 + scaleScore * 0.2 + technology * 0.15 + uxScore * 0.2 + performance * 0.15);
  return { functionality, technology, scale: scaleScore, ux: uxScore, performance, overall };
}
