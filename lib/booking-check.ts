import { z } from "zod";

export const CHECK_VERSION = "booking-fit-2.1";
export const MAX_OFFERS = 3;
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
  cost: "Total price",
  followup: "If something goes wrong",
  identity: "Who's coming",
  precautions: "Household precautions",
};
export const STATUS_LABELS = {
  stated: "Covered",
  excluded: "Conflicts with your needs",
  unclear: "Unclear — ask",
  not_stated: "Not mentioned",
} as const;
export const STATUS_NOTES = {
  stated:
    "The wording addresses this. It is the provider's claim, not an independent guarantee.",
  excluded:
    "The wording excludes something you need or conflicts with your conditions.",
  unclear:
    "Something is mentioned, but it doesn't settle this for your job. Ask before booking.",
  not_stated:
    "The text says nothing about this. That doesn't mean it's excluded — ask.",
} as const;

const TIMING_WORDS =
  /\b(mornings?|afternoons?|evenings?|nights?|weekends?|weekdays?|today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|after\s+\d|before\s+\d|\d{1,2}\s*(?:am|pm)|nap|urgent|asap|slot)\b/i;
const MATERIAL_WORDS =
  /\b(materials?|hardware|supplies|equipment|tools|frames?|parts)\b/i;
const COST_WORDS =
  /\b(prices?|costs?|bills?|charges?|budget|upfront|fixed|cheap|afford|rs\.?|₹|inr)\b/i;
const IDENTITY_WORDS =
  /technician.*(?:name|known|identity)|\b(pre-call|precall|call ahead|calls? (?:me )?(?:before|ahead)|who (?:is|will be) coming|known technician|professional details)\b/i;
const PRECAUTION_WORDS =
  /\b(toddler|child|children|baby|babies|kid|kids|pet|pets|allerg\w*|chemicals?|detergents?)\b/i;
const PREPARATION_WORDS =
  /\b(prepare|preparation|empty|move|clear|carry|remove|reinstall)\b/i;
const FOLLOWUP_WORDS =
  /\b(revisits?|follow.?up|fixes|warranty|guarantee|after (?:the )?visit)\b/i;

const offerInputSchema = z.object({
  label: z.string().trim().min(1).max(40),
  kind: z.enum(["written", "recalled"]),
  text: z
    .string()
    .trim()
    .min(8, "Add the actual service details for each option.")
    .max(7000),
});
export type OfferInput = z.infer<typeof offerInputSchema>;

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
    offers: z.array(offerInputSchema).max(MAX_OFFERS).default([]),
    consent: z.boolean(),
  })
  .superRefine((input, context) => {
    if (input.offers.length && !input.consent)
      context.addIssue({
        code: "custom",
        message:
          "Agree to send the supplied details for this AI check before continuing.",
        path: ["consent"],
      });
    if (
      input.offers.reduce((total, offer) => total + offer.text.length, 0) >
      12000
    )
      context.addIssue({
        code: "custom",
        message: "Keep the combined offer text under 12,000 characters.",
        path: ["offers"],
      });
    if (
      new Set(input.offers.map((offer) => offer.label)).size !==
      input.offers.length
    )
      context.addIssue({
        code: "custom",
        message: "Give each option a different name.",
        path: ["offers"],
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
    "recommend",
  ]),
  selectedBy: z.enum(["policy", "model"]),
  detail: z.string().max(500),
});
export type CheckTrace = z.infer<typeof checkTraceSchema>;

const offerResultSchema = z.object({
  label: z.string().max(40),
  kind: z.enum(["written", "recalled"]),
  text: z.string().max(7000),
  status: z.enum(["checked", "failed"]),
  error: z.string().max(400).optional(),
  rows: z.array(checkRowSchema).max(8),
  verdict: z.enum(["fits", "ask", "mismatch", "failed"]),
  blockers: z.array(z.enum(DIMENSIONS)).max(8),
  unknowns: z.array(z.enum(DIMENSIONS)).max(8),
});
export type OfferResult = z.infer<typeof offerResultSchema>;

const recommendationSchema = z.object({
  verdict: z.enum(["go", "ask", "avoid", "gather", "safety", "clarify"]),
  headline: z.string().max(240),
  reason: z.string().max(900),
  bestOffer: z.string().max(40).nullable(),
  conditions: z.array(z.string().max(400)).max(8),
  options: z.array(z.string().max(400)).max(8),
  notes: z.array(z.string().max(400)).max(4),
});
export type Recommendation = z.infer<typeof recommendationSchema>;

