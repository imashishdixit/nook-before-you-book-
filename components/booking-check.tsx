"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileText,
  HelpCircle,
  Home,
  LoaderCircle,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  bookingInputSchema,
  buildCheckResult,
  CHECK_LABELS,
  checkReceipt,
  checkEventSchema,
  checkResultSchema,
  containsContactDetails,
  hasBookingSafetyConcern,
  providerBrief,
  prepareQuestionsResult,
  questionsForCheck,
  savedCheckSchema,
  STATUS_LABELS,
  STATUS_NOTES,
  type BookingInput,
  type CheckResult,
  type CheckProgress,
  type SavedCheck,
} from "@/lib/booking-check";
import styles from "./booking-check.module.css";

type Screen = "job" | "offer" | "result" | "saved";
const STORAGE_KEY = "nook-fit-v1";
const sourceLabels = {
  written: "Text supplied by you. Not independently verified.",
  recalled: "Your recollection. Not a verified provider statement.",
  none: "Planning brief only. No provider offer has been analysed or verified.",
};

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

export default function BookingCheck() {
  const [screen, setScreen] = useState<Screen>("job");
  const [job, setJob] = useState("");
  const [priorities, setPriorities] = useState("");
  const [city, setCity] = useState("");
  const [readiness, setReadiness] =
    useState<BookingInput["readiness"]>("exploring");
  const [owner, setOwner] = useState<BookingInput["decisionOwner"] | "">("");
  const [offerKind, setOfferKind] = useState<BookingInput["offerKind"]>("none");
  const [offerText, setOfferText] = useState("");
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
  const [previous, setPrevious] = useState<CheckResult | null>(null);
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
  useEffect(
    () => () => {
      generation.current++;
      request.current?.abort();
    },
    [],
  );
  const safetyConcern = hasBookingSafetyConcern({ job, priorities });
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
    setOfferKind("none");
    setOfferText("");
    setConsent(false);
    setResult(null);
    setPrevious(null);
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

  async function runCheck(event: FormEvent) {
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
      offerKind,
      offerText: offerKind === "none" ? "" : offerText,
      consent,
    });
    if (!parsed.success) {
      setError(parsed.error.issues.map((issue) => issue.message).join(" "));
      return;
    }
    if (safetyConcern) {
      setPrevious(null);
      setResult(
        buildCheckResult(
          parsed.data,
          "safety",
          [],
          [],
          [
            {
              tool: "safety_check",
              selectedBy: "policy",
              detail:
                "Safety guidance shown locally; no request was sent to the server or Gemini.",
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
        `${parsed.data.job}\n${parsed.data.priorities}\n${parsed.data.city}\n${parsed.data.offerText}`,
      )
    ) {
      setError("Remove personal contact details before continuing.");
      return;
    }
    if (parsed.data.offerKind === "none") {
      setPrevious(null);
      setResult(prepareQuestionsResult(parsed.data));
      setScreen("result");
      return;
    }
    active.current = true;
    setBusy(true);
    setProgress({
      stage: "reviewing",
      message: "Sending your supplied offer for analysis.",
    });
    const token = ++generation.current;
    const controller = new AbortController();
    request.current = controller;
    const timer = window.setTimeout(() => controller.abort(), 85000);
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
            "The response stream was unavailable. Your input is unchanged.",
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
            if (buffer.length > 180000)
              throw new Error("The response exceeded the supported size.");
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
      setPrevious(
        result &&
          result.job === parsed.data.job &&
          result.priorities === parsed.data.priorities &&
          result.city === parsed.data.city &&
          result.decisionOwner === parsed.data.decisionOwner &&
          result.readiness === parsed.data.readiness
          ? result
          : null,
      );
      setResult(nextResult);
      setScreen("result");
    } catch (cause) {
      if (token === generation.current)
        setError(
          controller.signal.aborted
            ? "The check took too long. Your input is still here. A request already sent to Gemini may still incur charges."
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

  async function copyQuestions() {
    if (!result) return;
    const id = result.id;
    setError("");
    setMessage("");
    try {
      await navigator.clipboard.writeText(providerBrief(result));
      if (currentResultId.current === id)
        setMessage(
          "Copied. You choose whether and where to share it; nothing was sent.",
        );
    } catch {
      setError(
        "Clipboard access was blocked. You can select the brief text or download your check instead.",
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
        setMessage("This check is already saved on this device.");
        return;
      }
      if (existing.length >= 10)
        throw new Error(
          "This device already has 10 checks. Remove one before saving another.",
        );
      const next = [{ result, savedAt: new Date().toISOString() }, ...existing];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSaved(next);
      setMessage(
        "Saved only in this browser. This is not a booking or a shared record.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not save. Existing checks were not changed.",
      );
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
      setError(
        "Saved checks could not be read. Existing browser data has not been changed.",
      );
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
    setOfferKind(check.sourceKind);
    setOfferText(check.sourceText);
    setConsent(false);
    setResult(check);
    setPrevious(null);
    setError("");
    setMessage(
      "Saved snapshot, not a new or independently verified check. Reconfirm provider details before using it.",
    );
    setScreen("result");
  }

  function removeCheck(id: string) {
    if (
      !window.confirm(
        "Remove this saved check from this browser? This cannot be undone.",
      )
    )
      return;
    try {
      const next = readSaved().filter((item) => item.result.id !== id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSaved(next);
      setError("");
      setMessage("Saved check removed from this browser.");
    } catch {
      setError("Could not remove the check. Existing data was not changed.");
    }
  }

  const questions = result ? questionsForCheck(result) : [];
  const changes =
    result && previous
      ? result.rows.filter(
          (row) =>
            previous.rows.find((old) => old.dimension === row.dimension)
              ?.status !== row.status,
        )
      : [];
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
            <Home size={25} strokeWidth={1.4} />
            nook<span>.</span>
          </button>
          <span className={styles.tagline}>Before you book.</span>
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
              ? "YOUR PRIVATE NOTES"
              : screen === "job"
                ? "01 / YOUR JOB"
                : screen === "offer"
                  ? "02 / THE DETAILS YOU HAVE"
                  : "03 / BEFORE YOU DECIDE"}
          </span>
          <details>
            <summary>
              How this works <ChevronDown size={13} />
            </summary>
            <p>
              Describe your real job and add a listing, quote or recollection if
              you have one. Gemini compares the wording, not the provider.
              Missing terms stay unknown. Nothing is booked, bought or sent on
              your behalf.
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
                  Compare the details you have with the job you need done.
                </p>
                <p className={styles.small}>
                  This is not a provider directory. It does not search packages,
                  show live slots or book services.
                </p>
                <div className={styles.promise}>
                  <span>Scope.</span>
                  <span>Supplies.</span>
                  <span>Your time.</span>
                  <p>
                    See what is stated, what doesn’t fit,
                    <br />
                    and what to ask before committing.
                  </p>
                </div>
              </section>
              <form className={styles.formSheet} onSubmit={continueToOffer}>
                <label htmlFor="fit-job" className={styles.mainLabel}>
                  What do you need done?
                </label>
                <p className={styles.small}>
                  Use your own words. No names, addresses, phone numbers or
                  documents.
                </p>
                <textarea
                  id="fit-job"
                  value={job}
                  onChange={(event) => {
                    setJob(event.target.value);
                    setConsent(false);
                  }}
                  required
                  minLength={15}
                  maxLength={1400}
                  placeholder="For example: clean just the balcony floor and grills, not the whole home."
                  rows={4}
                />
                <label htmlFor="fit-priorities">
                  Anything that matters? <span>Optional</span>
                </label>
                <textarea
                  id="fit-priorities"
                  value={priorities}
                  onChange={(event) => {
                    setPriorities(event.target.value);
                    setConsent(false);
                  }}
                  maxLength={600}
                  rows={2}
                  placeholder="Your timing, who brings materials, things you cannot prepare..."
                />
                <div className={styles.formRow}>
                  <label>
                    When are you thinking?
                    <select
                      value={readiness}
                      onChange={(event) => {
                        setReadiness(
                          event.target.value as BookingInput["readiness"],
                        );
                        setConsent(false);
                      }}
                    >
                      <option value="exploring">Just exploring</option>
                      <option value="soon">I'd like it done soon</option>
                      <option value="later">Later, not now</option>
                    </select>
                  </label>
                  <label>
                    Who can decide?
                    <select
                      required
                      value={owner}
                      onChange={(event) => {
                        setOwner(
                          event.target.value as BookingInput["decisionOwner"],
                        );
                        setConsent(false);
                      }}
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
                  City <span>Optional, not an address</span>
                </label>
                <input
                  id="fit-city"
                  value={city}
                  onChange={(event) => {
                    setCity(event.target.value);
                    setConsent(false);
                  }}
                  maxLength={80}
                  placeholder="For example: Pune"
                />
                <p className={styles.small}>
                  Added to your brief, not used to claim local availability or
                  prices.
                </p>
                {safetyConcern && (
                  <div className={styles.warning} role="alert">
                    This wording may involve immediate danger. Do not wait for a
                    booking check. If there is immediate danger, move to safety
                    and contact emergency services; in India, 112.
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
                <em>been told?</em>
              </h1>
              <p className={styles.jobSummary}>{job}</p>
              <form onSubmit={runCheck} aria-busy={busy}>
                <fieldset disabled={busy} className={styles.fields}>
                  <legend>Choose what you have</legend>
                  <div className={styles.sourceChoices}>
                    {(
                      [
                        [
                          "written",
                          "A listing or quote",
                          "Copy only the relevant text.",
                        ],
                        [
                          "recalled",
                          "A conversation I remember",
                          "We’ll mark it as your recollection.",
                        ],
                        [
                          "none",
                          "No details yet",
                          "Prepare questions instead of guessing.",
                        ],
                      ] as const
                    ).map(([value, title, help]) => (
                      <label key={value} className={styles.sourceChoice}>
                        <input
                          type="radio"
                          name="offer-kind"
                          value={value}
                          checked={offerKind === value}
                          onChange={() => {
                            setOfferKind(value);
                            setConsent(false);
                          }}
                        />
                        <span>
                          <strong>{title}</strong>
                          <small>{help}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                  {offerKind !== "none" ? (
                    <>
                      <label htmlFor="fit-offer">
                        {offerKind === "written"
                          ? "Paste the service or quote text"
                          : "What do you remember being told?"}
                      </label>
                      <textarea
                        id="fit-offer"
                        required
                        minLength={8}
                        maxLength={7000}
                        value={offerText}
                        onChange={(event) => {
                          setOfferText(event.target.value);
                          setConsent(false);
                        }}
                        rows={7}
                        placeholder="Include any scope, exclusions, materials, preparation, timing, fees or follow-up conditions you have. Remove personal details."
                      />
                      <p className={styles.small}>
                        No link fetching, screenshots or account access. A
                        recollection is not treated as a verified provider
                        statement.
                      </p>
                    </>
                  ) : (
                    <div className={styles.noOffer}>
                      <HelpCircle size={23} />
                      <div>
                        <h2>No offer is okay.</h2>
                        <p>
                          Get questions based on your job and priorities,
                          instantly on this device. This does not analyse an
                          offer, estimate a price or find a provider.
                        </p>
                      </div>
                    </div>
                  )}
                  {offerKind !== "none" && (
                    <label className={styles.consent}>
                      <input
                        type="checkbox"
                        required
                        checked={consent}
                        onChange={(event) => setConsent(event.target.checked)}
                      />
                      <span>
                        {safetyConcern
                          ? "I understand this is general safety guidance, not a safety assessment. No information will be sent to Google."
                          : "I can use this text, have removed personal details, and agree to send my job and these details to Google for this check."}
                      </span>
                    </label>
                  )}
                  {offerKind !== "none" && (
                    <p className={styles.small}>
                      Consent stays checked for unchanged input. Editing the
                      text or conditions requires agreement again.
                    </p>
                  )}
                </fieldset>
                {error && (
                  <p className={styles.error} role="alert">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  className={styles.primary}
                  disabled={busy}
                >
                  {busy ? (
                    <LoaderCircle className={styles.spin} size={18} />
                  ) : (
                    <ShieldCheck size={18} />
                  )}
                  {busy
                    ? "Checking the wording..."
                    : safetyConcern
                      ? "Read safety guidance"
                      : offerKind === "none"
                        ? "Prepare my questions"
                        : "Check the fit"}
                </button>
                {busy && (
                  <div className={styles.progressPanel}>
                    <ol aria-label="Analysis stages">
                      {[
                        "Receive input",
                        "Compare wording",
                        "Verify evidence",
                      ].map((label, index) => {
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
                      })}
                    </ol>
                    <p role="status">
                      {progress.message}{" "}
                      <span aria-hidden="true">{elapsed}s elapsed</span>
                    </p>
                    <p className={styles.small}>
                      Stages come from the server, not an estimated completion
                      percentage. No provider is contacted.
                    </p>
                  </div>
                )}
              </form>
            </section>
          )}

          {screen === "result" && result && (
            <section>
              <div className={styles.resultHeading}>
                <div>
                  <p className={styles.eyebrow}>YOUR BOOKING-FIT CHECK</p>
                  <h1 ref={heading} tabIndex={-1}>
                    {result.title}
                  </h1>
                  <p className={styles.lede}>{result.nextStep}</p>
                </div>
                <span className={styles.receiptMark}>
                  <FileText size={35} strokeWidth={1} />
                  <span>
                    A CHECK,
                    <br />
                    NOT A BOOKING.
                  </span>
                </span>
              </div>
              <div className={styles.resultContext}>
                <strong>Your job</strong>
                <p>{result.job}</p>
                {result.priorities && (
                  <>
                    <strong>Your priorities</strong>
                    <p>{result.priorities}</p>
                  </>
                )}
                {result.city && (
                  <p>
                    City: {result.city}. Local availability has not been
                    checked.
                  </p>
                )}
              </div>
              <div className={styles.sourceBanner}>
                <ShieldCheck size={18} />
                <p>
                  {sourceLabels[result.sourceKind]}{" "}
                  {result.route !== "questions" && (
                    <strong>
                      Quotes can be checked; interpretation can still be wrong.
                    </strong>
                  )}
                </p>
              </div>
              {result.route === "safety" ? (
                <div className={styles.warning}>
                  This tool cannot diagnose a hazard, approve DIY work or
                  certify safety. No booking comparison was made.
                </div>
              ) : result.route === "clarify" ? (
                <button
                  className={styles.primary}
                  onClick={() => {
                    setScreen("job");
                    setError("");
                  }}
                >
                  Clarify my job <ArrowRight size={17} />
                </button>
              ) : (
                <>
                  {changes.length > 0 && (
                    <p className={styles.changed} role="status">
                      Changed since the previous check:{" "}
                      {changes
                        .map(
                          (row) =>
                            `${CHECK_LABELS[row.dimension]} (${STATUS_LABELS[row.status]})`,
                        )
                        .join("; ")}
                      . Changes reflect new wording, not independent
                      confirmation.
                    </p>
                  )}
                  {result.route === "questions" && (
                    <div className={styles.localNext}>
                      <button
                        className={styles.primary}
                        onClick={() => {
                          setScreen("offer");
                          setError("");
                          setMessage("");
                        }}
                      >
                        Check an actual offer <ArrowRight size={17} />
                      </button>
                      <p className={styles.small}>
                        Opens the provider-details editor. Your job and
                        conditions stay in place.
                      </p>
                    </div>
                  )}
                  <div
                    className={`${styles.resultGrid} ${result.route === "questions" ? styles.questionsOnly : ""}`}
                  >
                    {result.route !== "questions" && (
                      <div>
                        <div className={styles.sectionTitle}>
                          <h2>What the details say</h2>
                          <span>
                            {result.rows.length} areas reviewed ·{" "}
                            {
                              result.rows.filter(
                                (row) => row.status !== "stated",
                              ).length
                            }{" "}
                            need attention
                          </span>
                        </div>
                        <div className={styles.rows}>
                          {result.rows.map((row, index) => (
                            <article
                              className={styles.checkRow}
                              key={row.dimension}
                            >
                              <div className={styles.rowTop}>
                                <span className={styles.rowIndex}>
                                  0{index + 1}
                                </span>
                                <h3>{CHECK_LABELS[row.dimension]}</h3>
                                <span
                                  className={`${styles.status} ${styles[row.status]}`}
                                >
                                  {row.status === "stated" ? (
                                    <Check size={13} />
                                  ) : (
                                    <HelpCircle size={13} />
                                  )}
                                  {STATUS_LABELS[row.status]}
                                </span>
                              </div>
                              <p>{row.detail || STATUS_NOTES[row.status]}</p>
                              {row.evidenceQuotes.length > 0 && (
                                <details open={row.status === "excluded"}>
                                  <summary>
                                    See the source wording{" "}
                                    <ChevronDown size={13} />
                                  </summary>
                                  {row.evidenceQuotes.map((quote, i) => (
                                    <blockquote key={i}>{quote}</blockquote>
                                  ))}
                                </details>
                              )}
                            </article>
                          ))}
                        </div>
                      </div>
                    )}
                    <aside className={styles.questions}>
                      <p className={styles.eyebrow}>
                        QUESTIONS FOR YOUR JOB AND PRIORITIES
                      </p>
                      <h2>
                        {questions.length
                          ? "Ask before\nyou decide."
                          : "Read it once.\nThen decide."}
                      </h2>
                      {questions.length ? (
                        <ol>
                          {questions.map((item) => (
                            <li key={item.dimension}>{item.question}</li>
                          ))}
                        </ol>
                      ) : (
                        <p>
                          The text addresses the checks. Confirm it applies to
                          your exact job, and choose whether it suits you. There
                          is no obligation to proceed.
                        </p>
                      )}
                      <button
                        className={styles.primary}
                        onClick={() => void copyQuestions()}
                      >
                        <Copy size={16} /> Copy my job brief
                      </button>
                      <p className={styles.small}>
                        You decide who receives it. We do not send messages.
                      </p>
                      <details className={styles.brief}>
                        <summary>Read the brief</summary>
                        <pre>{providerBrief(result)}</pre>
                      </details>
                    </aside>
                  </div>
                  <div className={styles.loop}>
                    <span className={styles.loopNumber}>NEXT /</span>
                    <div>
                      <h3>A new detail can change the decision.</h3>
                      <p>
                        Edit or append provider wording in the same text box.
                        Your existing input stays here; changes require renewed
                        consent.
                      </p>
                    </div>
                    <button
                      className={styles.secondary}
                      onClick={() => {
                        setScreen("offer");
                        setError("");
                        setMessage("");
                      }}
                    >
                      {result.sourceKind === "none"
                        ? "Open provider-details editor"
                        : "Edit provider details"}
                      <Plus size={16} />
                    </button>
                  </div>
                </>
              )}
              <div className={styles.resultActions}>
                <button className={styles.secondary} onClick={saveCheck}>
                  <Plus size={15} /> Save on this device
                </button>
                <button
                  className={styles.secondary}
                  onClick={() => {
                    try {
                      download(
                        "nook-booking-check.txt",
                        checkReceipt(result),
                        "text/plain",
                      );
                      setMessage(
                        "Downloaded. Review your text before sharing it.",
                      );
                    } catch {
                      setError("The download could not be started.");
                    }
                  }}
                >
                  <Download size={15} /> Download check
                </button>
                <button
                  className={styles.textButton}
                  onClick={() => {
                    setScreen("job");
                    setError("");
                    setMessage("");
                  }}
                >
                  Edit my job
                </button>
              </div>
              <p className={styles.small}>
                Saving is optional. It stores your job, supplied text and check
                in this browser only. Anyone using this browser may see it. No
                account or automatic reminder.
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
              <details className={styles.audit}>
                <summary>
                  How this check was made <ChevronDown size={14} />
                </summary>
                <p>
                  Model: {result.model || "Not used"}. Version: {result.version}
                  . These are actual tool choices, not a claim that the source
                  is true.
                </p>
                <ol>
                  {result.trace.map((step, index) => (
                    <li key={index}>
                      <strong>{step.tool}</strong> ({step.selectedBy})
                      <p>{step.detail}</p>
                    </li>
                  ))}
                </ol>
                <button
                  className={styles.textButton}
                  onClick={() => {
                    try {
                      download(
                        "nook-booking-check.json",
                        JSON.stringify(result, null, 2),
                        "application/json",
                      );
                    } catch {
                      setError("The trace could not be downloaded.");
                    }
                  }}
                >
                  Download trace JSON <Download size={14} />
                </button>
                <p>
                  Includes your supplied text. Keep private until reviewed and
                  de-identified.
                </p>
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
                <ArrowLeft size={15} /> Back to my check
              </button>
              <p className={styles.eyebrow}>ONLY ON THIS DEVICE</p>
              <h1 ref={heading} tabIndex={-1}>
                Your saved
                <br />
                <em>checks.</em>
              </h1>
              <p className={styles.lede}>
                Snapshots you chose to keep. Not live quotes, reservations or
                completed jobs.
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
                  <h2>No checks saved yet.</h2>
                  <p>Nothing is stored until you choose Save on this device.</p>
                </div>
              )}
              <div className={styles.savedList}>
                {saved.map((item) => (
                  <article key={item.result.id}>
                    <time dateTime={item.savedAt}>
                      {new Date(item.savedAt).toLocaleDateString("en-GB")}
                    </time>
                    <h2>{item.result.job}</h2>
                    <p>{item.result.title}</p>
                    <div>
                      <button
                        className={styles.textButton}
                        onClick={() => openCheck(item)}
                      >
                        Open check <ArrowRight size={15} />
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
            Independent prototype informed by six exploratory interviews. Not
            affiliated with Urban Company. Effectiveness and retention impact
            are not yet validated.
          </p>
          <details>
            <summary>
              Limits & privacy <ChevronDown size={13} />
            </summary>
            <p>
              Compares customer-supplied words only. No UC scraping, booking,
              account access, provider messaging, diagnosis, pricing promises or
              discounts. Google receives your input only when you consent and
              run a check; local safety guidance makes no request. Source
              matching cannot prove an interpretation or provider claim. No
              personal documents or contact details are needed.
            </p>
            <a href="/care" target="_blank" rel="noopener noreferrer">
              Earlier symptom-guide experiment (new tab)
            </a>
          </details>
        </footer>
      </div>
    </div>
  );
}
