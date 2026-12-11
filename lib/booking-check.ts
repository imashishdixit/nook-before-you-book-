import { z } from "zod";

export const CHECK_VERSION = "booking-fit-1.1";
export const DIMENSIONS = [
  "scope",
  "materials",
  "preparation",
  "timing",
  "cost",
  "followup",
  "identity",
  "precautions",
] as const;
export type Dimension = (typeof DIMENSIONS)[number];
export const CHECK_LABELS: Record<Dimension, string> = {
  scope: "Your exact job",
  materials: "Materials & equipment",
  preparation: "Your part of the work",
  timing: "Timing & visits",
  cost: "What the price covers",
  followup: "If something is missed",
  identity: "Identity & arrival contact",
  precautions: "Household precautions",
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
  identity:
    "Who will attend, when will their details be shared, and can they call before arriving?",
  precautions:
    "Which products and precautions apply to my household? Please explain product-label guidance rather than treating a generic safety claim as proof.",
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
    city: z.string().trim().max(80).default(""),
    readiness: z.enum(["exploring", "soon", "later"]),
    decisionOwner: z.enum(["me", "shared", "someone_else", "unsure"]),
    offerKind: z.enum(["written", "recalled", "none"]),
    offerText: z.string().trim().max(7000).default(""),
    consent: z.boolean(),
  })
  .superRefine((input, context) => {
    if (input.offerKind !== "none" && !input.consent)
      context.addIssue({
        code: "custom",
        message:
          "Agree to send the supplied details for this AI check before continuing.",
        path: ["consent"],
      });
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
  detail: z.string().max(400).optional(),
});
export type CheckRow = z.infer<typeof checkRowSchema>;
const offerFieldSchema = checkRowSchema.pick({
  status: true,
  evidenceQuotes: true,
});
// Named fields avoid an unconstrained generated array missing or repeating a check.
export const offerAnalysisSchema = z.object({
  action: z.enum(["compare_offer", "request_task_detail", "stop_for_safety"]),
  scope: offerFieldSchema,
  materials: offerFieldSchema,
  preparation: offerFieldSchema,
  timing: offerFieldSchema,
  cost: offerFieldSchema,
  followup: offerFieldSchema,
  identity: offerFieldSchema,
  precautions: offerFieldSchema,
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
  city: z.string().max(80).default(""),
  readiness: z.enum(["exploring", "soon", "later"]),
  decisionOwner: z.enum(["me", "shared", "someone_else", "unsure"]),
  sourceKind: z.enum(["written", "recalled", "none"]),
  sourceText: z.string().max(7000),
  rows: z.array(checkRowSchema).max(8),
  focus: z.array(z.enum(DIMENSIONS)).max(3),
  title: z.string().max(200),
  nextStep: z.string().max(800),
  trace: z.array(checkTraceSchema).max(12),
});
export type CheckResult = z.infer<typeof checkResultSchema>;
export const savedCheckSchema = z.object({
  result: checkResultSchema,
  savedAt: z.iso.datetime(),
});
export type SavedCheck = z.infer<typeof savedCheckSchema>;

export function activeDimensions(
  input: Pick<BookingInput, "job" | "priorities">,
): Dimension[] {
  const context = `${input.job}\n${input.priorities}`;
  return DIMENSIONS.filter((dimension) => {
    if (dimension === "identity")
      return /technician.*(?:name|known|identity)|\b(pre-call|precall|call ahead|calls? (?:me )?(?:before|ahead)|who (?:is|will be) coming|known technician|professional details)\b/i.test(
        context,
      );
    if (dimension === "precautions")
      return /\b(toddler|child|children|baby|babies|kid|kids|pet|pets|allerg\w*|chemicals?|detergents?)\b/i.test(
        context,
      );
    return true;
  });
}

export const progressSchema = z.object({
  stage: z.enum(["reviewing", "comparing", "retrying", "verifying"]),
  message: z.string().max(350),
});
export type CheckProgress = z.infer<typeof progressSchema>;
export const checkEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("progress"), progress: progressSchema }),
  z.object({ type: z.literal("result"), result: checkResultSchema }),
  z.object({ type: z.literal("error"), error: z.string().max(2000) }),
]);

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