export const checkResultSchema = z.object({
  id: z.string().max(80),
  createdAt: z.iso.datetime(),
  version: z.string().max(80),
  model: z.string().max(150).nullable(),
  route: z.enum(["check", "questions", "clarify", "safety"]),
  job: z.string().max(1400),
  priorities: z.string().max(600),
  city: z.string().max(80),
  readiness: z.enum(["exploring", "soon", "later"]),
  decisionOwner: z.enum(["me", "shared", "someone_else", "unsure"]),
  offers: z.array(offerResultSchema).max(MAX_OFFERS),
  required: z.array(z.enum(DIMENSIONS)).max(8),
  recommendation: recommendationSchema,
  trace: z.array(checkTraceSchema).max(24),
});
export type CheckResult = z.infer<typeof checkResultSchema>;
export const savedCheckSchema = z.object({
  result: checkResultSchema,
  savedAt: z.iso.datetime(),
});
export type SavedCheck = z.infer<typeof savedCheckSchema>;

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

type JobContext = Pick<BookingInput, "job" | "priorities">;

export function activeDimensions(input: JobContext): Dimension[] {
  const context = `${input.job}\n${input.priorities}`;
  return DIMENSIONS.filter((dimension) => {
    if (dimension === "identity") return IDENTITY_WORDS.test(context);
    if (dimension === "precautions") return PRECAUTION_WORDS.test(context);
    return true;
  });
}

// Dimensions the customer's own words make decisive for booking.
export function requiredDimensions(input: JobContext): Dimension[] {
  const context = `${input.job}\n${input.priorities}`;
  return activeDimensions(input).filter((dimension) => {
    if (dimension === "scope" || dimension === "cost") return true;
    if (dimension === "timing") return TIMING_WORDS.test(input.priorities);
    if (dimension === "materials") return MATERIAL_WORDS.test(context);
    if (dimension === "preparation")
      return PREPARATION_WORDS.test(input.priorities);
    if (dimension === "followup") return FOLLOWUP_WORDS.test(input.priorities);
    return true;
  });
}

