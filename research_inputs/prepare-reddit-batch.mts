import { readFile, writeFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import Papa from "papaparse";
import {
  sourceSchema,
  evidenceMarkdown,
  type Source,
} from "../lib/research.ts";
import { analyseSources } from "../lib/gemini.ts";

const directory = new URL("./", import.meta.url);
const batch = JSON.parse(
  await readFile(new URL("reddit_batch_01.json", directory), "utf8"),
);
const included = batch.records.filter(
  (record: { includeInEngine: boolean }) => record.includeInEngine,
);
const sources: Source[] = included.map(
  (record: {
    id: string;
    threadId: string;
    category: string;
    locator: string;
    excerpts: string[];
  }) =>
    sourceSchema.parse({
      id: record.id,
      text: record.excerpts.join("\n\n"),
      sourceType: "Reddit",
      url: batch.threads[record.threadId],
      category:
        record.category.includes("inferred") || record.id === "RDT002_A07"
          ? "Unknown"
          : record.category,
      city: "Unknown",
      collectedAt: batch.receivedOn,
      collectionNote: `User-pasted transcript; direct access unavailable. ${record.locator}. Excerpts grouped per account, not necessarily a continuous quote. One selected thread; no verified dates or 90-day outcome. Reuse rights not independently verified.`,
    }),
);

if (
  sources.length !== batch.counts.engineIncludedRecords ||
  batch.records.length !== batch.counts.selectedAccountRecords
)
  throw new Error("Manifest counts do not match selected records.");
if (
  sources.some((source) =>
    /u\/[A-Za-z0-9_-]+|avatar|Go to comments|Upvote/.test(source.text),
  )
)
  throw new Error("Interface text or handles remain in an excerpt.");
await writeFile(
  new URL("reddit_pilot_sources.csv", directory),
  Papa.unparse(sources, { escapeFormulae: true }),
  "utf8",
);
await writeFile(
  new URL("reddit_pilot_sources.json", directory),
  JSON.stringify(sources, null, 2) + "\n",
  "utf8",
);
console.log(
  `Prepared ${sources.length} de-identified records from ${new Set(sources.map((source) => source.url)).size} thread; ${batch.records.length - sources.length} context-only records retained separately. No human golden labels created.`,
);

if (process.argv.includes("--analyse")) {
  const runPath = new URL("reddit_pilot_gemini_run.json", directory);
  const alreadyExists = await access(runPath).then(
    () => true,
    () => false,
  );
  if (alreadyExists)
    throw new Error(
      "An analysis is already saved for this pilot. Refusing to overwrite it or spend on a duplicate run.",
    );
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key)
    throw new Error(
      "GEMINI_API_KEY is not configured. The source imports were still prepared.",
    );
  const run = await analyseSources(
    sources,
    key,
    process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite",
  );
  await writeFile(runPath, JSON.stringify(run, null, 2) + "\n", {
    encoding: "utf8",
    flag: "wx",
  });
  const introduction =
    "PILOT ONLY: User-pasted excerpts from one selected Reddit discussion. Not a representative corpus. Model output below is unreviewed until separately assessed. No human golden labels or validated 90-day outcomes. Do not treat this as an interview study.\n\n";
  await writeFile(
    new URL("reddit_pilot_ai_evidence.md", directory),
    introduction + evidenceMarkdown(run, {}, []),
    "utf8",
  );
  console.log(
    JSON.stringify(
      {
        saved: fileURLToPath(runPath),
        model: run.model,
        annotations: run.analysis.annotations.length,
        opportunities: run.analysis.opportunities.length,
        humanLabels: 0,
        runId: run.id,
      },
      null,
      2,
    ),
  );
}