export function constrainOfferRows(rows: CheckRow[], input: BookingInput) {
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
  const wantsSupplies =
    /(?:materials?|hardware|supplies|equipment|frame).{0,30}includ|(?:provider|technician).{0,25}(?:bring|suppl)|(?:don't|cannot|can't|no).{0,20}(?:buy|supply).{0,25}(?:materials?|hardware|products|tools)/i.test(
      input.priorities,
    );
  if (wantsSupplies) {
    const customerSupply = input.offerText
      .match(/[^.!?\n;]+[.!?]?/g)
      ?.find(
        (clause) =>
          /\b(materials?|hardware|supplies|equipment|frames?|parts|tools)\b/i.test(
            clause,
          ) &&
          /\bcustomer[- ](?:provided|supplied)|\b(?:arranged|supplied|provided|bought)\s+by\s+(?:the\s+)?customer\b|\bcustomer\s+(?:must\s+)?(?:provid(?:e|es)|suppl(?:y|ies)|bring|buy|arrang(?:e|es))\b/i.test(
            clause,
          ) &&
          !/\b(?:not|never|no need|need not|doesn't|don't)\b/i.test(clause),
      )
      ?.trim();
    const materials = constrained.find((row) => row.dimension === "materials");
    if (
      materials &&
      customerSupply &&
      customerSupply.length <= 700 &&
      materials.status !== "excluded"
    ) {
      materials.status = "excluded";
      materials.evidenceQuotes = [customerSupply];
      materials.detail =
        "You asked for supplies included, but the source assigns materials to the customer. Clarify this mismatch before committing.";
      adjustments.push(
        "materials: explicit customer-supply wording conflicts with requested included supplies",
      );
    }
  }
  const scope = constrained.find((row) => row.dimension === "scope");
  const taskWords =
    input.job
      .toLowerCase()
      .match(/[a-z]{4,}/g)
      ?.filter(
        (word) =>
          ![
            "clean",
            "cleaning",
            "service",
            "services",
            "need",
            "want",
            "only",
            "with",
            "from",
            "this",
            "that",
            "have",
            "home",
            "house",
            "package",
            "booking",
            "please",
          ].includes(word),
      ) || [];
  const extraClause = input.offerText
    .match(/[^.!?\n;]+[.!?]?/g)
    ?.find(
      (clause) =>
        /\bcharged extra\b/i.test(clause) &&
        !/\b(?:not|never|no)\b/i.test(clause) &&
        taskWords.some((word) => new RegExp(`\\b${word}\\b`, "i").test(clause)),
    )
    ?.trim();
  if (scope && extraClause && extraClause.length <= 700) {
    scope.status = "excluded";
    scope.evidenceQuotes = [extraClause];
    scope.detail =
      "The source describes part of your requested job as charged extra, not included in the base price. This does not mean the service is unavailable; the extra amount still needs confirming.";
    adjustments.push("scope: requested work explicitly charged extra");
  }
  if (
    scope?.status === "stated" &&
    /\b(?:at home|in.home|on.site)\b/i.test(input.job) &&
    /\b(?:pickup|pick.up|collection|delivery)\b/i.test(input.offerText)
  ) {
    scope.status = "unclear";
    scope.detail =
      "Your job mentions service at home, while the offer mentions pickup or delivery. Confirm where the work happens; these are not automatically the same service.";
    adjustments.push(
      "scope: at-home request versus pickup/delivery needs clarification",
    );
  }
  const timing = constrained.find((row) => row.dimension === "timing");
  if (
    timing?.status === "stated" &&
    /\b(?:evenings?|weekends?|after\s+\d|before\s+\d|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.test(
      input.priorities,
    ) &&
    !timing.evidenceQuotes.some((quote) =>
      /\b(?:weekdays?|weekends?|morning|afternoon|evening|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{1,2}\s*(?:am|pm))\b/i.test(
        quote,
      ),
    )
  ) {
    timing.status = "unclear";
    timing.detail =
      "A duration or delivery estimate does not confirm the evening/weekend appointment you requested. Ask for a matching slot, including any follow-up.";
    adjustments.push(
      "timing: duration does not establish requested appointment timing",
    );
  }
  const followup = constrained.find((row) => row.dimension === "followup");
  if (
    followup?.status === "stated" &&
    !followup.evidenceQuotes.some((quote) =>
      /\b(?:warranty|guarantee|revisit|redo|follow.?up|correct|rectif\w*|incomplete|refund|complaint|fix\w*|issues?|problems?|return|again)\b/i.test(
        quote,
      ),
    )
  ) {
    followup.status = "unclear";
    followup.detail =
      "The cited words do not clearly establish what happens if the job is incomplete. Pre-arrival professional details are not a correction policy.";
    adjustments.push(
      "followup: cited words do not establish a correction process",
    );
  }
  const precautions = constrained.find(
    (row) => row.dimension === "precautions",
  );
  const identity = constrained.find((row) => row.dimension === "identity");
  if (
    identity?.status === "stated" &&
    /\b(?:pre-call|precall|call ahead|call.{0,15}before)\b/i.test(
      input.priorities,
    ) &&
    !identity.evidenceQuotes.some((quote) => /\b(?:call|phone)\b/i.test(quote))
  ) {
    identity.status = "unclear";
    identity.detail =
      "Sharing professional details is not the same as promising a call before arrival. Confirm the pre-call you requested.";
    adjustments.push(
      "identity: shared details do not establish a requested pre-arrival call",
    );
  }
  if (precautions?.status === "stated") {
    precautions.status = "unclear";
    precautions.detail =
      "A provider statement is not an independent safety assessment. Confirm actual products, label precautions and suitable arrangements for your household.";
    adjustments.push(
      "precautions: provider claims do not certify household safety",
    );
  }
  if (
    constrained.find((row) => row.dimension === "scope")?.status !== "stated"
  ) {
    const cost = constrained.find((row) => row.dimension === "cost");
    if (cost?.status === "stated") {
      cost.status = "unclear";
      adjustments.push("cost: stated to unclear (job scope not established)");
    }
  }
  const quotedCost = constrained.find((row) => row.dimension === "cost");
  if (
    quotedCost?.status === "excluded" &&
    quotedCost.evidenceQuotes.some((quote) =>
      /\b(?:may|might|depending|subject to|after assessment|starting)\b/i.test(
        quote,
      ),
    )
  ) {
    quotedCost.status = "unclear";
    quotedCost.detail =
      "The source describes a possible or conditional charge, not a confirmed total. Ask what would trigger it and when you would approve it.";
    adjustments.push(
      "cost: a possible extra charge is uncertainty, not a confirmed mismatch",
    );
  }
  if (
    quotedCost?.status === "stated" &&
    (quotedCost.evidenceQuotes.some((quote) =>
      /\b(?:extra|additional|starting|may|depending|after.{0,20}(?:assessment|inspection|measur))\b/i.test(
        quote,
      ),
    ) ||
      constrained.find((row) => row.dimension === "materials")?.status ===
        "excluded")
  ) {
    quotedCost.status = "unclear";
    quotedCost.detail =
      "The quoted amount or extra-charge statement does not settle the full cost of your job, including anything you must supply separately. Ask for the total or clearly qualified range before committing.";
    adjustments.push(
      "cost: conditional charges or separate materials leave full cost unclear",
    );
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
    title = "Your job brief and next questions.";
    nextStep =
      "These questions use the job and conditions you entered. No offer has been analysed, and no provider or package has been found. Add actual provider wording when you have it; we will not contact anyone for you.";
  }
  if (route === "check" && rows.every((row) => row.status === "stated")) {
    title = `The ${rows.length} source checks have supporting text.`;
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
    city: input.city,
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
  const questions: { dimension: string; question: string }[] = [];
  const context = `${result.job}\n${result.priorities}`;
  if (
    /\b(toddler|child|children|baby|babies|kid|kids|pet|pets|allerg\w*|chemicals?|detergents?)\b/i.test(
      context,
    )
  )
    questions.push({
      dimension: "precautions",
      question:
        "Which products will be used, what precautions and time away are required, and how should they be handled around children, pets or sensitivities? Please explain the product-label guidance; 'standard' detergents alone do not establish safety.",
    });
  if (
    /technician.*(?:name|known|identity)|\b(pre-call|precall|call ahead|calls? (?:me )?(?:before|ahead)|who (?:is|will be) coming|known technician|professional details)\b/i.test(
      context,
    )
  )
    questions.push({
      dimension: "identity",
      question:
        "Who will attend, when will their name and identification details be shared through your usual channel, and can they call before arriving?",
    });
  const timing = result.priorities
    .split(/[,;\n]/)
    .find((part) =>
      /\b(evenings?|weekends?|monday|tuesday|wednesday|thursday|friday|saturday|sunday|after\s+\d|before\s+\d|nap|calls?)\b/i.test(
        part,
      ),
    );
  if (timing)
    questions.push({
      dimension: "timing",
      question: `Can you meet this timing requirement: "${timing.trim()}"? Please confirm both the first visit and any follow-up visits, rather than only general opening hours.`,
    });
  if (
    /\b(prices?|costs?|bills?|charges?|budget|upfront|fixed)\b/i.test(
      result.priorities,
    )
  )
    questions.push({
      dimension: "cost",
      question:
        "What total or clearly qualified range can you confirm before I commit, what could change after assessment, and which extra costs need my approval? Please do not treat a starting or inspection price as the final cost.",
    });
  if (
    /\b(materials?|hardware|supplies|equipment|tools|frames?|parts)\b/i.test(
      result.priorities,
    )
  )
    questions.push({
      dimension: "materials",
      question: `For my requirement "${result.priorities
        .split(/[,;\n]/)
        .find((part) =>
          /\b(materials?|hardware|supplies|equipment|tools|frames?|parts)\b/i.test(
            part,
          ),
        )
        ?.trim()}", what exactly will you bring and what remains for me to buy or arrange?`,
    });
  if (result.city)
    questions.push({
      dimension: "location",
      question: `Can you confirm that you serve ${result.city} and that these terms apply there? This check has not verified local availability.`,
    });
  if (
    /\b(revisits?|follow.?up|fixes|after (?:the )?visit)\b/i.test(
      result.priorities,
    )
  )
    questions.push({
      dimension: "followup",
      question:
        "If something needs correcting, what is the process, charge and available timing? Can the revisit fit the same timing requirements as the original job?",
    });
  const missing = result.rows
    .filter((row) => row.status !== "stated")
    .map((row) => row.dimension);
  const ordered = [
    ...result.focus.filter((key) => missing.includes(key)),
    ...missing.filter((key) => !result.focus.includes(key)),
  ];
  for (const dimension of ordered)
    if (!questions.some((item) => item.dimension === dimension))
      questions.push({ dimension, question: CHECK_QUESTIONS[dimension] });
  return questions.slice(0, 8);
}

export function prepareQuestionsResult(input: BookingInput) {
  const rows: CheckRow[] = activeDimensions(input).map((dimension) => ({
    dimension,
    status: "not_stated",
    evidenceQuotes: [],
  }));
  return buildCheckResult(
    input,
    "questions",
    rows,
    ["scope", "materials", "timing"],
    [
      {
        tool: "prepare_questions",
        selectedBy: "policy",
        detail:
          "No provider text exists to analyse. Prepared questions from customer-supplied needs locally, with no model call or invented provider facts.",
      },
    ],
    null,
  );
}

export function providerBrief(result: CheckResult) {
  if (result.route === "safety") return result.nextStep;
  const questions = questionsForCheck(result);
  return [
    `My job: ${result.job}`,
    result.priorities ? `What matters to me: ${result.priorities}` : "",
    result.city ? `City: ${result.city}` : "",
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
    `City: ${result.city || "Not supplied; local availability not verified"}`,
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
