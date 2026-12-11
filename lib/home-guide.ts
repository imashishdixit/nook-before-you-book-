import { z } from "zod";

export const CATEGORIES = ["ac", "cleaning", "plumbing", "unsure"] as const;
export const CATEGORY_LABELS = {
  ac: "AC & cooling",
  cleaning: "Cleaning & damp",
  plumbing: "Leaks & plumbing",
  unsure: "I'm not sure",
} as const;
export const GUIDE_VERSION = "home-decision-1.0";

export const guideInputSchema = z.object({
  category: z.enum(CATEGORIES),
  description: z
    .string()
    .trim()
    .min(15, "Tell us a little more about what changed.")
    .max(1500),
  functioning: z.enum(["normal", "changed", "unusable"]),
  timing: z.enum(["today", "days", "weeks", "routine"]),
  recentService: z.enum(["recent", "not-recent", "unsure"]),
  safety: z.enum(["none", "present", "unsure"]),
  consent: z.literal(true),
});
export type GuideInput = z.infer<typeof guideInputSchema>;
export type Category = GuideInput["category"];
export const ROUTES = [
  "no_action",
  "observe",
  "professional",
  "follow_up",
  "safety",
  "clarify",
] as const;
export type DecisionRoute = (typeof ROUTES)[number];
export type Trace = {
  tool: string;
  status: "completed" | "blocked";
  reason: string;
  selectedBy: "policy" | "model";
};

export const decisionSchema = z.object({
  kind: z.literal("decision"),
  id: z.string().max(80),
  createdAt: z.iso.datetime(),
  category: z.enum(CATEGORIES),
  route: z.enum(ROUTES),
  title: z.string().max(160),
  summary: z.string().max(600),
  reason: z.string().max(700),
  steps: z.array(z.string().max(700)).max(5),
  avoid: z.array(z.string().max(500)).max(5),
  watchFor: z.array(z.string().max(500)).max(5),
  brief: z.string().max(2500),
  references: z.array(z.object({ title: z.string(), url: z.url() })).max(5),
  trace: z
    .array(
      z.object({
        tool: z.string(),
        status: z.enum(["completed", "blocked"]),
        reason: z.string(),
        selectedBy: z.enum(["policy", "model"]),
      }),
    )
    .max(10),
  model: z.string().nullable(),
  version: z.string(),
});
export type Decision = z.infer<typeof decisionSchema>;
export type Clarification = {
  kind: "clarification";
  question: string;
  trace: Trace[];
  model: string;
};
export type GuideResponse = Decision | Clarification;
export const savedNoteSchema = z.object({
  decision: decisionSchema,
  status: z.enum(["open", "resolved"]),
  savedAt: z.iso.datetime(),
});
export type SavedNote = z.infer<typeof savedNoteSchema>;