export function hasBookingSafetyConcern(input: JobContext) {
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

// Drops quotes not found in the offer instead of rejecting the whole check, and reports every removal.
export function validateOfferAnalysis(rows: CheckRow[], offerText: string) {
  if (
    rows.length !== DIMENSIONS.length ||
    new Set(rows.map((row) => row.dimension)).size !== DIMENSIONS.length
  )
    throw new Error("The check did not cover each area exactly once.");
  const normalise = (text: string) =>
    text.replace(/\s+/g, " ").trim().toLowerCase();
  const source = normalise(offerText);
  const corrections: string[] = [];
  const cleaned = rows.map((row) => {
    const kept = row.evidenceQuotes.filter(
      (quote) =>
        normalise(quote).length >= 3 && source.includes(normalise(quote)),
    );
    const dropped = row.evidenceQuotes.length - kept.length;
    if (row.status === "not_stated") {
      if (kept.length)
        corrections.push(
          `${row.dimension}: quotes on an unmentioned area removed`,
        );
      return { ...row, evidenceQuotes: [] };
    }
    if (!kept.length) {
      corrections.push(
        `${row.dimension}: ${dropped ? "quote not found in the offer" : "no evidence"} → not mentioned`,
      );
      return { ...row, status: "not_stated" as const, evidenceQuotes: [] };
    }
    if (dropped)
      corrections.push(
        `${row.dimension}: ${dropped} unsupported quote(s) removed`,
      );
    return { ...row, evidenceQuotes: kept };
  });
  if (corrections.length > Math.ceil(rows.length / 2))
    throw new Error(
      "Too much of the AI's answer wasn't supported by the offer text, so no result was accepted.",
    );
  return { rows: cleaned, corrections };
}

const clauses = (text: string) =>
  text.match(/[^.!?\n;]+[.!?]?/g)?.map((clause) => clause.trim()) || [];
const priorityPart = (priorities: string, pattern: RegExp) =>
  priorities
    .split(/[,;\n.]/)
    .map((part) => part.trim())
    .find((part) => pattern.test(part));

// Conservative cue checks, not semantic proof. Every adjustment is reported in the trace.
export function constrainOfferRows(
  rows: CheckRow[],
  context: JobContext & { offerText: string },
) {
  const adjustments: string[] = [];
  const boundary =
    /\b(exclud(?:e[ds]?|ing)|exclusions?|except|only|extra|separately|additional|must|cannot|can't|unavailable|(?:bring|provide|supply)\s+your\s+own|not\s+(?:included|covered|provided|available|supplied|part)|no\s+(?:materials|parts|equipment|weekend|warranty|follow-up)|whole|full|entire)\b/i;
  const constrained = rows.map((row) => {
    if (
      row.status === "excluded" &&
      !row.evidenceQuotes.some((quote) => boundary.test(quote))
    ) {
      adjustments.push(
        `${row.dimension}: conflict without explicit wording → unclear`,
      );
      return { ...row, status: "unclear" as const };
    }
    return { ...row };
  });
  const find = (dimension: Dimension) =>
    constrained.find((row) => row.dimension === dimension);

  const scope = find("scope");
  const wantsOnlyPart =
    /\b(only|just)\b/i.test(context.job) &&
    !/\b(whole|full|entire)\s+(?:home|house|flat)\b/i.test(context.job);
  const wholeHomeClause = clauses(context.offerText).find((clause) =>
    /\b(whole|full|entire)\s*(?:-\s*)?(?:home|house|flat|apartment)\b/i.test(
      clause,
    ),
  );
  if (
    scope &&
    wantsOnlyPart &&
    wholeHomeClause &&
    scope.status !== "excluded"
  ) {
    scope.status = "excluded";
    scope.evidenceQuotes = [wholeHomeClause];
    scope.detail =
      "You want only part of the home done, but this offer is for the whole home. You may pay for work you don't need.";
    adjustments.push("scope: partial job versus whole-home offer");
  }
  const taskWords =
    context.job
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
            "just",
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
  const extraClause = clauses(context.offerText).find(
    (clause) =>
      /\bcharged extra\b|\bextra (?:charge|cost)\b/i.test(clause) &&
      !/\b(?:not|never|no)\b/i.test(clause) &&
      taskWords.some((word) => new RegExp(`\\b${word}\\b`, "i").test(clause)),
  );
  if (scope && extraClause && extraClause.length <= 700) {
    scope.status = "excluded";
    scope.evidenceQuotes = [extraClause];
    scope.detail =
      "Part of your job is charged extra, not included in the base price. The service may still be available — ask for the extra amount.";
    adjustments.push("scope: requested work charged extra");
  }
  if (
    scope?.status === "stated" &&
    /\b(?:at home|in.home|on.site)\b/i.test(context.job) &&
    /\b(?:pickup|pick.up|collection|delivery)\b/i.test(context.offerText)
  ) {
    scope.status = "unclear";
    scope.detail =
      "You asked for the work at home, but the offer mentions pickup or delivery. Confirm where the work happens.";
    adjustments.push("scope: at-home request versus pickup/delivery");
  }

  const wantsSupplies =
    /(?:materials?|hardware|supplies|equipment|frame).{0,30}includ|(?:provider|technician).{0,25}(?:bring|suppl)|(?:don't|cannot|can't|no).{0,20}(?:buy|supply).{0,25}(?:materials?|hardware|products|tools)/i.test(
      context.priorities,
    );
  const customerSupply = clauses(context.offerText).find(
    (clause) =>
      MATERIAL_WORDS.test(clause) &&
      /\bcustomer[- ](?:provided|supplied)|\b(?:arranged|supplied|provided|bought)\s+by\s+(?:the\s+)?customer\b|\bcustomer\s+(?:must\s+)?(?:provid(?:e|es)|suppl(?:y|ies)|bring|buy|arrang(?:e|es))\b/i.test(
        clause,
      ) &&
      !/\b(?:not|never|no need|need not|doesn't|don't)\b/i.test(clause),
  );
  const materials = find("materials");
  if (
    wantsSupplies &&
    materials &&
    customerSupply &&
    customerSupply.length <= 700
  ) {
    materials.status = "excluded";
    materials.evidenceQuotes = [customerSupply];
    materials.detail =
      "You want materials included, but the offer leaves them to you. Add their cost and effort before comparing.";
    adjustments.push("materials: customer-supplied versus requested included");
  }

  const timing = find("timing");
  if (
    timing?.status === "stated" &&
    TIMING_WORDS.test(context.priorities) &&
    !timing.evidenceQuotes.some((quote) => TIMING_WORDS.test(quote))
  ) {
    timing.status = "unclear";
    timing.detail =
      "A duration or delivery estimate doesn't confirm the appointment time you asked for.";
    adjustments.push("timing: duration does not confirm requested slot");
  }
  const followup = find("followup");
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
      "The wording doesn't clearly say what happens if the job isn't done properly.";
    adjustments.push("followup: no correction process in cited words");
  }
  const wantsOffHours =
    /\b(evenings?|weekends?|saturday|sunday|after\s+\d)\b/i.test(
      context.priorities,
    );
  const restrictedTimes =
    /\b(weekdays?|mornings?)\b(?![^.]*\b(?:evening|weekend|saturday|sunday)\b)/i;
  const revisitClause = clauses(context.offerText).find(
    (clause) =>
      /\b(revisits?|follow.?up|fix(?:es)? visit|re-?visit)\b/i.test(clause) &&
      restrictedTimes.test(clause),
  );
  if (
    followup &&
    wantsOffHours &&
    revisitClause &&
    revisitClause.length <= 700
  ) {
    followup.status = "excluded";
    followup.evidenceQuotes = [revisitClause];
    followup.detail =
      "Fixes are only offered at times you said don't work for you, so you may not be able to use them.";
    adjustments.push("followup: revisit times conflict with requested timing");
  }

  const identity = find("identity");
  const sameDayDetails = clauses(context.offerText).find(
    (clause) =>
      /\b(details|name|technician|professional)\b/i.test(clause) &&
      /\b(on the day|same day|at arrival|on arrival|when (?:they|he|she) arrive)\b/i.test(
        clause,
      ),
  );
  if (
    identity &&
    /\b(?:pre-call|precall|call ahead|call.{0,15}before|technician name|who is coming|know who)\b/i.test(
      context.priorities,
    ) &&
    sameDayDetails &&
    sameDayDetails.length <= 700
  ) {
    identity.status = "excluded";
    identity.evidenceQuotes = [sameDayDetails];
    identity.detail =
      "You want to know who's coming in advance, but details are only shared on the day. Ask if they can share them earlier and call before arriving.";
    adjustments.push("identity: details shared only on the day");
  } else if (
    identity?.status === "stated" &&
    /\b(?:pre-call|precall|call ahead|call.{0,15}before)\b/i.test(
      context.priorities,
    ) &&
    !identity.evidenceQuotes.some((quote) => /\b(?:call|phone)\b/i.test(quote))
  ) {
    identity.status = "unclear";
    identity.detail =
      "Sharing professional details isn't the same as promising a call before arrival.";
    adjustments.push("identity: details shared, but no pre-call promised");
  }

  const precautions = find("precautions");
  const wantsChildSafe =
    /\b(child|children|toddler|baby|kid|pet|allerg\w*|safe|non.?toxic|chemical)/i.test(
      context.priorities,
    );
  const genericProducts = clauses(context.offerText).find((clause) =>
    /\b(standard|regular|normal|usual)\s+(detergents?|chemicals?|products?|cleaners?)\b/i.test(
      clause,
    ),
  );
  if (
    precautions &&
    wantsChildSafe &&
    genericProducts &&
    genericProducts.length <= 700
  ) {
    precautions.status = "excluded";
    precautions.evidenceQuotes = [genericProducts];
    precautions.detail =
      "You asked for child-safe products, but the offer only promises standard ones. Ask exactly which products they use and what precautions apply.";
    adjustments.push(
      "precautions: standard products versus child-safe request",
    );
  } else if (precautions?.status === "stated") {
    precautions.status = "unclear";
    precautions.detail =
      "A provider's claim isn't a safety assessment. Ask which products are used and what precautions apply.";
    adjustments.push("precautions: provider claims do not certify safety");
  }

  // Price rules are deterministic so the same offer gets the same price rating every run.
  const cost = find("cost");
  const priceClauses = clauses(context.offerText).filter((clause) =>
    /(?:₹|rs\.?|inr)\s?\d|\d\s?(?:rupees|rs\b)/i.test(clause),
  );
  const quotedLater = clauses(context.offerText).find((clause) =>
    /\b(quoted after|after (?:the )?(?:visit|inspection|assessment|measurement)|on inspection|price on visit|after seeing)\b/i.test(
      clause,
    ),
  );
  const conditional =
    /\b(may|might|depending|subject to|starting|from|onwards|approx\w*|estimate)\b|(?<!no |without |zero )\b(extra|additional)\b/i;
  const firmPrice = priceClauses.find(
    (clause) =>
      !conditional.test(clause) ||
      /\b(flat|fixed|all.?inclusive|everything included|no extra|no hidden|total)\b/i.test(
        clause,
      ),
  );
  const wantsFixed = /\b(fixed|upfront|up.front|exact|total)\b/i.test(
    context.priorities,
  );
  const conditionalCharge = clauses(context.offerText).find(
    (clause) =>
      /\b(charges?|cost|price|fees?|rates?)\b|(?:₹|rs\.?|inr)\s?\d/i.test(
        clause,
      ) &&
      conditional.test(clause) &&
      !/\b(flat|fixed|no extra|no hidden|all.?inclusive)\b/i.test(clause),
  );
  if (cost && quotedLater && quotedLater.length <= 700) {
    cost.status = wantsFixed ? "excluded" : "unclear";
    cost.evidenceQuotes = [quotedLater];
    cost.detail = wantsFixed
      ? "You want a fixed price up front, but this price is only given after a visit."
      : "The price is only given after a visit, so the total isn't known yet.";
    adjustments.push("cost: price quoted only after a visit");
  } else if (cost && conditionalCharge && conditionalCharge.length <= 700) {
    cost.status = "unclear";
    cost.evidenceQuotes = [conditionalCharge];
    cost.detail =
      "Extra charges may apply, so the total isn't confirmed. Ask what would trigger them.";
    adjustments.push("cost: conditional extra charges");
  } else if (
    cost &&
    firmPrice &&
    scope?.status === "stated" &&
    materials?.status !== "excluded"
  ) {
    cost.status = "stated";
    cost.evidenceQuotes = [firmPrice.slice(0, 700)];
    cost.detail =
      "A clear price is stated for your job. Confirm it's the final total when you book.";
    adjustments.push("cost: firm price for the stated job");
  } else if (cost && firmPrice && firmPrice.length <= 700) {
    cost.status = "unclear";
    cost.evidenceQuotes = [firmPrice];
    cost.detail =
      materials?.status === "excluded"
        ? "A price is stated, but you'd also pay for materials yourself, so the total is higher."
        : "A clear price is stated, but the offer doesn't confirm it covers your exact job. Ask them to confirm it applies.";
    adjustments.push("cost: firm price, but job coverage unconfirmed");
  } else if (cost?.status === "stated") {
    cost.status = "unclear";
    cost.detail =
      "A price is mentioned, but it doesn't settle the full cost of your exact job. Ask for the total.";
    adjustments.push("cost: price does not settle the total for this job");
  }
  return { rows: constrained, adjustments };
}

export function assessOffer(rows: CheckRow[], required: Dimension[]) {
  const blockers = rows
    .filter((row) => row.status === "excluded")
    .map((row) => row.dimension);
  const unknowns = rows
    .filter(
      (row) =>
        required.includes(row.dimension) &&
        (row.status === "unclear" || row.status === "not_stated"),
    )
    .map((row) => row.dimension);
  const verdict: OfferResult["verdict"] = blockers.length
    ? "mismatch"
    : unknowns.length
      ? "ask"
      : "fits";
  return { blockers, unknowns, verdict };
}

const plainList = (dimensions: Dimension[]) => {
  const names = dimensions.map((dimension) =>
    CHECK_LABELS[dimension].toLowerCase(),
  );
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
};

function conditionFor(dimension: Dimension, input: JobContext) {
  const timing = priorityPart(input.priorities, TIMING_WORDS);
  const materials = priorityPart(input.priorities, MATERIAL_WORDS);
  switch (dimension) {
    case "scope":
      return `They'll do exactly your job: ${jobForMessage(input.job)}.`;
    case "cost":
      return "The total price for your job, including any extras.";
    case "timing":
      return timing
        ? `A time that suits you (${lowerFirst(timing)}), including any follow-up visit.`
        : "A time that works for you, and how many visits.";
    case "materials":
      return materials
        ? `What's provided matches what you need (${lowerFirst(materials)}).`
        : "What they bring and what you'd need to buy.";
    case "preparation":
      return "What you need to do before and after the visit.";
    case "followup":
      return "How problems are fixed afterwards, and whether that costs extra.";
    case "identity":
      return "Who is coming, and a call before they arrive.";
    case "precautions":
      return "Which products are used, and the precautions for your household.";
  }
}

function optionsFor(dimensions: Dimension[], offerCount: number) {
  const options: string[] = [];
  if (dimensions.includes("scope"))
    options.push(
      "Ask for a service covering only your job — for example a smaller service or an add-on — using the message below.",
    );
  if (dimensions.includes("timing"))
    options.push(
      "Ask for a slot that fits, or check a provider whose timing does.",
    );
  if (dimensions.includes("materials"))
    options.push(
      "Ask for a materials-included option, or add the cost of materials before comparing.",
    );
  if (dimensions.includes("cost"))
    options.push("Ask for the full total in writing before you confirm.");
  if (offerCount < MAX_OFFERS)
    options.push(
      offerCount
        ? "Get another quote — for example from a local provider — and add it here to compare side by side."
        : "Get a quote or listing, then paste it here to check it against your job.",
    );
  return options;
}

export function recommend(
  input: Pick<
    BookingInput,
    "job" | "priorities" | "readiness" | "decisionOwner"
  >,
  offers: OfferResult[],
  required: Dimension[],
): Recommendation {
  const notes: string[] = [];
  if (input.decisionOwner !== "me")
    notes.push(
      "You said you don't decide alone. Agree with whoever decides before committing — this check doesn't settle who is responsible.",
    );
  if (input.readiness === "later")
    notes.push(
      "You said this is for later. Nothing here needs a decision now; reconfirm the details when you're ready.",
    );
  const failed = offers.filter((offer) => offer.status === "failed");
  if (REVIEW_WORDS.test(input.priorities))
    notes.push(
      "You mentioned reviews. This check can't see provider ratings — look at them yourself before booking.",
    );
  if (failed.length)
    notes.push(
      `${failed.map((offer) => offer.label).join(", ")} couldn't be checked. Try again to include ${failed.length > 1 ? "them" : "it"}.`,
    );
  const waitOption =
    input.readiness === "soon"
      ? "Decide not to book if none of these work for you. That's a valid outcome."
      : "Wait, or don't book at all, if it isn't urgent. That's a valid outcome.";

  const checked = offers.filter((offer) => offer.status === "checked");
  if (!checked.length)
    return {
      verdict: "gather",
      headline: offers.length
        ? "We couldn't check your offer this time."
        : "Get a quote before deciding.",
      reason: offers.length
        ? "The comparison didn't complete, so nothing has been assessed. Your input is saved on this page."
        : "There's no offer to check yet, so we can't tell whether any service fits. Here's exactly what to ask a provider so you can compare properly.",
      bestOffer: null,
      conditions: required.map((dimension) => conditionFor(dimension, input)),
      options: [...optionsFor([], 0), waitOption],
      notes,
    };

  const ranked = [...checked].sort(
    (a, b) =>
      a.blockers.length - b.blockers.length ||
      a.unknowns.length - b.unknowns.length,
  );
  const best = ranked[0];
  const runnerUp = ranked[1];
  const clearlyBetter =
    !!runnerUp &&
    (best.blockers.length < runnerUp.blockers.length ||
      (best.blockers.length === runnerUp.blockers.length &&
        best.unknowns.length < runnerUp.unknowns.length));
  const conditions = [...best.blockers, ...best.unknowns].map((dimension) =>
    conditionFor(dimension, input),
  );
  const comparisonNote =
    checked.length > 1
      ? clearlyBetter
        ? ` Compared with the other option${checked.length > 2 ? "s" : ""}, ${best.label} has fewer conflicts or open questions.`
        : " None of the options is clearly better on the information given."
      : failed.length
        ? ` Only ${best.label} was checked, so this isn't a comparison yet.`
        : "";

  if (best.verdict === "mismatch") {
    return {
      verdict: "avoid",
      headline:
        checked.length > 1
          ? "None of these options fits as written."
          : `Don't book ${offers.length > 1 ? best.label : "this"} as written.`,
      reason: `${best.label} conflicts with what you need on ${plainList(best.blockers)}${best.unknowns.length ? `, and ${plainList(best.unknowns)} ${best.unknowns.length > 1 ? "aren't" : "isn't"} settled` : ""}.${comparisonNote}`,
      bestOffer: checked.length > 1 && clearlyBetter ? best.label : null,
      conditions,
      options: [
        ...optionsFor([...best.blockers, ...best.unknowns], checked.length),
        waitOption,
      ],
      notes,
    };
  }
  if (best.verdict === "ask") {
    return {
      verdict: "ask",
      headline:
        checked.length > 1 && clearlyBetter
          ? `${best.label} is the closer fit — but ask first.`
          : "Ask before you book.",
      reason: `Nothing in ${checked.length > 1 && clearlyBetter ? best.label : "the wording"} rules it out, but ${plainList(best.unknowns)} ${best.unknowns.length > 1 ? "aren't" : "isn't"} settled for your job.${comparisonNote}`,
      bestOffer: checked.length > 1 && clearlyBetter ? best.label : null,
      conditions,
      options: [...optionsFor(best.unknowns, checked.length), waitOption],
      notes,
    };
  }
  const otherOpen = best.rows
    .filter(
      (row) => !required.includes(row.dimension) && row.status !== "stated",
    )
    .map((row) => row.dimension);
  return {
    verdict: "go",
    headline:
      checked.length > 1 && clearlyBetter
        ? `${best.label} covers what you asked for.`
        : "This covers what you asked for.",
    reason: `The wording addresses the points you said matter.${comparisonNote} This is based only on the text you supplied — confirm the final total when booking.`,
    bestOffer: checked.length > 1 ? best.label : null,
    conditions: [
      "The total price when you book matches what's stated.",
      ...(otherOpen.length
        ? [
            `Optionally ask about ${plainList(otherOpen)} — not mentioned, but you didn't say it matters.`,
          ]
        : []),
    ],
    options: [
      "If it suits you, book it yourself through your usual channel. We don't book anything.",
      waitOption,
    ],
    notes,
  };
}

function baseResult(
  input: BookingInput,
  route: CheckResult["route"],
  offers: OfferResult[],
  trace: CheckTrace[],
  model: string | null,
): CheckResult {
  const required = requiredDimensions(input);
  let recommendation = recommend(input, offers, required);
  if (route === "safety")
    recommendation = {
      verdict: "safety",
      headline: "Put safety first.",
      reason:
        "Your description may involve immediate danger. If so, move to a safe place and contact local emergency services — in India, 112. Don't inspect or repair anything yourself. This is not a safety assessment.",
      bestOffer: null,
      conditions: [],
      options: [
        "If there's no immediate danger, get an assessment from an appropriately qualified professional.",
      ],
      notes: [],
    };
  if (route === "clarify")
    recommendation = {
      verdict: "clarify",
      headline: "Tell us the job you want done.",
      reason:
        "We couldn't identify a household job to check. Name the area or item and the result you want.",
      bestOffer: null,
      conditions: [],
      options: ["Edit your job description and try again."],
      notes: [],
    };
  trace.push({
    tool: "recommend",
    selectedBy: "policy",
    detail: `Rule-based recommendation (${recommendation.verdict}) from checked evidence; required areas from your words: ${required.join(", ")}.`,
  });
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
    offers,
    required,
    recommendation,
    trace,
  };
}

