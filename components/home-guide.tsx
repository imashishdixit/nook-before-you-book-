"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  buildDecision,
  decisionSchema,
  guideInputSchema,
  needsSafetyStop,
  receiptText,
  savedNoteSchema,
  type Category,
  type Decision,
  type GuideInput,
  type GuideResponse,
  type SavedNote,
} from "../lib/home-guide";
import styles from "./home-guide.module.css";

const STORAGE_KEY = "nook-notes-v1";
const notesSchema = z.array(savedNoteSchema).max(10);
const responseSchema = z.union([
  decisionSchema,
  z.object({
    kind: z.literal("clarification"),
    question: z.string().max(1500),
    trace: decisionSchema.shape.trace,
    model: z.string(),
  }),
]);
const routeLabels: Record<Decision["route"], string> = {
  no_action: "No new booking",
  observe: "Observe the change",
  professional: "Professional assessment",
  follow_up: "Follow up first",
  safety: "Safety first",
  clarify: "More detail needed",
};
const examples = [
  {
    category: "ac",
    label: "A change in cooling",
    hint: "What feels different about the cooling, and when do you notice it?",
  },
  {
    category: "cleaning",
    label: "A mark or damp patch",
    hint: "What can you see from a safe place? Is it new or does it keep returning?",
  },
  {
    category: "plumbing",
    label: "A drip or a leak",
    hint: "Where do you see water, and when does it appear? Do not dismantle anything.",
  },
] as const;
const groups = [
  {
    key: "functioning",
    title: "How does it seem right now?",
    options: [
      ["normal", "No issue noticed"],
      ["changed", "I have a concern"],
      ["unusable", "Cannot use it"],
    ],
  },
  {
    key: "timing",
    title: "When did you notice it?",
    options: [
      ["today", "Today"],
      ["days", "A few days"],
      ["weeks", "Weeks or longer"],
      ["routine", "Routine check"],
    ],
  },
  {
    key: "recentService",
    title: "Was this area serviced in the last 30 days?",
    options: [
      ["recent", "Yes"],
      ["not-recent", "No"],
      ["unsure", "Not sure"],
    ],
  },
  {
    key: "safety",
    title: "Any possible danger?",
    options: [
      ["none", "None noticed"],
      ["present", "Yes"],
      ["unsure", "Not sure"],
    ],
  },
] as const;
type Answers = {
  [K in "functioning" | "timing" | "recentService" | "safety"]:
    GuideInput[K] | "";
};
type Screen = "intro" | "context" | "result" | "notes";
const emptyAnswers: Answers = {
  functioning: "",
  timing: "",
  recentService: "",
  safety: "",
};

function readNotes(): SavedNote[] {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === null ? [] : notesSchema.parse(JSON.parse(stored));
}

function SafetyNotice() {
  return (
    <div className={styles.safetyNotice} role="alert">
      <strong>Possible danger? Do not wait for this guide.</strong>
      <p>
        If there is immediate danger, move yourself and others to a safe place
        and contact emergency services. In India, call <strong>112</strong>. Do
        not inspect equipment or approach water near electricity.
      </p>
      <p>
        If you are unsure, stay away from the affected area and seek qualified
        help. This guide cannot confirm safety.
      </p>
    </div>
  );
}

