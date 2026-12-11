// Prints a summary of App Store engine runs WITHOUT any golden-set item labels,
// so the coordinator's hand labels stay blind.
import { readFile, writeFile } from "node:fs/promises";

const runs = JSON.parse(await readFile("research_inputs/appstore_gemini_runs.json", "utf8"));
const golden = new Set(JSON.parse(await readFile("research_inputs/golden_set_items.json", "utf8")).items.map((i: any) => i.sourceId));
const annotations = runs.flatMap((run: any) => run.analysis.annotations);
const aiGolden = annotations.filter((a: any) => golden.has(a.sourceId)).map((a: any) => ({ sourceId: a.sourceId, stage: a.stage, returnStatus: a.returnStatus }));
await writeFile("research_inputs/golden_set_ai_labels.SEALED.json", JSON.stringify({ note: "Do not open until hand labels are complete.", labels: aiGolden }, null, 2));

const count = (key: string) => annotations.reduce((map: any, a: any) => ({ ...map, [a[key]]: (map[a[key]] || 0) + 1 }), {});
console.log("Annotations:", annotations.length, "| golden items sealed:", aiGolden.length);
console.log("Stage counts:", count("stage"));
console.log("Return status counts:", count("returnStatus"));
for (const run of runs) {
  console.log(`\nRun ${run.id} (${run.sources.length} items) summary:\n${run.analysis.summary}`);
  for (const op of run.analysis.opportunities) console.log(`- ${op.title} [${op.customerControl}] sources ${op.sourceIds.length}, counter ${op.counterEvidenceIds.length}`);
}