export function buildCheckResult(
  input: BookingInput,
  route: CheckResult["route"],
  offers: OfferResult[],
  trace: CheckTrace[],
  model: string | null,
) {
  return baseResult(input, route, offers, trace, model);
}

export function prepareQuestionsResult(input: BookingInput) {
  return buildCheckResult(
    input,
    "questions",
    [],
    [
      {
        tool: "prepare_questions",
        selectedBy: "policy",
        detail:
          "No offer supplied. Questions prepared locally from your job and priorities; no AI call.",
      },
    ],
    null,
  );
}

const lowerFirst = (text: string) =>
  text.charAt(0).toLowerCase() + text.slice(1);
const REVIEW_WORDS =
  /\b(reviews?|ratings?|rated|stars?|recommend(?:ed|ation)?s?)\b/i;

function questionFor(dimension: Dimension, input: JobContext) {
  const timing = priorityPart(input.priorities, TIMING_WORDS);
  const materials = priorityPart(input.priorities, MATERIAL_WORDS);
  switch (dimension) {
    case "scope":
      return "Can you do exactly this job? What's included, and what isn't?";
    case "cost":
      return "What's the total price for this job, including any extras, before I confirm?";
    case "timing":
      return timing
        ? `Can you come at a time that suits me (${lowerFirst(timing)})? Would any follow-up visit fit too?`
        : "When could you do it, and how many visits would it take?";
    case "materials":
      return materials
        ? `I'd like ${lowerFirst(materials)}. What will you bring, and what would I need to buy?`
        : "What will you bring, and what would I need to buy or arrange?";
    case "preparation":
      return "What do I need to do before and after the visit?";
    case "followup":
      return "If something isn't done properly, how is it fixed, and when could you come back?";
    case "identity":
      return "Who will come, and can they call me before arriving?";
    case "precautions":
      return "Which products will you use, and what precautions should I take for my household?";
  }
}

