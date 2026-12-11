// Builds a blind golden-set sheet: 20 diverse items, no AI labels shown.
import { readFile, writeFile } from "node:fs/promises";

const app = JSON.parse(await readFile("research_inputs/appstore_batch_01.json", "utf8"));
const reddit = JSON.parse(await readFile("research_inputs/reddit_pilot_sources.json", "utf8"));
const rating = (note: string) => Number(note.match(/Rating (\d)/)?.[1] || 0);

// Spread across ratings so the set is not only complaints.
const byRating = [5, 4, 3, 2, 1].map((stars) => app.sources.filter((s: any) => rating(s.collectionNote) === stars));
const picks: any[] = [];
const quota: Record<number, number> = { 5: 4, 4: 2, 3: 2, 2: 2, 1: 6 };
for (const [index, stars] of [5, 4, 3, 2, 1].entries())
  picks.push(...byRating[index].sort((a: any, b: any) => b.text.length - a.text.length).slice(0, quota[stars]));
picks.push(...reddit.filter((s: any) => ["RDT002_A06", "RDT002_A09", "RDT002_A12", "RDT002_A05"].includes(s.id)));

const rows = picks.slice(0, 20).map((s: any, index: number) => ({ goldenId: `G${String(index + 1).padStart(2, "0")}`, sourceId: s.id, sourceType: s.sourceType, text: s.text }));
const header = "Golden ID,Source ID,Source type,Text,YOUR journey stage,YOUR return status,Why (one line)";
const csv = [header, ...rows.map((r) => [r.goldenId, r.sourceId, r.sourceType, `"${r.text.replace(/"/g, '""')}"`, "", "", ""].join(","))].join("\n");
await writeFile("research_inputs/golden_set_blank.csv", csv);
await writeFile("research_inputs/golden_set_items.json", JSON.stringify({ createdOn: "2026-12-11", note: "Blind set: label these before viewing any AI output for them.", items: rows }, null, 2));
console.log(`Golden items: ${rows.length}. By source:`, rows.reduce((m: any, r) => ({ ...m, [r.sourceType]: (m[r.sourceType] || 0) + 1 }), {}));
console.log(`App Store ratings:`, picks.filter((p) => p.sourceType === "App Store").map((p) => rating(p.collectionNote)).join(" "));
