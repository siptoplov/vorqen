/**
 * Runs the curated list (scripts/vindex-sites.txt) through the analyzer of a
 * running dev server, which stores passports in .data/vindex. Then run
 * scripts/vindex-export.mjs to build the launch catalog.
 *
 *   npm run dev   # in another terminal
 *   node scripts/vindex-crawl.mjs [http://localhost:3000] [--missing]
 */
import { readFileSync } from "node:fs";

import { existsSync } from "node:fs";

const base = process.argv.find((a) => a.startsWith("http")) ?? "http://localhost:3000";
const onlyMissing = process.argv.includes("--missing"); // skip domains already analyzed
const domains = readFileSync("scripts/vindex-sites.txt", "utf8")
  .split("\n")
  .map((l) => l.replace(/#.*/, "").trim().split(/\s+/)[0])
  .filter(Boolean)
  .filter((d) => !onlyMissing || !existsSync(`.data/vindex/${encodeURIComponent(`site/${d}`)}.json`));

let i = 0;
let ok = 0;
const failed = [];
async function worker() {
  while (i < domains.length) {
    const d = domains[i++];
    try {
      const r = await fetch(`${base}/api/vindex/analyze`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: d, force: true }),
      });
      const b = await r.json();
      if (b.ok) ok++;
      else failed.push(`${d}: ${b.error}`);
    } catch (e) {
      failed.push(`${d}: ${e.message}`);
    }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
console.log(`analyzed ${ok}/${domains.length}`);
for (const f of failed) console.log("  ✗", f);