// Open questions for the recommended offer first; required areas are always confirmed.
export function questionsForCheck(result: CheckResult) {
  if (result.route === "safety" || result.route === "clarify") return [];
  const best =
    result.offers.find(
      (offer) => offer.label === result.recommendation.bestOffer,
    ) || result.offers.find((offer) => offer.status === "checked");
  const open = best ? [...best.blockers, ...best.unknowns] : result.required;
  const confirm = result.required.filter(
    (dimension) =>
      dimension === "cost" ||
      ["identity", "precautions", "timing"].includes(dimension),
  );
  const dimensions = [...new Set([...open, ...confirm])];
  const questions = dimensions.map((dimension) => ({
    dimension: dimension as string,
    question:
      !open.includes(dimension) && best
        ? confirmFor(dimension)
        : questionFor(dimension, result),
  }));
  if (REVIEW_WORDS.test(result.priorities))
    questions.push({
      dimension: "reviews",
      question:
        "Could you share recent reviews or ratings for this exact service?",
    });
  if (result.city && questions.length < 6)
    questions.push({
      dimension: "location",
      question: `Do you serve ${result.city}?`,
    });
  return questions.slice(0, 6);
}

function confirmFor(dimension: Dimension) {
  switch (dimension) {
    case "cost":
      return "Can you confirm the total price in writing, with no extra charges?";
    case "timing":
      return "Can you confirm the slot you mentioned is available?";
    case "identity":
      return "Can you confirm who will come and that they'll call before arriving?";
    case "precautions":
      return "Can you confirm which products you'll use?";
    default:
      return questionFor(dimension, { job: "", priorities: "" });
  }
}

