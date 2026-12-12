/**
 * Turns locally analyzed passports (.data/vindex, filled by running the
 * analyzer through the dev server) into the launch catalog shipped with the
 * build: src/data/vindex-seed.json.
 *
 *   node scripts/vindex-export.mjs
 *
 * Applies the editorial industry/country from scripts/vindex-sites.txt and
 * leaves out limited analyses (JS-only pages, fewer than four detected modules).
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const editorial = new Map();
for (const line of readFileSync("scripts/vindex-sites.txt", "utf8").split("\n")) {
  const [domain, industry, country] = line.replace(/#.*/, "").trim().split(/\s+/);
  if (domain) editorial.set(domain, { industry, country });
}

const dir = ".data/vindex";
const out = [];
const skipped = [];
for (const f of readdirSync(dir).filter((f) => f.startsWith("site"))) {
  const p = JSON.parse(readFileSync(`${dir}/${f}`, "utf8"));
  const ed = editorial.get(p.domain);
  if (!ed) continue; // only the curated list goes into the seed
  if (p.limited || p.features.length < 4) {
    skipped.push(p.domain);
    continue;
  }
  if (ed.industry) p.industry = { id: ed.industry, basis: "редакционная классификация VORQEN INDEX" };
  if (ed.country) p.country = { code: ed.country, basis: "редакционная классификация VORQEN INDEX" };
  out.push(p);
}
out.sort((a, b) => a.domain.localeCompare(b.domain));
writeFileSync("src/data/vindex-seed.json", JSON.stringify(out));
const missing = [...editorial.keys()].filter((d) => !out.some((p) => p.domain === d) && !skipped.includes(d));
console.log(`seed: ${out.length} passports`);
console.log(`left out as limited: ${skipped.length}${skipped.length ? ` (${skipped.join(", ")})` : ""}`);
console.log(`not analyzed (blocked/unreachable): ${missing.length}${missing.length ? ` (${missing.join(", ")})` : ""}`);
