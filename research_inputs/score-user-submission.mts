import { readFile, writeFile } from "node:fs/promises";
const root = new URL("./", import.meta.url);
const submission = JSON.parse(await readFile(new URL("golden_set_user_submission.json", root), "utf8"));
const items = JSON.parse(await readFile(new URL("golden_set_items.json", root), "utf8")).items;
const appRuns = JSON.parse(await readFile(new URL("appstore_gemini_runs.json", root), "utf8"));
const reddit = JSON.parse(await readFile(new URL("reddit_pilot_gemini_run.json", root), "utf8"));
const predictions = new Map([...appRuns.flatMap((run: any) => run.analysis.annotations), ...reddit.analysis.annotations].map((annotation: any) => [annotation.sourceId, annotation]));
if (submission.labels.length !== 20 || new Set(submission.labels.map((label: any) => label.goldenId)).size !== 20) throw new Error("Expected twenty distinct supplied labels.");
const rows = submission.labels.map((label: any) => {
  if (!items.some((item: any) => item.goldenId === label.goldenId && item.sourceId === label.sourceId)) throw new Error("Source/label ID mismatch");
  const model: any = predictions.get(label.sourceId);
  if (!model) throw new Error(`Missing model output for ${label.sourceId}`);
  return { ...label, modelStage: model.stage, modelReturnStatus: model.returnStatus, stageMatch: label.stage === model.stage, returnMatch: label.returnStatus === model.returnStatus };
});
const result = {
  evaluatedOn: new Date().toISOString(),
  reference: "Actual user submission received 11 December 2026",
  evaluationType: "AI-assisted, non-blind reference agreement; not independent accuracy",
  n: rows.length,
  stageMatches: rows.filter((row: any) => row.stageMatch).length,
  returnMatches: rows.filter((row: any) => row.returnMatch).length,
  referenceReturnDistribution: { Unknown: rows.filter((row: any) => row.returnStatus === "Unknown").length },
  alwaysUnknownBaselineMatches: rows.filter((row: any) => row.returnStatus === "Unknown").length,
  notes: [submission.provenance, submission.sourcePermissionCaveat, "Reference rationales are supplied opinions, not independent verification of reviewer allegations."],
  rows,
};
await writeFile(new URL("golden_set_user_agreement.json", root), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ n: result.n, stage: result.stageMatches, returnStatus: result.returnMatches, alwaysUnknownBaseline: result.alwaysUnknownBaselineMatches, type: result.evaluationType }, null, 2));