export const GUIDANCE = {
  ac: {
    title: "AC: describe the change before choosing a service",
    facts: [
      "A date alone does not diagnose a need for a paid service. Follow the maintenance instructions for the exact appliance.",
      "Reduced cooling, unfamiliar sounds or leaks do not establish the failed component or the need for refrigerant.",
      "A repeat problem soon after a service should be raised with the original provider before purchasing another service.",
    ],
    observation:
      "Note what is different from usual, when it happens and whether cooling is affected. Consult your appliance's user manual; do not open the unit or carry out internal checks.",
    professional:
      "Ask a qualified AC technician to assess the symptom and explain the cause before you approve parts, refrigerant or other paid work.",
    references: [] as { title: string; url: string }[],
  },
  cleaning: {
    title: "Cleaning: separate appearance from an underlying moisture problem",
    facts: [
      "EPA guidance identifies moisture control as central to preventing recurring mold. Cleaning alone does not resolve an ongoing water problem.",
      "Routine surface dirt does not by itself establish a need for a deep-clean package.",
      "Do not mix cleaning products or disturb suspected hidden mold.",
    ],
    observation:
      "Describe the affected area and whether the issue is dirt, a stain, dampness or a recurring smell. Do not mix products or disturb suspected mold to investigate.",
    professional:
      "If there is recurring dampness or suspected mold, ask an appropriately qualified professional to assess the moisture source and scope before choosing a cleaning package.",
    references: [
      {
        title:
          "US EPA: mold, moisture and the home (general guidance, not a diagnosis)",
        url: "https://www.epa.gov/mold/brief-guide-mold-moisture-and-your-home",
      },
    ],
  },
  plumbing: {
    title: "Plumbing: record the visible symptom, not a guessed repair",
    facts: [
      "Persistent drips and leaks waste water; the cause cannot be established from a short description alone.",
      "Visible symptoms help a qualified plumber scope the problem; do not dismantle fittings to investigate.",
      "A return of the same fault after recent service may belong in a follow-up rather than a new booking.",
    ],
    observation:
      "From a safe, dry place, note where the water appears and whether it happens continuously or during normal use. Do not dismantle fittings or approach water near electricity.",
    professional:
      "Describe the location and persistence of the leak to a qualified plumber. Ask for the diagnosis and proposed scope before approving repair work.",
    references: [
      {
        title:
          "US EPA WaterSense: identifying household leaks (general guidance)",
        url: "https://www.epa.gov/watersense/fix-leak-week",
      },
    ],
  },
} as const;

// Conservative stop rules are not a hazard detector: negated danger words may also stop the flow.
export function needsSafetyStop(input: GuideInput) {
  return (
    input.safety !== "none" ||
    /\b(gas|smoke|fire|sparks?|burning|electrocution|electric(?:al)? shock|short[ -]?circuit|flood(?:ing)?|sewage|collapse|breath(?:less|ing)|dizz(?:y|iness)|chest pain)\b|water.{0,25}(socket|electri|wiring)|(?:socket|electri|wiring).{0,25}water|धुआँ|धुआं|गैस|चिंगारी|करंट|साँस|सांस/i.test(
      input.description,
    )
  );
}

export function allowedRoutes(
  input: GuideInput,
): Exclude<DecisionRoute, "safety">[] {
  if (input.recentService === "recent" && input.functioning !== "normal")
    return ["follow_up", "clarify"];
  if (
    input.functioning === "unusable" ||
    /\bmou?ld\b|\bdamp\b|\bfungus\b|\bseepage\b|persistent.{0,20}(leak|drip)/i.test(
      input.description,
    )
  )
    return ["professional", "clarify"];
  if (input.functioning === "normal")
    return input.timing === "routine" ? ["no_action", "clarify"] : ["clarify"];
  return ["observe", "professional", "clarify"];
}

