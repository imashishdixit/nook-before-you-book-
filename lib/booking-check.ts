import { z } from "zod";

export const CHECK_VERSION = "booking-fit-1.0";
export const DIMENSIONS = [
  "scope",
  "materials",
  "preparation",
  "timing",
  "cost",
  "followup",
] as const;
export type Dimension = (typeof DIMENSIONS)[number];
export const CHECK_LABELS: Record<Dimension, string> = {
  scope: "Your exact job",
  materials: "Materials & equipment",
  preparation: "Your part of the work",
  timing: "Timing & visits",
  cost: "What the price covers",
  followup: "If something is missed",
};
export const CHECK_QUESTIONS: Record<Dimension, string> = {
  scope:
    "Does your service cover my exact job, including each area or item? What is excluded?",
  materials:
    "What will you bring, and what would I need to supply or buy separately?",
  preparation:
    "What would I need to prepare beforehand or put back afterwards?",
  timing:
    "Can you fit my timing, and how many visits or periods without using the space would be involved?",
  cost: "What is known about the total cost now, what is extra or depends on assessment, and when would I approve any extra work?",
  followup:
    "If the agreed job is incomplete, what is the follow-up process, timing and any charge?",
};
export const STATUS_LABELS = {
  stated: "Stated in your source",
  excluded: "Exclusion or mismatch",
  unclear: "Needs clarification",
  not_stated: "Not stated",
} as const;
export const STATUS_NOTES = {
  stated:
    "The text addresses this point. This is a source statement, not an independently verified promise.",
  excluded:
    "The text appears to exclude something needed or conflict with your conditions. Check the quoted wording before deciding.",
  unclear:
    "Some information is present, but it does not settle this point for your whole job. Ask before assuming.",
  not_stated:
    "No clear statement was identified. Missing from the text does not mean excluded or unavailable.",
} as const;

export const bookingInputSchema = z
  .object({
    job: z
      .string()
      .trim()
      .min(15, "Describe the actual job in a little more detail.")
      .max(1400),
    priorities: z.string().trim().max(600).default(""),
    readiness: z.enum(["exploring", "soon", "later"]),
    decisionOwner: z.enum(["me", "shared", "someone_else", "unsure"]),
    offerKind: z.enum(["written", "recalled", "none"]),
    offerText: z.string().trim().max(7000).default(""),
    consent: z.literal(true),
  })
  .superRefine((input, context) => {
    if (input.offerKind !== "none" && input.offerText.length < 8)
      context.addIssue({
        code: "custom",
        message: "Add the actual service details, or choose No details yet.",
        path: ["offerText"],
      });
    if (input.offerKind === "none" && input.offerText)
      context.addIssue({
        code: "custom",
        message: "Clear provider text when choosing No details yet.",
        path: ["offerText"],
      });
  });
export type BookingInput = z.infer<typeof bookingInputSchema>;

export const checkRowSchema = z.object({
  dimension: z.enum(DIMENSIONS),
  status: z.enum(["stated", "excluded", "unclear", "not_stated"]),
  evidenceQuotes: z.array(z.string().trim().min(3).max(700)).max(3),
});
export type CheckRow = z.infer<typeof checkRowSchema>;
export const offerAnalysisSchema = z.object({
  rows: z.array(checkRowSchema).length(6),
});
export const checkTraceSchema = z.object({
  tool: z.enum([
    "safety_check",
    "compare_offer",
    "prepare_questions",
    "request_task_detail",
    "evidence_check",
    "decision_boundary",
  ]),
  selectedBy: z.enum(["policy", "model"]),
  detail: z.string().max(500),
});
export type CheckTrace = z.infer<typeof checkTraceSchema>;
export const checkResultSchema = z.object({
  id: z.string().max(80),
  createdAt: z.iso.datetime(),
  version: z.string().max(80),
  model: z.string().max(150).nullable(),
  route: z.enum(["check", "questions", "clarify", "safety"]),
  job: z.string().max(1400),
  priorities: z.string().max(600),
  readiness: z.enum(["exploring", "soon", "later"]),
  decisionOwner: z.enum(["me", "shared", "someone_else", "unsure"]),
  sourceKind: z.enum(["written", "recalled", "none"]),
  sourceText: z.string().max(7000),
  rows: z.array(checkRowSchema).max(6),
  focus: z.array(z.enum(DIMENSIONS)).max(3),
  title: z.string().max(200),
  nextStep: z.string().max(800),
  trace: z.array(checkTraceSchema).max(8),
});
export type CheckResult = z.infer<typeof checkResultSchema>;
export const savedCheckSchema = z.object({
  result: checkResultSchema,
  savedAt: z.iso.datetime(),
});
export type SavedCheck = z.infer<typeof savedCheckSchema>;

