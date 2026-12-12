/** VORQEN INDEX — shared data shapes. A Passport is the stored result of one analysis. */

export type Level = 0 | 1 | 2 | 3; // 0 absent · 1 basic · 2 developed · 3 advanced

export type PageSample = {
  url: string;
  status: number;
  html: string;
  headers: Record<string, string>;
  ms: number;
  bytes: number;
};

export type CrawlResult = {
  origin: string;
  finalUrl: string;
  pages: PageSample[];
  robots: string | null;
  sitemapUrls: number | null;
  internalLinks: string[];
  tls: boolean;
  startedAt: number;
  elapsedMs: number;
};

export type FeatureHit = { id: string; level: Level; evidence: string[] };
export type TechHit = { id: string; evidence: string };

export type Metric = { id: string; label: string; value: number; note: string };

export type Scores = {
  functionality: number; // 0–100
  technology: number;
  scale: number;
  ux: number;
  performance: number;
  overall: number;
};

export type Estimate = {
  hoursMin: number;
  hoursMax: number;
  costMin: number; // USD
  costMax: number;
  weeksMin: number;
  weeksMax: number;
  lines: EstimateLine[];
};

/** One part of the price, with what was found on the site that drives it. */
export type EstimateLine = { id: string; label: string; hours: [number, number]; tier?: 1 | 2 | 3; why?: string[] };

/** What the site's look is built from: measured in its markup, used to size design and front-end work. */
export type DesignSignals = {
  motion: string[]; // animation libraries found
  webgl: boolean;
  video: number; // <video> elements across analyzed pages
  fonts: number; // custom typefaces loaded
  images: number; // images on the home page
  tokens: number; // CSS custom properties: a bespoke design system leaves many
  templates: number; // distinctly built page types among analyzed pages
};

export type Passport = {
  domain: string;
  name: string;
  title: string;
  description: string;
  url: string;
  country: { code: string; basis: string } | null;
  industry: { id: string; basis: string } | null;
  languages: string[];
  features: FeatureHit[];
  tech: TechHit[];
  scale: Metric[];
  ux: Metric[];
  performance: Metric[];
  /** measured against the norm of the site's industry */
  scores: Scores;
  /** overall index on the shared scale, where a full platform is the norm */
  globalOverall?: number;
  estimate: Estimate;
  design?: DesignSignals;
  pagesAnalyzed: number;
  /** little server-rendered content (JS-only app or most pages unreachable): scores understate the product */
  limited?: boolean;
  analyzedAt: string; // ISO
  engine: string;
};

/** Compact row kept in the catalog index. */
export type CatalogEntry = {
  domain: string;
  name: string;
  country: string | null;
  industry: string | null;
  scores: Scores;
  costMin: number;
  costMax: number;
  features: number;
  tech: number;
  analyzedAt: string;
};

export type ChangeEvent = {
  domain: string;
  at: string;
  added: string[]; // "tech:react", "feature:cart"
  removed: string[];
};
