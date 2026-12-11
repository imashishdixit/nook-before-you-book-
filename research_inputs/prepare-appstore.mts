// Turns one public App Store feed response into de-identified research sources.
// Excludes: usernames/profile links, vote counts, very short reviews with no decision content,
// reviews about out-of-scope products (intercity cabs, purifiers), and worker-welfare policy posts.
import { readFile, writeFile } from "node:fs/promises";
import { sourceSchema, type Source } from "../lib/research.ts";

const feed = JSON.parse(await readFile(process.argv[2], "utf8"));
const entries = feed.feed.entry as any[];
const pseudoReviewNames = /\b(usha|savita|vandana|ragini|ria)\b/gi;
const OUT_OF_SCOPE = /intercity|udaipur|airport|uber|water reading|tds/i;
const WORKER_POLICY = /sick leave|two days.? salary|exploiting its service professionals/i;

const sources: Source[] = [];
const excluded: { id: string; reason: string }[] = [];
for (const entry of entries) {
  const id = `APS_${entry.id.label}`;
  const text = `${entry.title.label}. ${entry.content.label}`.replace(pseudoReviewNames, "[name removed]").replace(/\s+/g, " ").trim();
  if (entry.content.label.trim().split(/\s+/).length < 6) { excluded.push({ id, reason: "Too short to show a decision or experience" }); continue; }
  if (OUT_OF_SCOPE.test(text)) { excluded.push({ id, reason: "Out-of-scope product (not a home service)" }); continue; }
  if (WORKER_POLICY.test(text)) { excluded.push({ id, reason: "Worker-management policy; outside allowed solution levers" }); continue; }
  sources.push(sourceSchema.parse({
    id,
    text: text.slice(0, 5000),
    sourceType: "App Store",
    url: "https://apps.apple.com/in/app/urban-company-home-services/id1032480595",
    category: "Unknown",
    city: /rohini delhi/i.test(text) ? "Delhi" : /agra/i.test(text) ? "Agra" : "Unknown",
    collectedAt: "2026-12-11",
    collectionNote: `Apple public RSS review feed (India storefront, most recent), single request on 2026-12-11. Rating ${entry["im:rating"].label}/5, app v${entry["im:version"].label}, posted ${entry.updated.label.slice(0, 10)}. Username removed. Non-commercial research use; Apple terms restrict reuse.`,
  }));
}
await writeFile(process.argv[3], JSON.stringify({ collectedOn: "2026-12-11", feedUrl: "https://itunes.apple.com/in/rss/customerreviews/id=1032480595/sortBy=mostRecent/json", entriesInFeed: entries.length, included: sources.length, excluded, sources }, null, 2));
console.log(`Feed entries: ${entries.length}. Included: ${sources.length}. Excluded: ${excluded.length}.`);
const reasons = excluded.reduce((map, item) => ({ ...map, [item.reason]: (map[item.reason] || 0) + 1 }), {} as Record<string, number>);
console.log(reasons);