export function hasBookingSafetyConcern(
  input: Pick<BookingInput, "job" | "priorities">,
) {
  const text = `${input.job} ${input.priorities}`;
  return /\b(gas leak|smell of gas|smell gas|gas smell|electrical shock|electric shock|sparking|active fire|on fire|ceiling collapse|flooding|breathless|chest pain)\b|water.{0,20}(socket|wiring)|(?:socket|wiring).{0,20}water|गैस.{0,12}(गंध|रिसाव)|चिंगारी|करंट/i.test(
    text,
  );
}

export function containsContactDetails(text: string) {
  return /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|(?<!\d)(?:\+91[ -]?)?[6-9]\d{9}(?!\d)/i.test(
    text,
  );
}

export function validateOfferAnalysis(rows: CheckRow[], offerText: string) {
  if (
    rows.length !== DIMENSIONS.length ||
    new Set(rows.map((row) => row.dimension)).size !== DIMENSIONS.length
  )
    throw new Error(
      "The check did not cover each area exactly once. No result was accepted.",
    );
  const normalise = (text: string) => text.replace(/\s+/g, " ").trim();
  for (const row of rows) {
    if (
      (row.status === "stated" || row.status === "excluded") &&
      !row.evidenceQuotes.length
    )
      throw new Error(
        "A source-based statement was missing its evidence. No result was accepted.",
      );
    if (row.status === "not_stated" && row.evidenceQuotes.length)
      throw new Error(
        "The source check contradicted its evidence. No result was accepted.",
      );
    if (row.status === "unclear" && !row.evidenceQuotes.length)
      throw new Error(
        "An unclear source statement must cite the wording; otherwise it is Not stated.",
      );
    for (const quote of row.evidenceQuotes) {
      if (
        normalise(quote).length < 3 ||
        !normalise(offerText).includes(normalise(quote))
      )
        throw new Error(
          "The AI quoted wording that was not in your provider text. No result was accepted.",
        );
    }
  }
}

