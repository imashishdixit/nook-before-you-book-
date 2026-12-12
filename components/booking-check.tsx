"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileText,
  LoaderCircle,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import {
  bookingInputSchema,
  buildCheckResult,
  CHECK_LABELS,
  checkEventSchema,
  checkReceipt,
  checkResultSchema,
  containsContactDetails,
  hasBookingSafetyConcern,
  MAX_OFFERS,
  prepareQuestionsResult,
  providerBrief,
  questionsForCheck,
  savedCheckSchema,
  STATUS_LABELS,
  STATUS_NOTES,
  type BookingInput,
  type CheckProgress,
  type CheckResult,
  type OfferInput,
  type SavedCheck,
} from "@/lib/booking-check";
import styles from "./booking-check.module.css";
import { PrototypeBrand } from "./prototype-brand";

type Screen = "job" | "offer" | "result" | "saved";
const STORAGE_KEY = "nook-fit-v2";
const VERDICT_STYLE = {
  go: "verdictGo",
  ask: "verdictAsk",
  avoid: "verdictAvoid",
  gather: "verdictGather",
  safety: "verdictAvoid",
  clarify: "verdictGather",
} as const;
const VERDICT_LABEL = {
  go: "Looks like a fit",
  ask: "Ask first",
  avoid: "Don't book as written",
  gather: "Get a quote first",
  safety: "Safety first",
  clarify: "Tell us more",
} as const;
const OFFER_VERDICT = {
  fits: "Fits",
  ask: "Ask first",
  mismatch: "Conflicts",
  failed: "Not checked",
} as const;