function Basis({ response }: { response: GuideResponse }) {
  const [exportError, setExportError] = useState("");
  return (
    <details className={styles.disclosure}>
      <summary>What this is based on</summary>
      <div className={styles.basis}>
        <p>
          Your reported information, general guidance, and the checks listed
          below. This is not an inspection or a diagnosis.
        </p>
        {response.kind === "decision" && (
          <>
            <h3>References</h3>
            {response.references.length ? (
              <ul>
                {response.references.map((reference, index) => (
                  <li key={index}>
                    {reference.url.startsWith("https://") ? (
                      <a
                        href={reference.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        referrerPolicy="no-referrer"
                      >
                        {reference.title} (opens new tab)
                      </a>
                    ) : (
                      reference.title
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No external references were attached to this receipt.</p>
            )}
          </>
        )}
        <h3>Checks actually used</h3>
        {response.trace.length ? (
          <ul>
            {response.trace.map((item, index) => (
              <li key={index}>
                <strong>{item.tool}</strong> &middot; {item.status} &middot;
                selected by {item.selectedBy === "policy" ? "policy" : "model"}
                <p>{item.reason}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p>No tool activity was reported.</p>
        )}
        <p className={styles.small}>
          Model: {response.model || "Not used"}
          {response.kind === "decision"
            ? ` / Guide version: ${response.version}`
            : ""}
        </p>
        <button
          className={styles.textButton}
          type="button"
          onClick={() => {
            try {
              const url = URL.createObjectURL(
                new Blob([JSON.stringify(response, null, 2)], {
                  type: "application/json",
                }),
              );
              const link = document.createElement("a");
              link.href = url;
              link.download = "nook-decision-trace.json";
              link.click();
              window.setTimeout(() => URL.revokeObjectURL(url), 1000);
              setExportError("");
            } catch {
              setExportError(
                "The trace could not be downloaded. The checks are still visible above.",
              );
            }
          }}
        >
          Download decision trace (JSON)
        </button>
        <p className={styles.small}>
          For reviewing the tool choices. Includes your description; keep it
          private.
        </p>
        {exportError && <p role="alert">{exportError}</p>}
      </div>
    </details>
  );
}

export default function HomeGuide() {
  const [screen, setScreen] = useState<Screen>("intro");
  const [category, setCategory] = useState<Category>("unsure");
  const [description, setDescription] = useState("");
  const [exampleHint, setExampleHint] = useState("");
  const [answers, setAnswers] = useState<Answers>(emptyAnswers);
  const [consent, setConsent] = useState(false);
  const [response, setResponse] = useState<GuideResponse | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [clarifications, setClarifications] = useState(0);
  const [notes, setNotes] = useState<SavedNote[]>([]);
  const [storageError, setStorageError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [savedView, setSavedView] = useState(false);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [copying, setCopying] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const descriptionField = useRef<HTMLTextAreaElement>(null);
  const request = useRef<AbortController | null>(null);
  const returnScreen = useRef<Screen>("intro");
  const mounted = useRef(true);
  const currentDecision = useRef<string | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      request.current?.abort();
      request.current = null;
    };
  }, []);
  useEffect(() => {
    currentDecision.current =
      screen === "result" && response?.kind === "decision" ? response.id : null;
    heading.current?.focus();
  }, [screen, response]);

  // These values only probe the shared text safety rule; they are never submitted as answers.
  const dangerInText = needsSafetyStop({
    category,
    description,
    functioning: "normal",
    timing: "today",
    recentService: "unsure",
    safety: "none",
    consent: true,
  });
  const safetyStop =
    dangerInText || answers.safety === "present" || answers.safety === "unsure";

  function editQuestion() {
    if (request.current) return;
    setScreen("intro");
    setError("");
    setClarifications(0);
    setConsent(false);
  }

  function startNew() {
    if (request.current) return;
    setCategory("unsure");
    setDescription("");
    setExampleHint("");
    setAnswers(emptyAnswers);
    setConsent(false);
    setResponse(null);
    setError("");
    setActionMessage("");
    setActionError("");
    setStorageError("");
    setClarifications(0);
    setSavedView(false);
    setScreen("intro");
  }

  function continueToContext(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = guideInputSchema.shape.description.safeParse(description);
    if (!parsed.success) {
      setError(
        "Tell us what changed in 15 to 1,500 characters, without personal details.",
      );
      descriptionField.current?.focus();
      return;
    }
    setError("");
    setScreen("context");
  }

  async function submitGuide(nextCategory = category) {
    if (request.current) return;
    const parsed = guideInputSchema.safeParse({
      category: nextCategory,
      description,
      ...answers,
      consent,
    });
    if (!parsed.success) {
      setError(
        "Choose one answer in each group and give consent before continuing.",
      );
      return;
    }
    setCategory(nextCategory);
    setError("");
    setActionError("");
    setActionMessage("");
    setStorageError("");
    setSavedView(false);
    if (needsSafetyStop(parsed.data)) {
      setResponse(
        buildDecision(
          parsed.data,
          nextCategory,
          "safety",
          "This is a precaution, not a diagnosis or confirmation of danger.",
          "A safety concern or possible danger word stops the normal check. Text cannot establish whether an area is safe.",
          [
            {
              tool: "Local safety stop",
              status: "completed",
              reason:
                "Shared safety rule applied on this device. No request was sent to Google or the guide server.",
              selectedBy: "policy",
            },
          ],
          null,
        ),
      );
      setScreen("result");
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    const timeout = window.setTimeout(() => controller.abort(), 90_000);
    try {
      const result = await fetch("/api/guide", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(parsed.data),
        signal: controller.signal,
        cache: "no-store",
      });
      if (request.current !== controller || !mounted.current) return;
      if (controller.signal.aborted) throw new Error("Check timed out");
      const payload: unknown = await result.json();
      if (request.current !== controller || !mounted.current) return;
      if (controller.signal.aborted) throw new Error("Check timed out");
      if (!result.ok) {
        const serverError = z
          .object({ error: z.string().max(2000) })
          .safeParse(payload);
        throw new Error(
          serverError.success
            ? serverError.data.error
            : "The check could not finish. Your answers are still here; try again.",
        );
      }
      const checked = responseSchema.safeParse(payload);
      if (!checked.success)
        throw new Error(
          "The response could not be read safely. Your answers are still here; try again.",
        );
      setResponse(checked.data);
      if (checked.data.kind === "clarification")
        setClarifications((count) => count + 1);
      setScreen("result");
    } catch (failure) {
      if (request.current === controller && mounted.current)
        setError(
          controller.signal.aborted
            ? "This check took too long. Your answers are still here; you can try again."
            : failure instanceof Error
              ? failure.message
              : "We could not connect. Your answers are still here; try again.",
        );
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        if (mounted.current) setPending(false);
      }
    }
  }

  function openNotes() {
    if (request.current) return;
    returnScreen.current = screen;
    setStorageError("");
    setActionMessage("");
    setActionError("");
    setRemoveId(null);
    try {
      setNotes(readNotes());
    } catch {
      setNotes([]);
      setStorageError(
        "Local notes could not be read or have an unsupported format. Existing storage was not changed.",
      );
    }
    setScreen("notes");
  }

  function updateNotes(
    change: (existing: SavedNote[]) => SavedNote[],
    success: string,
  ) {
    setStorageError("");
    setActionMessage("");
    try {
      const updated = notesSchema.parse(change(readNotes()));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setNotes(updated);
      setActionMessage(success);
      setRemoveId(null);
    } catch (failure) {
      setStorageError(
        failure instanceof Error && failure.message === "notes-full"
          ? "You have 10 notes. Remove one in My notes before saving another."
          : "The local change could not be saved. Storage may be unavailable, full, or contain unreadable notes. Download this receipt to keep a copy.",
      );
    }
  }

  function saveDecision(decision: Decision) {
    updateNotes((existing) => {
      if (existing.some((note) => note.decision.id === decision.id))
        return existing;
      if (existing.length >= 10) throw new Error("notes-full");
      return [
        { decision, status: "open", savedAt: new Date().toISOString() },
        ...existing,
      ];
    }, "Saved on this device. No account or backend note was created.");
  }

  async function copyBrief(decision: Decision) {
    if (copying) return;
    setCopying(true);
    setActionMessage("");
    setActionError("");
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(decision.brief);
      if (mounted.current && currentDecision.current === decision.id)
        setActionMessage(
          "Provider brief copied. Nothing has been sent to a provider.",
        );
    } catch {
      if (mounted.current && currentDecision.current === decision.id)
        setActionError(
          "Copy was blocked. Download the receipt, or select the brief below and copy it yourself.",
        );
    } finally {
      if (mounted.current) setCopying(false);
    }
  }

  function downloadReceipt(decision: Decision) {
    setActionError("");
    setActionMessage("");
    try {
      const url = URL.createObjectURL(
        new Blob([receiptText(decision)], { type: "text/plain;charset=utf-8" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `nook-receipt-${decision.createdAt.slice(0, 10)}.txt`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setActionMessage(
        "Receipt download requested. It includes your description; keep it somewhere private.",
      );
    } catch {
      setActionError(
        "The receipt could not be downloaded. You can select and copy the text on this page.",
      );
    }
  }

  const decision = response?.kind === "decision" ? response : null;
  return (
    <div className={styles.home}>
      <div className={styles.shell}>
        <header className={styles.masthead}>
          <div className={styles.brand} aria-label="nook.">
            <svg
              width="30"
              height="32"
              viewBox="0 0 30 32"
              fill="none"
              aria-hidden="true"
            >
              <path d="M3 14 15 4l12 10v14H3V14Z" />
              <path d="M11 28V17h8v11M8 13h4" />
            </svg>
            nook<span>.</span>
          </div>
          <p className={styles.brandCaption}>Home, understood</p>
          <nav className={styles.nav} aria-label="Main navigation">
            <a
              href="/research"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Research studio (opens a new tab)"
              className={styles.researchLink}
            >
              Research
            </a>
            <button
              type="button"
              className={styles.secondary}
              disabled={pending || screen === "notes"}
              onClick={openNotes}
            >
              My notes
            </button>
          </nav>
        </header>

        <details className={styles.how}>
          <summary>How it works</summary>
          <p>
            Describe a change, add a little context, then get a suggested next
            step with reasons and limits. A normal check sends your description
            and answers to our server and Google, with your consent. Safety
            concerns stop the normal check. Nothing is booked, purchased, or
            sent to a provider.
          </p>
          <p>
            Leave out names, addresses, phone numbers and documents. We do not
            save inputs on this device by default. Saving a receipt is optional
            and includes your description.
          </p>
        </details>

        <main className={styles.main}>
          {screen === "intro" && (
            <div className={styles.intro}>
              <section className={styles.hero}>
                <p className={styles.eyebrow}>A considered next step</p>
                <h1 ref={heading} tabIndex={-1}>
                  A little clarity
                  <br />
                  for your <em>home.</em>
                </h1>
                <p className={styles.lede}>
                  Not every change needs a booking.
                  <br />
                  Start with what you have noticed.
                </p>
                <div className={styles.marginNote}>
                  <span aria-hidden="true">01 /</span>
                  <p>
                    A description first.
                    <br />A decision, not a diagnosis.
                  </p>
                </div>
              </section>
              <form
                className={styles.questionForm}
                onSubmit={continueToContext}
              >
                <label
                  className={styles.questionLabel}
                  htmlFor="nook-description"
                >
                  What's happening at home?
                </label>
                <p id="nook-description-help" className={styles.small}>
                  A few everyday details are enough. No names, addresses, phone
                  numbers or documents.
                </p>
                <textarea
                  ref={descriptionField}
                  id="nook-description"
                  value={description}
                  onChange={(event) => {
                    setDescription(event.target.value);
                    setConsent(false);
                  }}
                  minLength={15}
                  maxLength={1500}
                  required
                  aria-describedby="nook-description-help nook-example-hint"
                  placeholder="Describe what you have noticed..."
                />
                <div className={styles.exampleHeading}>
                  Need a starting point? These are examples.
                </div>
                <div className={styles.examples}>
                  {examples.map((example) => (
                    <button
                      key={example.category}
                      type="button"
                      onClick={() => {
                        setCategory(example.category);
                        setExampleHint(example.hint);
                        descriptionField.current?.focus();
                      }}
                    >
                      {example.label}
                      <span aria-hidden="true"> &#8599;</span>
                    </button>
                  ))}
                </div>
                <p
                  id="nook-example-hint"
                  className={styles.hint}
                  aria-live="polite"
                >
                  {exampleHint ||
                    "Examples offer a prompt, not a finding about your home."}
                </p>
                <fieldset className={styles.categoryGroup}>
                  <legend>Which part of home?</legend>
                  <div className={styles.choices}>
                    {CATEGORIES.map((value) => (
                      <label className={styles.choice} key={value}>
                        <input
                          type="radio"
                          name="nook-category"
                          checked={category === value}
                          value={value}
                          onChange={() => setCategory(value)}
                        />
                        <span>{CATEGORY_LABELS[value]}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {dangerInText && <SafetyNotice />}
                {error && (
                  <p className={styles.error} role="alert">
                    {error}
                  </p>
                )}
                <button className={styles.primary} type="submit">
                  Continue <span aria-hidden="true">&rarr;</span>
                </button>
                <p className={styles.small}>Nothing is sent at this step.</p>
              </form>
            </div>
          )}

          {screen === "context" && (
            <section className={styles.flow}>
              <button
                className={styles.textButton}
                type="button"
                disabled={pending}
                onClick={editQuestion}
              >
                &larr; Edit what changed
              </button>
              <p className={styles.eyebrow}>02 / A little context</p>
              <h1 ref={heading} tabIndex={-1}>
                Before we suggest
                <br />
                <em>anything.</em>
              </h1>
              <p className={styles.description}>{description}</p>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void submitGuide();
                }}
                aria-busy={pending}
              >
                <fieldset className={styles.formFields} disabled={pending}>
                  {groups.map((group, index) => (
                    <fieldset className={styles.contextGroup} key={group.key}>
                      <legend>
                        <span className={styles.groupIndex}>0{index + 1}</span>
                        {group.title}
                      </legend>
                      {group.key === "safety" && (
                        <p className={styles.small} id="nook-safety-help">
                          Examples: gas, smoke, sparks, water near electricity,
                          or flooding. Choose an answer; we will not assume it
                          is safe.
                        </p>
                      )}
                      <div className={styles.choices}>
                        {group.options.map(([value, label]) => (
                          <label className={styles.choice} key={value}>
                            <input
                              type="radio"
                              name={`nook-${group.key}`}
                              value={value}
                              checked={answers[group.key] === value}
                              required
                              aria-describedby={
                                group.key === "safety"
                                  ? "nook-safety-help"
                                  : undefined
                              }
                              onChange={() => {
                                setAnswers((previous) => ({
                                  ...previous,
                                  [group.key]: value,
                                }));
                                setConsent(false);
                              }}
                            />
                            <span>{label}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  ))}
                  {safetyStop && <SafetyNotice />}
                  <label className={styles.consent}>
                    <input
                      type="checkbox"
                      checked={consent}
                      required
                      onChange={(event) => setConsent(event.target.checked)}
                    />
                    <span>
                      {safetyStop
                        ? "I understand this is general safety guidance, not a safety assessment. No information will be sent to Google."
                        : "I have removed personal details. I agree to send my description and answers to Google through this prototype for guidance."}
                    </span>
                  </label>
                  <p className={styles.small}>
                    {safetyStop
                      ? "A safety concern is flagged. The next step will use local safety guidance only; nothing will be sent."
                      : "Your description is not automatically anonymised. Please edit out personal details before continuing."}
                  </p>
                </fieldset>
                {error && (
                  <p className={styles.error} role="alert">
                    {error}
                  </p>
                )}
                <div className={styles.submitRow}>
                  <button
                    className={styles.primary}
                    type="submit"
                    disabled={pending}
                  >
                    {pending
                      ? "Considering your next step..."
                      : "Find my next step"}
                    <span aria-hidden="true">&rarr;</span>
                  </button>
                </div>
                {pending && (
                  <p className={styles.loading} role="status">
                    Waiting for the guide. This can take a little while. No
                    booking or purchase is being made.
                  </p>
                )}
              </form>
            </section>
          )}

          {screen === "result" && response?.kind === "clarification" && (
            <section className={styles.flow} aria-busy={pending}>
              <p className={styles.eyebrow}>One detail, not a conversation</p>
              <h1 ref={heading} tabIndex={-1}>
                Let&apos;s not <em>guess.</em>
              </h1>
              <p className={styles.lede}>{response.question}</p>
              {clarifications < 2 ? (
                <>
                  <p className={styles.description}>
                    Choose the closest area to retry with the answers and
                    consent you already gave.
                  </p>
                  <div className={styles.choices}>
                    {CATEGORIES.filter((value) => value !== "unsure").map(
                      (value) => (
                        <button
                          className={styles.secondary}
                          type="button"
                          key={value}
                          disabled={pending}
                          onClick={() => void submitGuide(value)}
                        >
                          {CATEGORY_LABELS[value]}
                        </button>
                      ),
                    )}
                  </div>
                </>
              ) : (
                <p className={styles.description}>
                  We still do not have enough detail for a useful suggestion.
                  Edit your question, or ask a qualified professional rather
                  than investigating equipment yourself.
                </p>
              )}
              {pending && (
                <p role="status" className={styles.loading}>
                  Checking the category with your original answers. No action is
                  being taken on your behalf.
                </p>
              )}
              {error && (
                <p role="alert" className={styles.error}>
                  {error}
                </p>
              )}
              <button
                className={styles.textButton}
                type="button"
                disabled={pending}
                onClick={editQuestion}
              >
                Edit my original question
              </button>
              <Basis response={response} />
            </section>
          )}

          {screen === "result" && decision && (
            <section className={styles.receiptLayout}>
              <article className={styles.receipt}>
                <div className={styles.receiptTop}>
                  <span>nook. / decision receipt</span>
                  <time dateTime={decision.createdAt}>
                    {new Date(decision.createdAt).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </time>
                </div>
                <p className={styles.route}>{routeLabels[decision.route]}</p>
                <h1 ref={heading} tabIndex={-1}>
                  {decision.title}
                </h1>
                {savedView && (
                  <p className={styles.savedBanner}>
                    Saved receipt, not a fresh check. Status:{" "}
                    {notes.find((note) => note.decision.id === decision.id)
                      ?.status || "not saved"}
                    .
                  </p>
                )}
                <section className={styles.receiptSection}>
                  <h2>What you shared</h2>
                  <p>{decision.summary}</p>
                </section>
                <section className={styles.receiptSection}>
                  <h2>Why this next step</h2>
                  <p>{decision.reason}</p>
                </section>
                <section className={styles.receiptSection}>
                  <h2>What to do next</h2>
                  <ol>
                    {decision.steps.map((step, index) => (
                      <li key={index}>{step}</li>
                    ))}
                  </ol>
                </section>
                <section className={styles.receiptSection}>
                  <h2>What not to buy or do</h2>
                  {decision.avoid.length ? (
                    <ul>
                      {decision.avoid.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>No additional exclusions were supplied.</p>
                  )}
                </section>
                <section className={styles.receiptSection}>
                  <h2>What would change this</h2>
                  {decision.watchFor.length ? (
                    <ul>
                      {decision.watchFor.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>
                      {decision.route === "safety"
                        ? "Do not wait for a check-in. Follow the safety guidance above."
                        : "No additional change conditions were supplied. This is not a guarantee of safety."}
                    </p>
                  )}
                </section>
                {decision.route === "professional" && (
                  <section className={styles.provider}>
                    <h2>You choose who helps</h2>
                    <p>
                      Your existing provider or a qualified local professional
                      is also an option.
                    </p>
                    <a
                      href="https://www.urbancompany.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      referrerPolicy="no-referrer"
                    >
                      Explore Urban Company yourself &#8599;
                    </a>
                    <p className={styles.small}>
                      Opens a new tab. Availability and suitability are not
                      verified. No booking has been performed.
                    </p>
                  </section>
                )}
                {decision.route === "follow_up" && (
                  <p className={styles.provider}>
                    Contact your original provider through your usual channel.
                    Nothing has been sent, and coverage or eligibility has not
                    been confirmed.
                  </p>
                )}
                <Basis response={decision} />
                <details className={styles.disclosure}>
                  <summary>
                    {decision.route === "professional" ||
                    decision.route === "follow_up"
                      ? "Your provider brief"
                      : "Your original description"}
                  </summary>
                  <p className={styles.brief}>{decision.brief}</p>
                </details>
                <p className={styles.receiptFoot}>
                  General guidance, not a diagnosis. No service booked or
                  provider contacted.
                </p>
              </article>
              <aside
                className={styles.receiptActions}
                aria-label="Receipt actions"
              >
                <p className={styles.eyebrow}>Keep the useful part</p>
                <h2>
                  A note.
                  <br />
                  Not another task.
                </h2>
                {(decision.route === "professional" ||
                  decision.route === "follow_up") && (
                  <button
                    className={styles.primary}
                    type="button"
                    disabled={copying}
                    onClick={() => void copyBrief(decision)}
                  >
                    {copying ? "Copying..." : "Copy provider brief"}
                  </button>
                )}
                <button
                  className={
                    decision.route === "professional" ||
                    decision.route === "follow_up"
                      ? styles.secondary
                      : styles.primary
                  }
                  type="button"
                  onClick={() => downloadReceipt(decision)}
                >
                  Download receipt
                </button>
                <button
                  className={styles.secondary}
                  type="button"
                  onClick={() => saveDecision(decision)}
                >
                  Save on this device
                </button>
                <p className={styles.small}>
                  Saving stores this receipt, including your description, in
                  this browser. No account or backend notes. Up to 10 notes;
                  anyone using this browser may see them.
                </p>
                {actionMessage && (
                  <p className={styles.feedback} role="status">
                    {actionMessage}
                  </p>
                )}
                {(actionError || storageError) && (
                  <p className={styles.error} role="alert">
                    {actionError || storageError}
                  </p>
                )}
                {!savedView && (
                  <button
                    className={styles.textButton}
                    type="button"
                    onClick={editQuestion}
                  >
                    Edit my answers
                  </button>
                )}
                <button
                  className={styles.textButton}
                  type="button"
                  onClick={startNew}
                >
                  Start a new check
                </button>
              </aside>
            </section>
          )}

          {screen === "notes" && (
            <section className={styles.flow}>
              <button
                className={styles.textButton}
                type="button"
                onClick={() => {
                  setActionMessage("");
                  setScreen(returnScreen.current);
                }}
              >
                &larr; Back to my check
              </button>
              <p className={styles.eyebrow}>Only on this device</p>
              <h1 ref={heading} tabIndex={-1}>
                My <em>notes.</em>
              </h1>
              <p className={styles.lede}>
                Receipts you chose to keep. No account, background checks, or
                reminders.
              </p>
              {storageError && (
                <p className={styles.error} role="alert">
                  {storageError}
                </p>
              )}
              {actionMessage && (
                <p className={styles.feedback} role="status">
                  {actionMessage}
                </p>
              )}
              {!notes.length && !storageError && (
                <div className={styles.empty}>
                  <h2>Nothing saved. Nothing assumed.</h2>
                  <p>
                    A receipt appears here only when you choose &ldquo;Save on
                    this device&rdquo;.
                  </p>
                </div>
              )}
              <ul className={styles.notesList}>
                {notes.map((note) => (
                  <li key={note.decision.id}>
                    <div className={styles.noteMeta}>
                      <time dateTime={note.savedAt}>
                        Saved{" "}
                        {new Date(note.savedAt).toLocaleDateString("en-GB")}
                      </time>
                      <span>
                        {note.status === "resolved" ? "Resolved" : "Open"}
                      </span>
                    </div>
                    <h2>{note.decision.title}</h2>
                    <div className={styles.noteActions}>
                      <button
                        className={styles.textButton}
                        type="button"
                        onClick={() => {
                          setResponse(note.decision);
                          setSavedView(true);
                          setActionMessage("");
                          setActionError("");
                          setStorageError("");
                          setScreen("result");
                        }}
                      >
                        Open receipt
                      </button>
                      {note.status === "open" && (
                        <button
                          className={styles.textButton}
                          type="button"
                          onClick={() =>
                            updateNotes(
                              (existing) =>
                                existing.map((item) =>
                                  item.decision.id === note.decision.id
                                    ? { ...item, status: "resolved" }
                                    : item,
                                ),
                              "Marked resolved. The original decision is unchanged.",
                            )
                          }
                        >
                          Mark resolved
                        </button>
                      )}
                      <button
                        className={styles.textButton}
                        type="button"
                        onClick={() => setRemoveId(note.decision.id)}
                      >
                        Remove
                      </button>
                    </div>
                    {removeId === note.decision.id && (
                      <div
                        className={styles.confirm}
                        role="group"
                        aria-label="Confirm note removal"
                      >
                        <p>
                          Remove this receipt from this browser? This cannot be
                          undone.
                        </p>
                        <button
                          className={styles.secondary}
                          type="button"
                          onClick={() =>
                            updateNotes(
                              (existing) =>
                                existing.filter(
                                  (item) =>
                                    item.decision.id !== note.decision.id,
                                ),
                              "Receipt removed from this device.",
                            )
                          }
                        >
                          Yes, remove
                        </button>
                        <button
                          className={styles.textButton}
                          type="button"
                          onClick={() => setRemoveId(null)}
                        >
                          Keep note
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              <p className={styles.small}>
                Saved receipts are snapshots, not live advice. We do not retain
                the full input needed to reanalyse them. A new check starts
                empty.
              </p>
              <button
                className={styles.primary}
                type="button"
                onClick={startNew}
              >
                Start a new check <span aria-hidden="true">&rarr;</span>
              </button>
            </section>
          )}
        </main>

        <footer className={styles.footer}>
          <p>
            Independent prototype. Built from a product hypothesis, not
            validated customer research.
          </p>
          <details className={styles.safetyDetails}>
            <summary>Not a diagnosis or an emergency tool</summary>
            <p>
              Gas, smoke, sparks, water near electricity or flooding may need
              urgent help. In immediate danger, move to safety and contact
              emergency services. In India, call <strong>112</strong>. Do not
              wait for this guide.
            </p>
          </details>
        </footer>
      </div>
    </div>
  );
}