export function constrainOfferRows(rows: CheckRow[]) {
  const adjustments: string[] = [];
  // This is a conservative cue check, not semantic proof that an exclusion applies.
  const boundary =
    /\b(exclud(?:e[ds]?|ing)|exclusions?|except|only|extra|separately|additional|must|cannot|can't|unavailable|(?:bring|provide|supply)\s+your\s+own|not\s+(?:included|covered|provided|available|supplied|part)|no\s+(?:materials|parts|equipment|weekend|warranty|follow-up))\b/i;
  const constrained = rows.map((row) => {
    if (
      row.status === "excluded" &&
      !row.evidenceQuotes.some((quote) => boundary.test(quote))
    ) {
      adjustments.push(
        `${row.dimension}: excluded to unclear (no explicit boundary cue)`,
      );
      return { ...row, status: "unclear" as const };
    }
    return { ...row };
  });
  if (
    constrained.find((row) => row.dimension === "scope")?.status !== "stated"
  ) {
    const cost = constrained.find((row) => row.dimension === "cost");
    if (cost?.status === "stated") {
      cost.status = "unclear";
      adjustments.push("cost: stated to unclear (job scope not established)");
    }
  }
  return { rows: constrained, adjustments };
}

export function buildCheckResult(
  input: BookingInput,
  route: CheckResult["route"],
  rows: CheckRow[],
  focus: Dimension[],
  trace: CheckTrace[],
  model: string | null,
): CheckResult {
  let title = "Check these details before committing.";
  let nextStep =
    "Read the source wording and clarify what matters to you. This tool does not approve a booking, verify the provider or guarantee the final price.";
  if (route === "questions") {
    title = "Get the missing details first.";
    nextStep =
      "There is no provider offer to check yet. Use the questions below with a provider of your choice, then bring back the details. We will not contact anyone for you.";
  }
  if (route === "check" && rows.every((row) => row.status === "stated")) {
    title = "The text addresses these six checks.";
    nextStep =
      "Review whether the stated responsibilities and conditions suit you. The information is supplied by you, not independently verified; this is not a promise of suitability, availability, safety or a final price.";
  }
  if (route === "check" && rows.some((row) => row.status === "excluded")) {
    title = "There may be a mismatch to resolve.";
    nextStep =
      "Check the quoted exclusions or conflicting conditions. You can clarify, choose another option, or decide not to proceed. Nothing is booked.";
  }
  if (input.readiness === "later") {
    title = "Keep the check. No need to commit now.";
    nextStep =
      "You said this is for later. Use the information for planning; do not treat the task as urgent or the offer as reserved. Reconfirm details when you are ready.";
  }
  if (
    input.decisionOwner === "someone_else" ||
    input.decisionOwner === "shared" ||
    input.decisionOwner === "unsure"
  ) {
    title = "Agree who can decide before committing.";
    nextStep =
      "Your answers indicate shared, someone else's or uncertain decision responsibility. Use this check to discuss the job first. It does not determine legal responsibilities or give permission to commission work.";
  }
  if (route === "clarify") {
    title = "Name the job you want done.";
    nextStep =
      "Add the specific area or item and the outcome you want. This checker compares service information; it cannot diagnose a fault, confirm product compatibility or plan technical repairs.";
  }
  if (route === "safety") {
    title = "Put safety before a booking comparison.";
    nextStep =
      "Your description contains wording that may indicate immediate danger. This is not a safety assessment. If there is immediate danger, move to a safe place and contact local emergency services; in India, 112. Do not inspect, repair or wait for an AI response. Otherwise seek an appropriately qualified assessment.";
  }
  return {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    version: CHECK_VERSION,
    model,
    route,
    job: input.job,
    priorities: input.priorities,
    readiness: input.readiness,
    decisionOwner: input.decisionOwner,
    sourceKind: input.offerKind,
    sourceText: input.offerText,
    rows,
    focus,
    title,
    nextStep,
    trace,
  };
}

export function questionsForCheck(result: CheckResult) {
  if (result.route === "safety" || result.route === "clarify") return [];
  const missing = result.rows
    .filter((row) => row.status !== "stated")
    .map((row) => row.dimension);
  const ordered = [
    ...result.focus.filter((key) => missing.includes(key)),
    ...missing.filter((key) => !result.focus.includes(key)),
  ];
  return ordered
    .slice(0, 3)
    .map((dimension) => ({ dimension, question: CHECK_QUESTIONS[dimension] }));
}

export function providerBrief(result: CheckResult) {
  if (result.route === "safety") return result.nextStep;
  const questions = questionsForCheck(result);
  return [
    `My job: ${result.job}`,
    result.priorities ? `What matters to me: ${result.priorities}` : "",
    "",
    questions.length
      ? "Before I decide, please clarify:"
      : "Please confirm these terms apply to my exact job before I decide.",
    ...questions.map((item, index) => `${index + 1}. ${item.question}`),
    "",
    "This is a request for information, not approval to book, buy materials or carry out work.",
  ].join("\n");
}

export function checkReceipt(result: CheckResult) {
  const lines = [
    "NOOK / BEFORE YOU BOOK",
    result.createdAt,
    "",
    result.title,
    result.nextStep,
    "",
    `Job: ${result.job}`,
    `Conditions: ${result.priorities || "None supplied"}`,
    `Source: ${result.sourceKind === "recalled" ? "Your recollection, not a verified provider statement" : result.sourceKind === "written" ? "Text supplied by you, not independently verified" : "No provider details supplied"}`,
    "",
  ];
  for (const row of result.rows)
    lines.push(
      `${CHECK_LABELS[row.dimension]}: ${STATUS_LABELS[row.status]}`,
      STATUS_NOTES[row.status],
      ...row.evidenceQuotes.map((quote) => `Source wording: ${quote}`),
      "",
    );
  lines.push(
    providerBrief(result),
    "",
    "No service is booked, no provider is contacted, and no price or availability is guaranteed.",
  );
  return lines.join("\n");
}
