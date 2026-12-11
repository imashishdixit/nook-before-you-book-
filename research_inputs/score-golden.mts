// Compares coordinator hand labels against sealed AI labels. Run only after labelling.
import { readFile, writeFile } from "node:fs/promises";
import Papa from "papaparse";

const STAGES = ["Need recognition", "Provider choice", "Booking decision", "Post-service", "No current need", "Unknown"];
const RETURNS = ["Returned within 90d", "No repeat within 90d", "Not yet observable", "Unknown"];
const csv = Papa.parse<Record<string, string>>(await readFile(process.argv[2] || "research_inputs/golden_set_labelled.csv", "utf8"), { header: true, skipEmptyLines: true }).data;
const sealed = JSON.parse(await readFile("research_inputs/golden_set_ai_labels.SEALED.json", "utf8")).labels;
const redditReview = JSON.parse(await readFile("research_inputs/reddit_pilot_review.json", "utf8"));
const redditRun = JSON.parse(await readFile("research_inputs/reddit_pilot_gemini_run.json", "utf8"));
const ai = new Map<string, { stage: string; returnStatus: string }>(sealed.map((l: any) => [l.sourceId, l]));
for (const a of redditRun.analysis.annotations) ai.set(a.sourceId, { stage: a.stage, returnStatus: a.returnStatus });

const norm = (value: string, allowed: string[]) => allowed.find((option) => option.toLowerCase() === (value || "").trim().toLowerCase());
const rows = csv.map((row) => {
  const human = { stage: norm(row["YOUR journey stage"], STAGES), returnStatus: norm(row["YOUR return status"], RETURNS) };
  const machine = ai.get(row["Source ID"]);
  return { goldenId: row["Golden ID"], sourceId: row["Source ID"], human, machine, why: row["Why (one line)"],
    stageMatch: human.stage && machine ? human.stage === machine.stage : null,
    returnMatch: human.returnStatus && machine ? human.returnStatus === machine.returnStatus : null };
});
const invalid = rows.filter((row) => !row.human.stage || !row.human.returnStatus);
const scored = rows.filter((row) => row.stageMatch !== null && row.returnMatch !== null);
const stageAgree = scored.filter((row) => row.stageMatch).length;
const returnAgree = scored.filter((row) => row.returnMatch).length;
const result = {
  scoredOn: new Date().toISOString(), items: rows.length, scored: scored.length, invalidOrMissingLabels: invalid.map((r) => r.goldenId),
  stageAgreement: `${stageAgree}/${scored.length}`, returnStatusAgreement: `${returnAgree}/${scored.length}`,
  disagreements: scored.filter((r) => !r.stageMatch || !r.returnMatch),
  caveat: "Single labeller; journey stage is a judgement call. Agreement measures consistency with one person, not ground truth.",
  note: redditReview ? "Reddit items use the original pilot AI labels; assistant corrections are recorded separately." : "",
};
await writeFile("research_inputs/golden_set_score.json", JSON.stringify(result, null, 2));
console.log(`Scored ${scored.length}/${rows.length}. Stage ${result.stageAgreement}, return status ${result.returnStatusAgreement}.`);
if (invalid.length) console.log("Fix labels for:", invalid.map((r) => r.goldenId).join(", "), "— use the exact option names.");
