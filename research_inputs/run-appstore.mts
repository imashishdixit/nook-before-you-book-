// Runs the discovery engine over the App Store batch in chunks, saving each chunk as it completes.
import { readFile, writeFile } from "node:fs/promises";
import { analyseSources } from "../lib/gemini.ts";

const batch = JSON.parse(await readFile("research_inputs/appstore_batch_01.json", "utf8"));
const outPath = "research_inputs/appstore_gemini_runs.json";
const existing: any[] = await readFile(outPath, "utf8").then(JSON.parse, () => []);
const key = process.env.GEMINI_API_KEY?.trim();
if (!key) throw new Error("GEMINI_API_KEY missing");
const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
const chunks = [batch.sources.slice(0, 16), batch.sources.slice(16)];
const done = new Set(existing.flatMap((run) => run.sources.map((s: any) => s.id)));
for (const [index, chunk] of chunks.entries()) {
  if (chunk.every((s: any) => done.has(s.id))) { console.log(`Chunk ${index + 1}: already saved`); continue; }
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const run = await analyseSources(chunk, key, model);
      existing.push(run);
      await writeFile(outPath, JSON.stringify(existing, null, 2));
      console.log(`Chunk ${index + 1}: ${chunk.length} items, ${run.analysis.opportunities.length} opportunities, saved`);
      break;
    } catch (error) {
      console.log(`Chunk ${index + 1} attempt ${attempt} failed: ${error instanceof Error ? error.message : error}`);
      if (attempt === 5) { console.log("Giving up on this chunk for now."); break; }
      await new Promise((resolve) => setTimeout(resolve, 8000 * attempt));
    }
  }
}
