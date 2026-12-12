import { promises as fs } from "node:fs";
import path from "node:path";
import seed from "@/data/vindex-seed.json";
import { estimateOf } from "./estimate";
import { computeScores } from "./scores";
import type { CatalogEntry, ChangeEvent, Passport } from "./types";

/**
 * Passport storage. Two layers:
 *  - seed: passports produced by the same engine ahead of launch and shipped
 *    with the build (src/data/vindex-seed.json), so the catalog is never empty;
 *  - live: analyses run by visitors — Netlify Blobs in production, a local
 *    folder (.data/vindex) in development. Live entries override seed ones.
 */

type KV = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
};

/** Scores and estimates are recomputed from the passport on read, so they always follow the current model. */
const reprice = (p: Passport): Passport => ({
  ...p,
  scores: computeScores({ ...p, industry: p.industry?.id ?? null }),
  globalOverall: computeScores({ ...p, industry: null }).overall,
  estimate: estimateOf(p),
});

const SEED = (seed as unknown as Passport[]).map(reprice);
const SEED_BY_DOMAIN = new Map(SEED.map((p) => [p.domain, p]));

type BlobsCtx = { edgeURL: string; siteID: string; token: string };
function blobsContext(): BlobsCtx | null {
  try {
    const c = JSON.parse(Buffer.from(process.env.NETLIFY_BLOBS_CONTEXT ?? "", "base64").toString()) as Partial<BlobsCtx>;
    return c.edgeURL && c.siteID && c.token ? (c as BlobsCtx) : null;
  } catch {
    return null;
  }
}

/** The runtime's own fetch: blob requests made through Next's patched fetch never return on Netlify. */
export const rawFetch = (): typeof fetch => (globalThis.fetch as typeof fetch & { _nextOriginalFetch?: typeof fetch })._nextOriginalFetch ?? globalThis.fetch;

const withTimeout = <T,>(p: Promise<T>, fallback: T, ms = 4000): Promise<T> =>
  Promise.race([p.catch(() => fallback), new Promise<T>((r) => setTimeout(() => r(fallback), ms))]);

let kvPromise: Promise<KV> | null = null;
function kv(): Promise<KV> {
  kvPromise ??= (async () => {
    const ctx = blobsContext();
    if (ctx) {
      // Netlify Blobs over plain HTTP: the official client hangs inside Next's server on Netlify
      const url = (k: string) => `${ctx.edgeURL}/${ctx.siteID}/site:vorqen-index/${encodeURIComponent(k)}`;
      const auth = { authorization: `Bearer ${ctx.token}` };
      return {
        get: (k) =>
          withTimeout(
            rawFetch()(url(k), { headers: auth, cache: "no-store", signal: AbortSignal.timeout(4000) }).then((r) => (r.ok ? r.text() : null)),
            null,
          ),
        set: async (k, v) =>
          void (await withTimeout(rawFetch()(url(k), { method: "PUT", headers: auth, body: v, signal: AbortSignal.timeout(6000) }), undefined, 6000)),
      };
    }
    const dir = process.env.NETLIFY_BLOBS_CONTEXT || process.env.NETLIFY ? path.join("/tmp", "vindex") : path.join(process.cwd(), ".data", "vindex");
    const file = (k: string) => path.join(dir, `${encodeURIComponent(k)}.json`);
    return {
      get: (k) => fs.readFile(file(k), "utf8").catch(() => null),
      set: async (k, v) => {
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(file(k), v);
      },
    };
  })();
  return kvPromise;
}

const parse = <T,>(s: string | null, fallback: T): T => {
  if (!s) return fallback;
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
};

export const toEntry = (p: Passport): CatalogEntry => ({
  domain: p.domain,
  name: p.name,
  country: p.country?.code ?? null,
  industry: p.industry?.id ?? null,
  scores: p.scores,
  costMin: p.estimate.costMin,
  costMax: p.estimate.costMax,
  features: p.features.length,
  tech: p.tech.length,
  analyzedAt: p.analyzedAt,
});

export async function getPassport(domain: string): Promise<Passport | null> {
  const live = parse<Passport | null>(await (await kv()).get(`site/${domain}`).catch(() => null), null);
  return live ? reprice(live) : (SEED_BY_DOMAIN.get(domain) ?? null);
}

export async function listCatalog(): Promise<CatalogEntry[]> {
  const live = parse<CatalogEntry[]>(await (await kv()).get("catalog").catch(() => null), []);
  const map = new Map<string, CatalogEntry>(SEED.map((p) => [p.domain, toEntry(p)]));
  // a live entry wins only when it is a newer analysis than the one shipped with the build
  for (const e of live) {
    const seeded = map.get(e.domain);
    if (!seeded || e.analyzedAt > seeded.analyzedAt) map.set(e.domain, e);
  }
  return [...map.values()];
}

export async function listChanges(): Promise<ChangeEvent[]> {
  return parse<ChangeEvent[]>(await (await kv()).get("changes").catch(() => null), []);
}

function diff(prev: Passport, next: Passport): ChangeEvent | null {
  const keys = (p: Passport) => new Set([...p.tech.map((t) => `tech:${t.id}`), ...p.features.map((f) => `feature:${f.id}`)]);
  const a = keys(prev);
  const b = keys(next);
  const added = [...b].filter((k) => !a.has(k));
  const removed = [...a].filter((k) => !b.has(k));
  return added.length || removed.length ? { domain: next.domain, at: next.analyzedAt, added, removed } : null;
}

export async function savePassport(p: Passport): Promise<ChangeEvent | null> {
  const store = await kv();
  const prev = await getPassport(p.domain);
  await store.set(`site/${p.domain}`, JSON.stringify(p));

  const live = parse<CatalogEntry[]>(await store.get("catalog"), []);
  const next = live.filter((e) => e.domain !== p.domain);
  next.push(toEntry(reprice(p)));
  await store.set("catalog", JSON.stringify(next));

  const change = prev ? diff(prev, p) : null;
  if (change) {
    const changes = parse<ChangeEvent[]>(await store.get("changes"), []);
    changes.unshift(change);
    await store.set("changes", JSON.stringify(changes.slice(0, 100)));
  }
  return change;
}

export function findByName(q: string, catalog: CatalogEntry[]): CatalogEntry[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return catalog
    .filter((e) => e.name.toLowerCase().includes(s) || e.domain.includes(s))
    .sort((a, b) => Number(b.name.toLowerCase().startsWith(s)) - Number(a.name.toLowerCase().startsWith(s)))
    .slice(0, 8);
}