export function buildDecision(
  input: GuideInput,
  category: Category,
  route: DecisionRoute,
  summary: string,
  reason: string,
  trace: Trace[],
  model: string | null,
): Decision {
  const guidance = category === "unsure" ? null : GUIDANCE[category];
  const plans: Record<
    DecisionRoute,
    { title: string; steps: string[]; avoid: string[]; watchFor: string[] }
  > = {
    no_action: {
      title: "No new booking on this information.",
      steps: [
        "You have reported normal operation. Keep following the manufacturer's or product's care instructions rather than treating a calendar reminder as a diagnosis.",
        "Make a note of what normal looks like. Reconsider if something actually changes; this is not a guarantee that everything is safe.",
      ],
      avoid: [
        "A service package, replacement part or repeat booking without an identified need.",
      ],
      watchFor: [
        "A new symptom, a change in performance or a concern you cannot explain.",
      ],
    },
    observe: {
      title: "Understand the change before choosing a service.",
      steps: [
        guidance?.observation ||
          "Describe what has changed without touching or dismantling anything.",
        "If the problem continues or you are uncertain, ask a qualified professional for an assessment. Do not delay help for a worsening problem.",
      ],
      avoid: [
        "Opening equipment, attempting repairs, buying parts or accepting a package based on a guessed cause.",
      ],
      watchFor: [
        "Worsening symptoms, loss of normal use or any safety concern. Stop this flow if those appear.",
      ],
    },
    professional: {
      title: "An assessment is the sensible next step.",
      steps: [
        guidance?.professional ||
          "Ask an appropriately qualified professional to assess the issue before choosing a service.",
        "You can use your existing provider, a qualified local professional or check a relevant Urban Company category yourself. Availability and suitability are not verified here.",
      ],
      avoid: [
        "A definite remote diagnosis, unverified repair claims or approving extra work without an explanation.",
      ],
      watchFor: [
        "Immediate danger or rapidly worsening symptoms: stop routine service planning and seek urgent help.",
      ],
    },
    follow_up: {
      title: "Check the recent service before paying again.",
      steps: [
        "You reported a recent service and a problem. Check your service terms and describe the issue to the original provider through your own usual channel.",
        "Ask whether this belongs in their follow-up process. We cannot confirm warranty coverage or eligibility. If unrelated, ask for an assessment rather than assuming you need the same service again.",
      ],
      avoid: [
        "Paying for a duplicate service before understanding whether this is an unresolved previous issue.",
      ],
      watchFor: [
        "A safety concern or worsening issue. Do not wait for a routine follow-up if there may be danger.",
      ],
    },
    safety: {
      title: "Pause here. Put safety first.",
      steps: [
        "You reported a safety concern or used words that may describe one. We cannot tell from text whether there is danger. Do not inspect, repair, open equipment, mix chemicals or approach water near electricity.",
        "If there is immediate danger, move yourself and others to a safe location and contact local emergency services. In India, 112 is the emergency number. Do not wait for an app response or routine booking.",
        "If there is no immediate danger but you are unsure, stay away from the affected area and seek an appropriately qualified professional's assessment.",
      ],
      avoid: [
        "DIY troubleshooting or treating this tool as emergency advice or a safety clearance.",
      ],
      watchFor: [],
    },
    clarify: {
      title: "A little more detail would prevent a guess.",
      steps: [
        "Edit the description to explain what is happening, when you notice it and what is different from usual. Check that your answers match the description.",
        "If you cannot describe or safely observe it, ask a qualified professional rather than investigating equipment yourself.",
      ],
      avoid: ["Choosing a paid service from an unclear description."],
      watchFor: [
        "Any safety concern: stop the decision flow and seek appropriate help.",
      ],
    },
  };
  const plan = plans[route];
  return {
    kind: "decision",
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    category,
    route,
    ...plan,
    summary,
    reason,
    brief: `My description: ${input.description}\nArea: ${CATEGORY_LABELS[category]}\nCurrent use: ${input.functioning}\nNoticed: ${input.timing}\nService within about 30 days: ${input.recentService}\n\nThis is my reported experience, not a diagnosis. ${route === "professional" || route === "follow_up" ? "Please explain the cause and proposed scope before any paid work." : "I am keeping this as a personal record, not a request for paid work."}`,
    references:
      route === "safety"
        ? [
            {
              title: "India Emergency Response Support System",
              url: "https://112.gov.in/",
            },
          ]
        : [...(guidance?.references || [])],
    trace,
    model,
    version: GUIDE_VERSION,
  };
}

export function receiptText(decision: Decision) {
  return [
    `HOME, UNDERSTOOD / DECISION RECEIPT`,
    new Date(decision.createdAt).toLocaleDateString("en-GB"),
    "",
    decision.title,
    decision.summary,
    "",
    "WHY",
    decision.reason,
    "",
    "NEXT STEPS",
    ...decision.steps.map((step, i) => `${i + 1}. ${step}`),
    "",
    "AVOID FOR NOW",
    ...decision.avoid,
    "",
    "RECONSIDER IF",
    ...(decision.watchFor.length
      ? decision.watchFor
      : ["Use the safety guidance above; do not wait for a check-in."]),
    "",
    "YOUR DESCRIPTION",
    decision.brief,
    "",
    "General guidance, not a diagnosis. Independent hypothesis-led prototype; no service is booked or contacted.",
    ...decision.references.map((ref) => `${ref.title}: ${ref.url}`),
  ].join("\n");
}