// Drops the customer's own uncertainty ("not sure if...") so the message reads as a request.
function jobForMessage(job: string) {
  const kept = clauses(job).filter(
    (clause) =>
      !/\b(not sure|unsure|i think|maybe|i don't know|idk|wondering|no idea)\b/i.test(
        clause,
      ),
  );
  return (kept.join(" ") || job).replace(/[.\s]+$/, "");
}

export function providerBrief(result: CheckResult) {
  if (result.route === "safety") return result.recommendation.reason;
  const questions = questionsForCheck(result);
  const opener =
    result.recommendation.verdict === "go"
      ? "Hi, I'd like to book your service for this job:"
      : "Hi, I'm looking for help with this job:";
  return [
    `${opener} ${jobForMessage(result.job)}.`,
    "",
    questions.length
      ? "Before I book, could you please confirm:"
      : "Could you confirm these terms apply to my exact job?",
    ...questions.map((item, index) => `${index + 1}. ${item.question}`),
    "",
    "Thank you.",
  ]
    .filter((line, index, lines) => line !== "" || lines[index - 1] !== "")
    .join("\n");
}

export function checkReceipt(result: CheckResult) {
  const { recommendation } = result;
  const lines = [
    "NOOK / BEFORE YOU BOOK",
    new Date(result.createdAt).toLocaleString("en-IN"),
    "",
    `BOTTOM LINE: ${recommendation.headline}`,
    recommendation.reason,
    ...recommendation.notes,
    "",
    `Job: ${result.job}`,
    `What matters: ${result.priorities || "None supplied"}`,
    result.city ? `City: ${result.city} (availability not checked)` : "",
    "",
  ];
  if (recommendation.conditions.length)
    lines.push(
      "BOOK ONLY IF THEY CONFIRM:",
      ...recommendation.conditions.map((item) => `- ${item}`),
      "",
    );
  lines.push(
    "YOUR OPTIONS:",
    ...recommendation.options.map((item, index) => `${index + 1}. ${item}`),
    "",
  );
  for (const offer of result.offers) {
    lines.push(
      `${offer.label.toUpperCase()} (${offer.kind === "recalled" ? "your recollection" : "text you supplied"})${offer.status === "failed" ? " — not checked" : ""}`,
    );
    for (const row of offer.rows)
      lines.push(
        `  ${CHECK_LABELS[row.dimension]}: ${STATUS_LABELS[row.status]}${row.evidenceQuotes.length ? ` — "${row.evidenceQuotes.join('" / "')}"` : ""}`,
      );
    lines.push("");
  }
  lines.push(
    "MESSAGE YOU CAN SEND:",
    providerBrief(result),
    "",
    "Nothing was booked or sent. Prices and availability are not guaranteed.",
  );
  return lines.filter((line) => line !== null).join("\n");
}