function readSaved(): SavedCheck[] {
  const text = localStorage.getItem(STORAGE_KEY);
  if (!text) return [];
  const parsed = z.array(savedCheckSchema).max(10).safeParse(JSON.parse(text));
  if (!parsed.success)
    throw new Error(
      "Saved checks could not be read. Existing data has not been changed.",
    );
  return parsed.data;
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const newOffer = (index: number): OfferInput => ({
  label: `Option ${String.fromCharCode(65 + index)}`,
  kind: "written",
  text: "",
});

export default function BookingCheck() {
  const [screen, setScreen] = useState<Screen>("job");
  const [job, setJob] = useState("");
  const [priorities, setPriorities] = useState("");
  const [city, setCity] = useState("");
  const [readiness, setReadiness] =
    useState<BookingInput["readiness"]>("exploring");
  const [owner, setOwner] = useState<BookingInput["decisionOwner"] | "">("");
  const [offers, setOffers] = useState<OfferInput[]>([newOffer(0)]);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<CheckProgress>({
    stage: "reviewing",
    message: "Preparing your input.",
  });
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [draftMessage, setDraftMessage] = useState("");
  const [saved, setSaved] = useState<SavedCheck[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const request = useRef<AbortController | null>(null);
  const active = useRef(false);
  const generation = useRef(0);
  const returnScreen = useRef<Screen>("job");
  const currentResultId = useRef<string | null>(null);

  useEffect(() => {
    currentResultId.current = result?.id || null;
    heading.current?.focus();
  }, [screen, result]);
  useEffect(() => {
    setDraftMessage(result ? providerBrief(result) : "");
  }, [result]);
  useEffect(
    () => () => {
      generation.current++;
      request.current?.abort();
    },
    [],
  );
  useEffect(() => {
    if (!busy) return;
    const started = Date.now();
    setElapsed(0);
    const timer = window.setInterval(
      () => setElapsed(Math.floor((Date.now() - started) / 1000)),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [busy]);

  const safetyConcern = hasBookingSafetyConcern({ job, priorities });
  const filledOffers = offers.filter((offer) => offer.text.trim());
  const changeInput =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setConsent(false);
    };

  function reset() {
    if (active.current) return;
    if (
      (job || result) &&
      !window.confirm(
        "Start a new check? Unsaved input will be cleared. Saved checks stay on this device.",
      )
    )
      return;
    generation.current++;
    setJob("");
    setPriorities("");
    setCity("");
    setReadiness("exploring");
    setOwner("");
    setOffers([newOffer(0)]);
    setConsent(false);
    setResult(null);
    setError("");
    setMessage("");
    setScreen("job");
  }

  function continueToOffer(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (job.trim().length < 15 || !owner) {
      setError("Describe your job and choose who can decide.");
      return;
    }
    setScreen("offer");
  }

  function updateOffer(index: number, patch: Partial<OfferInput>) {
    setOffers((current) =>
      current.map((offer, position) =>
        position === index ? { ...offer, ...patch } : offer,
      ),
    );
    setConsent(false);
  }

  async function runCheck(event: FormEvent, withOffers = true) {
    event.preventDefault();
    if (active.current) return;
    setError("");
    setMessage("");
    const parsed = bookingInputSchema.safeParse({
      job,
      priorities,
      city,
      readiness,
      decisionOwner: owner,
      offers: withOffers
        ? filledOffers.map((offer) => ({
            ...offer,
            label: offer.label.trim() || "Option",
          }))
        : [],
      consent: withOffers ? consent : false,
    });
    if (!parsed.success) {
      setError(parsed.error.issues.map((issue) => issue.message).join(" "));
      return;
    }
    if (safetyConcern) {
      setResult(
        buildCheckResult(
          parsed.data,
          "safety",
          [],
          [
            {
              tool: "safety_check",
              selectedBy: "policy",
              detail: "Safety guidance shown locally; nothing was sent.",
            },
          ],
          null,
        ),
      );
      setScreen("result");
      return;
    }
    if (
      containsContactDetails(
        [
          parsed.data.job,
          parsed.data.priorities,
          parsed.data.city,
          ...parsed.data.offers.map((offer) => offer.text),
        ].join("\n"),
      )
    ) {
      setError("Remove phone numbers and email addresses before continuing.");
      return;
    }
    if (!parsed.data.offers.length) {
      setResult(prepareQuestionsResult(parsed.data));
      setScreen("result");
      return;
    }

    active.current = true;
    setBusy(true);
    setProgress({
      stage: "reviewing",
      message: "Sending your offer details for analysis.",
    });
    const token = ++generation.current;
    const controller = new AbortController();
    request.current = controller;
    const timer = window.setTimeout(() => controller.abort(), 115000);
    try {
      const response = await fetch("/api/booking-check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/x-ndjson",
        },
        body: JSON.stringify(parsed.data),
        signal: controller.signal,
      });
      let nextResult: CheckResult | undefined;
      if (
        response.headers.get("content-type")?.includes("application/x-ndjson")
      ) {
        const reader = response.body?.getReader();
        if (!reader)
          throw new Error(
            "The response was unavailable. Your input is unchanged.",
          );
        const decoder = new TextDecoder();
        let buffer = "";
        const processLine = (line: string) => {
          if (!line.trim()) return;
          const event = checkEventSchema.safeParse(JSON.parse(line));
          if (!event.success)
            throw new Error(
              "The response could not be displayed safely. Your input is unchanged.",
            );
          if (event.data.type === "error") throw new Error(event.data.error);
          if (event.data.type === "result") nextResult = event.data.result;
          if (event.data.type === "progress" && token === generation.current)
            setProgress(event.data.progress);
        };
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              buffer += decoder.decode();
              if (buffer.trim()) processLine(buffer);
              break;
            }
            buffer += decoder.decode(value, { stream: true });
            if (buffer.length > 300000)
              throw new Error("The response was too large.");
            let newline: number;
            while ((newline = buffer.indexOf("\n")) >= 0) {
              processLine(buffer.slice(0, newline));
              buffer = buffer.slice(newline + 1);
            }
          }
        } catch (cause) {
          await reader.cancel().catch(() => {});
          throw cause;
        } finally {
          reader.releaseLock();
        }
      } else {
        const body = await response.json();
        if (!response.ok)
          throw new Error(
            typeof body.error === "string"
              ? body.error
              : "The check could not be completed.",
          );
        const checked = checkResultSchema.safeParse(body);
        if (!checked.success)
          throw new Error(
            "The response could not be displayed safely. Your input is unchanged.",
          );
        nextResult = checked.data;
      }
      if (token !== generation.current) return;
      if (!nextResult)
        throw new Error(
          "The connection ended before a result arrived. Your input is unchanged.",
        );
      setResult(nextResult);
      setScreen("result");
    } catch (cause) {
      if (token === generation.current)
        setError(
          controller.signal.aborted
            ? "The check took too long. Your input is still here; please try again."
            : cause instanceof Error
              ? cause.message
              : "The check failed. Please try again.",
        );
    } finally {
      window.clearTimeout(timer);
      if (token === generation.current) {
        active.current = false;
        setBusy(false);
        request.current = null;
      }
    }
  }

  async function copyBrief() {
    if (!result) return;
    const id = result.id;
    setError("");
    setMessage("");
    try {
      await navigator.clipboard.writeText(draftMessage);
      if (currentResultId.current === id)
        setMessage(
          "Message copied. Paste it wherever you talk to the provider — we don't send anything.",
        );
    } catch {
      setError(
        "Clipboard access was blocked. Open the message below and copy it manually.",
      );
    }
  }

  function saveCheck() {
    if (!result) return;
    setError("");
    setMessage("");
    try {
      const existing = readSaved();
      if (existing.some((item) => item.result.id === result.id)) {
        setMessage("Already saved on this device.");
        return;
      }
      if (existing.length >= 10)
        throw new Error(
          "This device already has 10 saved checks. Remove one first.",
        );
      const next = [{ result, savedAt: new Date().toISOString() }, ...existing];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSaved(next);
      setMessage("Saved in this browser only.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save.");
    }
  }

  function openSaved() {
    if (active.current) return;
    setError("");
    setMessage("");
    try {
      setSaved(readSaved());
    } catch {
      setSaved([]);
      setError("Saved checks could not be read.");
    }
    if (screen !== "saved") returnScreen.current = screen;
    setScreen("saved");
  }

  function openCheck(item: SavedCheck) {
    const check = item.result;
    setJob(check.job);
    setPriorities(check.priorities);
    setCity(check.city);
    setReadiness(check.readiness);
    setOwner(check.decisionOwner);
    setOffers(
      check.offers.length
        ? check.offers.map(({ label, kind, text }) => ({ label, kind, text }))
        : [newOffer(0)],
    );
    setConsent(false);
    setResult(check);
    setError("");
    setMessage(
      "Saved snapshot. Prices and terms may have changed since — reconfirm before booking.",
    );
    setScreen("result");
  }

  function removeCheck(id: string) {
    if (!window.confirm("Remove this saved check from this browser?")) return;
    try {
      const next = readSaved().filter((item) => item.result.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSaved(next);
      setError("");
      setMessage("Removed.");
    } catch {
      setError("Could not remove the check.");
    }
  }

  const recommendation = result?.recommendation;
  const questions = result ? questionsForCheck(result) : [];
  const checkedOffers =
    result?.offers.filter((offer) => offer.status === "checked") || [];
  const comparisonDimensions = [
    ...new Set(
      checkedOffers.flatMap((offer) => offer.rows.map((row) => row.dimension)),
    ),
  ];

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <button
            className={styles.brand}
            type="button"
            onClick={reset}
            disabled={busy}
            aria-label="Start a new booking check"
          >
            <PrototypeBrand />
          </button>
          <span className={styles.tagline}>Nook / Before you book.</span>
          <nav aria-label="Workspace">
            <a href="/research" target="_blank" rel="noopener noreferrer">
              Research <span className={styles.srOnly}>(new tab)</span>
            </a>
            <button
              className={styles.secondary}
              onClick={openSaved}
              disabled={busy}
            >
              Saved checks
            </button>
          </nav>
        </header>
        <div className={styles.stepbar}>
          <span>
            {screen === "saved"
              ? "YOUR SAVED CHECKS"
              : screen === "job"
                ? "01 / YOUR JOB"
                : screen === "offer"
                  ? "02 / WHAT YOU'VE BEEN OFFERED"
                  : "03 / YOUR RECOMMENDATION"}
          </span>
          <details>
            <summary>
              How this works <ChevronDown size={13} />
            </summary>
            <p>
              Describe your job, then paste one to three offers you're
              considering — a listing, a quote, or what someone told you. We
              check each against your needs and recommend what to do. Nothing is
              booked or sent for you.
            </p>
          </details>
        </div>

        <main className={styles.main}>
          {screen === "job" && (
            <div className={styles.intro}>
              <section className={styles.hero}>
                <p className={styles.eyebrow}>LESS GUESSING. NO PRESSURE.</p>
                <h1 ref={heading} tabIndex={-1}>
                  Know what you’re
                  <br />
                  <em>agreeing to.</em>
                </h1>
                <p className={styles.lede}>
                  Paste the offers you’re considering. We’ll tell you which fits
                  your job, what to confirm, and what to ask.
                </p>
                <div className={styles.promise}>
                  <span>Compare.</span>
                  <span>Decide.</span>
                  <span>Ask.</span>
                  <p>
                    Works with listings, quotes, or what a provider told you.
                    <br />
                    It doesn’t search providers or show live slots.
                  </p>
                </div>
              </section>
              <form className={styles.formSheet} onSubmit={continueToOffer}>
                <label htmlFor="fit-job" className={styles.mainLabel}>
                  What do you need done?
                </label>
                <p className={styles.small}>
                  In your own words. No names, addresses or phone numbers.
                </p>
                <textarea
                  id="fit-job"
                  value={job}
                  onChange={(event) => changeInput(setJob)(event.target.value)}
                  required
                  minLength={15}
                  maxLength={1400}
                  rows={3}
                  placeholder="e.g. Clean only my balcony floor and grills, not the whole flat."
                />
                <label htmlFor="fit-priorities">
                  What matters to you? <span>Optional but useful</span>
                </label>
                <textarea
                  id="fit-priorities"
                  value={priorities}
                  onChange={(event) =>
                    changeInput(setPriorities)(event.target.value)
                  }
                  maxLength={600}
                  rows={2}
                  placeholder="e.g. Weekend morning, materials included, fixed price, toddler at home"
                />
                <div className={styles.formRow}>
                  <label>
                    When?
                    <select
                      value={readiness}
                      onChange={(event) =>
                        changeInput(setReadiness)(
                          event.target.value as BookingInput["readiness"],
                        )
                      }
                    >
                      <option value="exploring">Just exploring</option>
                      <option value="soon">I'd like it done soon</option>
                      <option value="later">Later, not now</option>
                    </select>
                  </label>
                  <label>
                    Who decides?
                    <select
                      required
                      value={owner}
                      onChange={(event) =>
                        changeInput(setOwner)(
                          event.target.value as BookingInput["decisionOwner"],
                        )
                      }
                    >
                      <option value="" disabled>
                        Choose...
                      </option>
                      <option value="me">I can decide</option>
                      <option value="shared">We decide together</option>
                      <option value="someone_else">Someone else decides</option>
                      <option value="unsure">I'm not sure</option>
                    </select>
                  </label>
                </div>
                <label htmlFor="fit-city">
                  City <span>Optional</span>
                </label>
                <input
                  id="fit-city"
                  value={city}
                  onChange={(event) => changeInput(setCity)(event.target.value)}
                  maxLength={80}
                  placeholder="e.g. Pune"
                />
                {safetyConcern && (
                  <div className={styles.warning} role="alert">
                    This may involve immediate danger. If so, move to safety and
                    contact emergency services — in India, 112. Don't wait for a
                    booking check.
                  </div>
                )}
                {error && (
                  <p className={styles.error} role="alert">
                    {error}
                  </p>
                )}
                <button className={styles.primary} type="submit">
                  Continue <ArrowRight size={18} />
                </button>
                <p className={styles.smallCenter}>
                  Nothing is sent at this step.
                </p>
              </form>
            </div>
          )}

          {screen === "offer" && (
            <section className={styles.flow}>
              <button
                className={styles.textButton}
                disabled={busy}
                onClick={() => {
                  setScreen("job");
                  setError("");
                }}
              >
                <ArrowLeft size={15} /> Edit your job
              </button>
              <h1 ref={heading} tabIndex={-1}>
                What have you
                <br />
                <em>been offered?</em>
              </h1>
              <p className={styles.jobSummary}>
                {job}
                {priorities && (
                  <>
                    <br />
                    <span>Matters: {priorities}</span>
                  </>
                )}
              </p>
              <form onSubmit={(event) => void runCheck(event)} aria-busy={busy}>
                <fieldset disabled={busy} className={styles.fields}>
                  <legend>
                    Paste each option you're considering. Add up to {MAX_OFFERS}{" "}
                    to compare them.
                  </legend>
                  {offers.map((offer, index) => (
                    <div key={index} className={styles.offerCard}>
                      <div className={styles.offerHead}>
                        <input
                          aria-label={`Name for option ${index + 1}`}
                          className={styles.offerName}
                          value={offer.label}
                          maxLength={40}
                          onChange={(event) =>
                            updateOffer(index, { label: event.target.value })
                          }
                        />
                        <select
                          aria-label={`Source for ${offer.label}`}
                          value={offer.kind}
                          onChange={(event) =>
                            updateOffer(index, {
                              kind: event.target.value as OfferInput["kind"],
                            })
                          }
                        >
                          <option value="written">Listing or quote</option>
                          <option value="recalled">What I was told</option>
                        </select>
                        {offers.length > 1 && (
                          <button
                            type="button"
                            className={styles.iconButton}
                            aria-label={`Remove ${offer.label}`}
                            onClick={() => {
                              setOffers(
                                offers.filter(
                                  (_, position) => position !== index,
                                ),
                              );
                              setConsent(false);
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                      <textarea
                        aria-label={`Details for ${offer.label}`}
                        value={offer.text}
                        maxLength={7000}
                        rows={5}
                        onChange={(event) =>
                          updateOffer(index, { text: event.target.value })
                        }
                        placeholder={
                          offer.kind === "written"
                            ? "Paste the listing or quote: what's included, price, timing, extras..."
                            : "What were you told? e.g. Rs 399 per window, hardware not included, weekday visits only"
                        }
                      />
                    </div>
                  ))}
                  {offers.length < MAX_OFFERS && (
                    <button
                      type="button"
                      className={styles.secondary}
                      onClick={() => {
                        setOffers([...offers, newOffer(offers.length)]);
                        setConsent(false);
                      }}
                    >
                      <Plus size={16} /> Add another option to compare
                    </button>
                  )}
                  <p className={styles.small}>
                    Tip: add a local provider’s quote as well to see which fits
                    better. We don’t open links or verify what’s written.
                  </p>
                  {filledOffers.length > 0 && !safetyConcern && (
                    <label className={styles.consent}>
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(event) => setConsent(event.target.checked)}
                      />
                      <span>
                        I can share this text, have removed personal details,
                        and agree to send it to Google’s Gemini for this check.
                      </span>
                    </label>
                  )}
                </fieldset>
                {error && (
                  <p className={styles.error} role="alert">
                    {error}
                  </p>
                )}
                <div className={styles.submitRow}>
                  <button
                    type="submit"
                    className={styles.primary}
                    disabled={busy || (!filledOffers.length && !safetyConcern)}
                  >
                    {busy ? (
                      <LoaderCircle className={styles.spin} size={18} />
                    ) : (
                      <ShieldCheck size={18} />
                    )}
                    {busy
                      ? "Checking..."
                      : safetyConcern
                        ? "Read safety guidance"
                        : filledOffers.length > 1
                          ? `Compare ${filledOffers.length} options`
                          : "Check this offer"}
                  </button>
                  {!busy && !safetyConcern && (
                    <button
                      type="button"
                      className={styles.textButton}
                      onClick={(event) =>
                        void runCheck(event as unknown as FormEvent, false)
                      }
                    >
                      I don’t have an offer yet — help me ask for one
                    </button>
                  )}
                </div>
                {busy && (
                  <div className={styles.progressPanel}>
                    <ol aria-label="Analysis stages">
                      {["Receive", "Compare", "Recommend"].map(
                        (label, index) => {
                          const current =
                            progress.stage === "reviewing"
                              ? 0
                              : progress.stage === "verifying"
                                ? 2
                                : 1;
                          return (
                            <li
                              key={label}
                              aria-current={
                                index === current ? "step" : undefined
                              }
                              className={
                                index < current
                                  ? styles.progressDone
                                  : index === current
                                    ? styles.progressActive
                                    : ""
                              }
                            >
                              {index < current ? (
                                <Check size={15} />
                              ) : (
                                <span>{index + 1}</span>
                              )}
                              {label}
                            </li>
                          );
                        },
                      )}
                    </ol>
                    <p role="status">
                      {progress.message}{" "}
                      <span aria-hidden="true">{elapsed}s</span>
                    </p>
                    {filledOffers.length > 1 && (
                      <p className={styles.small}>
                        Each option is checked one at a time, so{" "}
                        {filledOffers.length} options usually take{" "}
                        {filledOffers.length * 5}–{filledOffers.length * 10}{" "}
                        seconds.
                      </p>
                    )}
                  </div>
                )}
              </form>
            </section>
          )}

          {screen === "result" && result && recommendation && (
            <section>
              <div
                className={`${styles.verdict} ${styles[VERDICT_STYLE[recommendation.verdict]]}`}
              >
                <span className={styles.verdictTag}>
                  {VERDICT_LABEL[recommendation.verdict]}
                </span>
                <h1 ref={heading} tabIndex={-1}>
                  {recommendation.headline}
                </h1>
                <p className={styles.verdictReason}>{recommendation.reason}</p>
                {recommendation.notes.map((note) => (
                  <p key={note} className={styles.verdictNote}>
                    {note}
                  </p>
                ))}
              </div>

              {recommendation.verdict !== "safety" &&
                recommendation.verdict !== "clarify" && (
                  <div className={styles.decision}>
                    {recommendation.conditions.length > 0 && (
                      <div className={styles.decisionBlock}>
                        <h2>
                          {recommendation.verdict === "go"
                            ? "Before you pay"
                            : "Book only if they confirm"}
                        </h2>
                        <ul className={styles.checklist}>
                          {recommendation.conditions.map((item) => (
                            <li key={item}>
                              <Check size={16} />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div className={styles.decisionBlock}>
                      <h2>Your options</h2>
                      <ol className={styles.optionList}>
                        {recommendation.options.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}

              {recommendation.verdict !== "safety" &&
                recommendation.verdict !== "clarify" && (
                  <div className={styles.messageBox}>
                    <div className={styles.messageHead}>
                      <div>
                        <p className={styles.eyebrow}>
                          READY TO SEND · YOU CAN EDIT IT
                        </p>
                        <h2>
                          {recommendation.verdict === "go"
                            ? `Confirm with ${recommendation.bestOffer || "the provider"} before booking`
                            : `Your message to ${recommendation.bestOffer || "the provider"}`}
                        </h2>
                      </div>
                      <button
                        className={styles.primary}
                        onClick={() => void copyBrief()}
                      >
                        <Copy size={16} /> Copy message
                      </button>
                    </div>
                    <textarea
                      aria-label="Message to the provider"
                      className={styles.messageText}
                      value={draftMessage}
                      onChange={(event) => setDraftMessage(event.target.value)}
                      rows={Math.min(14, draftMessage.split("\n").length + 1)}
                    />
                    <p className={styles.small}>
                      Edit anything, then send it however you normally contact
                      them. Paste their reply back here to check again.
                    </p>
                  </div>
                )}

              {checkedOffers.length > 1 && (
                <div className={styles.compare}>
                  <h2>Side by side</h2>
                  <div className={styles.tableWrap}>
                    <table>
                      <thead>
                        <tr>
                          <th scope="col">What you need</th>
                          {checkedOffers.map((offer) => (
                            <th scope="col" key={offer.label}>
                              {offer.label}
                              {recommendation.bestOffer === offer.label && (
                                <span className={styles.bestBadge}>
                                  Closer fit
                                </span>
                              )}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {comparisonDimensions.map((dimension) => (
                          <tr key={dimension}>
                            <th scope="row">
                              {CHECK_LABELS[dimension]}
                              {result.required.includes(dimension) && (
                                <span className={styles.requiredMark}>
                                  {" "}
                                  · matters to you
                                </span>
                              )}
                            </th>
                            {checkedOffers.map((offer) => {
                              const row = offer.rows.find(
                                (item) => item.dimension === dimension,
                              );
                              return (
                                <td key={offer.label}>
                                  {row ? (
                                    <span
                                      className={`${styles.status} ${styles[row.status]}`}
                                    >
                                      {STATUS_LABELS[row.status]}
                                    </span>
                                  ) : (
                                    "—"
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {result.offers.length > 0 && (
                <div className={styles.evidence}>
                  <h2>
                    {result.offers.length > 1
                      ? "Details for each option"
                      : "What the offer says"}
                  </h2>
                  {result.offers.map((offer) => (
                    <details
                      key={offer.label}
                      className={styles.offerDetail}
                      open={result.offers.length === 1}
                    >
                      <summary>
                        <strong>{offer.label}</strong>
                        <span
                          className={`${styles.offerVerdict} ${styles[`offer_${offer.verdict}`]}`}
                        >
                          {OFFER_VERDICT[offer.verdict]}
                        </span>
                        <span className={styles.small}>
                          {offer.kind === "recalled"
                            ? "Your recollection"
                            : "Text you supplied"}
                        </span>
                        <ChevronDown size={14} />
                      </summary>
                      {offer.status === "failed" ? (
                        <p className={styles.error}>{offer.error}</p>
                      ) : (
                        <div className={styles.rows}>
                          {offer.rows.map((row) => (
                            <article
                              className={styles.checkRow}
                              key={row.dimension}
                            >
                              <div className={styles.rowTop}>
                                <h3>{CHECK_LABELS[row.dimension]}</h3>
                                <span
                                  className={`${styles.status} ${styles[row.status]}`}
                                >
                                  {STATUS_LABELS[row.status]}
                                </span>
                              </div>
                              <p>{row.detail || STATUS_NOTES[row.status]}</p>
                              {row.evidenceQuotes.map((quote) => (
                                <blockquote key={quote}>“{quote}”</blockquote>
                              ))}
                            </article>
                          ))}
                        </div>
                      )}
                    </details>
                  ))}
                  <p className={styles.small}>
                    Based only on the words you supplied. We can’t verify the
                    provider, and our reading can still be wrong.
                  </p>
                </div>
              )}

              {recommendation.verdict === "gather" &&
                !result.offers.length &&
                questions.length > 0 && (
                  <p className={styles.small}>
                    When you get a reply or quote, come back and paste it in to
                    get a recommendation.
                  </p>
                )}

              <div className={styles.resultActions}>
                {recommendation.verdict === "clarify" ? (
                  <button
                    className={styles.primary}
                    onClick={() => setScreen("job")}
                  >
                    Edit my job <ArrowRight size={16} />
                  </button>
                ) : (
                  recommendation.verdict !== "safety" && (
                    <button
                      className={styles.primary}
                      onClick={() => {
                        setScreen("offer");
                        setError("");
                        setMessage("");
                      }}
                    >
                      {result.offers.length
                        ? "Add a reply or another quote"
                        : "Paste an offer"}{" "}
                      <ArrowRight size={16} />
                    </button>
                  )
                )}
                <button className={styles.secondary} onClick={saveCheck}>
                  <Plus size={15} /> Save
                </button>
                <button
                  className={styles.secondary}
                  onClick={() => {
                    try {
                      download(
                        "nook-check.txt",
                        checkReceipt(result),
                        "text/plain",
                      );
                    } catch {
                      setError("The download could not be started.");
                    }
                  }}
                >
                  <Download size={15} /> Download
                </button>
              </div>
              {message && (
                <p role="status" className={styles.feedback}>
                  {message}
                </p>
              )}
              {error && (
                <p role="alert" className={styles.error}>
                  {error}
                </p>
              )}

              <details className={styles.audit}>
                <summary>
                  How this recommendation was made <ChevronDown size={14} />
                </summary>
                <p>
                  Gemini reads each offer and quotes its exact words. Fixed
                  rules then turn those findings into the recommendation — the
                  AI doesn’t decide for you. Model: {result.model || "not used"}
                  . Version {result.version}.
                </p>
                <ol>
                  {result.trace.map((step, index) => (
                    <li key={index}>
                      <strong>{step.tool}</strong> ({step.selectedBy}){" "}
                      <p>{step.detail}</p>
                    </li>
                  ))}
                </ol>
                <button
                  className={styles.textButton}
                  onClick={() =>
                    download(
                      "nook-trace.json",
                      JSON.stringify(result, null, 2),
                      "application/json",
                    )
                  }
                >
                  Download trace <Download size={14} />
                </button>
              </details>
            </section>
          )}

          {screen === "saved" && (
            <section className={styles.flow}>
              <button
                className={styles.textButton}
                onClick={() => {
                  setScreen(returnScreen.current);
                  setError("");
                  setMessage("");
                }}
              >
                <ArrowLeft size={15} /> Back
              </button>
              <h1 ref={heading} tabIndex={-1}>
                Your saved
                <br />
                <em>checks.</em>
              </h1>
              <p className={styles.lede}>
                Stored only in this browser. Not bookings or live quotes.
              </p>
              {message && (
                <p role="status" className={styles.feedback}>
                  {message}
                </p>
              )}
              {error && (
                <p role="alert" className={styles.error}>
                  {error}
                </p>
              )}
              {!saved.length && !error && (
                <div className={styles.empty}>
                  <FileText size={27} />
                  <h2>Nothing saved yet.</h2>
                  <p>Use Save on a result to keep it here.</p>
                </div>
              )}
              <div className={styles.savedList}>
                {saved.map((item) => (
                  <article key={item.result.id}>
                    <time dateTime={item.savedAt}>
                      {new Date(item.savedAt).toLocaleDateString("en-GB")}
                    </time>
                    <h2>{item.result.job}</h2>
                    <p>{item.result.recommendation.headline}</p>
                    <div>
                      <button
                        className={styles.textButton}
                        onClick={() => openCheck(item)}
                      >
                        Open <ArrowRight size={15} />
                      </button>
                      <button
                        className={styles.textButton}
                        onClick={() => removeCheck(item.result.id)}
                      >
                        <X size={15} /> Remove
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </main>
        <footer className={styles.footer}>
          <p>
            Independent prototype informed by customer interviews. Not
            affiliated with Urban Company. Doesn’t book, contact providers, or
            guarantee prices.
          </p>
          <details>
            <summary>
              Limits & privacy <ChevronDown size={13} />
            </summary>
            <p>
              Checks only the text you supply. No scraping, booking, account
              access or messages sent. Text goes to Google’s Gemini only when
              you agree and run a check. Questions without an offer are prepared
              on your device.
            </p>
            <a href="/care" target="_blank" rel="noopener noreferrer">
              Earlier experiment (new tab)
            </a>
          </details>
        </footer>
      </div>
    </div>
  );
}
