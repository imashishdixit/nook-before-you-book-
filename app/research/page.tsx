"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ClipboardCheck,
  FileText,
  FlaskConical,
  Layers3,
  LoaderCircle,
  LockKeyhole,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { CSV_HEADERS, parseSourceCsv } from "@/lib/import";
import { RedditFinder } from "@/components/source-finder";
import { PrototypeBrand } from "@/components/prototype-brand";
import { ResearchOverview } from "@/components/research-overview";
import {
  deduplicate,
  evaluate,
  evidenceMarkdown,
  MAX_ITEMS,
  MAX_TEXT,
  requestSchema,
  RETURN_LABELS,
  SOURCE_TYPES,
  STAGES,
  type Correction,
  type HumanLabel,
  type Run,
  type Source,
} from "@/lib/research";

type Tab = "Overview" | "Sources" | "Findings" | "Human checks" | "Research kit";
const tabs: { name: Tab; icon: typeof Search }[] = [
  { name: "Overview", icon: FileText },
  { name: "Sources", icon: Layers3 },
  { name: "Findings", icon: Search },
  { name: "Human checks", icon: ClipboardCheck },
  { name: "Research kit", icon: BookOpen },
];
const blankSource = (id: string): Source => ({
  id,
  text: "",
  sourceType: "Play Store",
  url: "",
  category: "Unknown",
  city: "Unknown",
  collectedAt: new Date().toISOString().slice(0, 10),
  collectionNote: "",
});

function download(name: string, content: string, mime = "text/plain") {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ResearchWorkspace() {
  const [tab, setTab] = useState<Tab>("Overview");
  const heading = useRef<HTMLHeadingElement>(null);
  const previousTab = useRef(tab);
  const [sources, setSources] = useState<Source[]>([]);
  const [draft, setDraft] = useState<Source>(blankSource("S001"));
  const [labels, setLabels] = useState<Record<string, HumanLabel>>({});
  const [corrections, setCorrections] = useState<Correction[]>([]);
  const [run, setRun] = useState<Run | null>(null);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const importInProgress = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [permission, setPermission] = useState(false);
  const [sourceFilter, setSourceFilter] = useState("All sources");
  const upload = useRef<HTMLInputElement>(null);
  const locked = busy || importing || !!run;
  const { unique, duplicates } = deduplicate(sources);
  const evaluation = run ? evaluate(run, labels) : null;
  const chars = sources.reduce(
    (total, source) => total + source.text.length,
    0,
  );
  const clearFeedback = () => {
    setError("");
    setNotice("");
  };

  useEffect(() => {
    if (previousTab.current !== tab) {
      previousTab.current = tab;
      heading.current?.focus();
    }
  }, [tab]);

  function addSources(incoming: Source[]) {
    const parsed = requestSchema.safeParse({
      sources: [...sources, ...incoming],
      permissionConfirmed: true,
    });
    if (!parsed.success)
      throw new Error(
        parsed.error.issues.map((issue) => issue.message).join(" "),
      );
    setSources(parsed.data.sources);
    let sequence = parsed.data.sources.length + 1;
    while (
      parsed.data.sources.some(
        (s) => s.id === `S${String(sequence).padStart(3, "0")}`,
      )
    )
      sequence++;
    setDraft(blankSource(`S${String(sequence).padStart(3, "0")}`));
    setNotice(
      `${incoming.length} source item${incoming.length === 1 ? "" : "s"} added. Nothing has been sent to Gemini yet.`,
    );
  }

  function addSource(event: FormEvent) {
    event.preventDefault();
    if (importInProgress.current || locked) return;
    clearFeedback();
    try {
      addSources([draft]);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not add source.",
      );
    }
  }

  async function analyse() {
    if (importInProgress.current || locked) return;
    clearFeedback();
    setBusy(true);
    const humanLabelIds = Object.keys(labels);
    try {
      const response = await fetch("/api/analyse", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sources, permissionConfirmed: permission }),
        signal: AbortSignal.timeout(115000),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Analysis failed. Please retry.");
      setRun({ ...data, humanLabelIds });
      setTab("Findings");
      setNotice(
        "Analysis complete. Quotes and source IDs passed automatic checks; interpretations still need your review.",
      );
    } catch (cause) {
      setError(
        cause instanceof Error && cause.name === "TimeoutError"
          ? "The request timed out. Your sources are still here; try a smaller batch. The provider may still charge for the request."
          : cause instanceof Error
            ? cause.message
            : "Analysis failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  function archive() {
    download(
      `uc-research-${run?.id || "draft"}.json`,
      JSON.stringify(
        { version: 1, sources, humanLabels: labels, corrections, run },
        null,
        2,
      ),
      "application/json",
    );
    setNotice(
      "Research archive downloaded. Keep it private; it includes your original excerpts and human notes.",
    );
  }

  function newBatch() {
    if (importInProgress.current || busy) return;
    if (
      !window.confirm(
        "Export your archive first. Starting a new batch clears this browser workspace, including findings and labels. Continue?",
      )
    )
      return;
    setSources([]);
    setLabels({});
    setCorrections([]);
    setRun(null);
    setDraft(blankSource("S001"));
    setPermission(false);
    setSourceFilter("All sources");
    setTab("Sources");
    clearFeedback();
  }

  return (
    <div className="shell">
      <div className="main-shell">
        <header className="masthead">
          <button
            className="brand"
            aria-label="Return research home"
            onClick={() => {
              setTab("Overview");
              clearFeedback();
            }}
          >
            <PrototypeBrand />
          </button>
          <div className="masthead-caption">
            A FIELD GUIDE TO THE NEXT BOOKING
            <span>Independent Urban Company research</span>
          </div>
          <button
            className="secondary-button export-button"
            onClick={archive}
            disabled={!sources.length || busy}
          >
            <ArrowDownToLine size={16} /> Export archive
          </button>
        </header>
        <main>
          <div className="page-heading" key={tab}>
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" /> PEOPLE FIRST. PATTERNS SECOND.
              </div>
              <h1 id="research-title" ref={heading} tabIndex={-1}>
                {tab === "Overview" ? (
                  <>
                    The research behind
                    <br />
                    <em>Before You Book.</em>
                  </>
                ) : tab === "Sources" ? (
                  <>
                    The story behind
                    <br />
                    <em>the next booking.</em>
                  </>
                ) : tab === "Findings" ? (
                  <>
                    Follow
                    <br />
                    <em>the evidence.</em>
                  </>
                ) : tab === "Human checks" ? (
                  <>
                    A second look.
                    <br />
                    <em>A better understanding.</em>
                  </>
                ) : (
                  <>
                    Out of the dashboard.
                    <br />
                    <em>Into the real world.</em>
                  </>
                )}
              </h1>
              <p className="lede">
                {tab === "Overview"
                  ? "Inspect the study, its findings and its limits. Then try the discovery engine with your own permitted sources."
                  : tab === "Sources"
                  ? "Collect real experiences. Notice what matters. Find a problem worth solving."
                  : tab === "Findings"
                    ? "These are clues, not conclusions. Follow each one back to the people behind it."
                    : tab === "Human checks"
                      ? "Make your own judgement first. Then see where Gemini agrees, and where it misses."
                      : "Simple tools for listening to customers, testing ideas, and keeping an honest record."}
              </p>
            </div>
            <aside
              className="research-stamp"
              aria-label="Research question: what brings a customer back within 90 days?"
            >
              <span className="stamp-top">THE QUESTION AT HAND</span>
              <div className="stamp-number">
                90<span>days</span>
                <svg viewBox="0 0 200 130" aria-hidden="true">
                  <path d="M174 21C134-6 40 4 19 49S38 120 109 118s92-56 67-87M176 31l-2-17m2 17 16-5" />
                </svg>
              </div>
              <p>
                What brings
                <br />a customer back?
              </p>
              <span className="stamp-bottom">
                OBSERVE / QUESTION / UNDERSTAND
              </span>
            </aside>
          </div>
          <div className="workspace-toolbar">
            <nav className="workspace-nav" aria-label="Research workspace">
              {tabs.map(({ name, icon: Icon }, index) => (
                <button
                  key={name}
                  onClick={() => {
                    setTab(name);
                    clearFeedback();
                  }}
                  aria-current={tab === name ? "page" : undefined}
                  className={tab === name ? "nav-item active" : "nav-item"}
                >
                  <span className="nav-index">0{index + 1}</span>
                  <Icon size={16} />
                  <span>{name}</span>
                </button>
              ))}
            </nav>
            <div className="research-status" aria-label="Research status">
              <span className={busy ? "status-dot working" : "status-dot"} />
              <span>
                {busy
                  ? "Gemini is reading..."
                    : tab === "Overview"
                      ? "Study updated / 13 Dec 2026"
                      : run
                    ? "Analysis ready for review"
                    : `${unique.length} live sources collected`}
              </span>
            </div>
          </div>

          {error && (
            <div className="message error" role="alert">
              {error}
            </div>
          )}
          {notice && (
            <div className="message success" role="status">
              {notice}
            </div>
          )}

          {tab === "Overview" && (
            <ResearchOverview onOpenWorkspace={() => {
              setTab("Sources");
              clearFeedback();
            }} />
          )}

          {tab === "Sources" && (
            <>
              <div className="message">
                Live workspace: add permitted records for a new analysis. This
                session is separate from the saved study in Overview and is not
                published to other visitors. Export before refreshing.
              </div>
              <div className="section-heading">
                <div>
                  <div className="section-kicker">01 / THE RAW MATERIAL</div>
                  <h2>Start with a real experience.</h2>
                  <p>
                    One review, one conversation, one useful clue. Add it here.
                  </p>
                </div>
                <button
                  className="secondary-button"
                  onClick={() => upload.current?.click()}
                  disabled={locked}
                >
                  <ArrowDownToLine size={16} /> Import CSV
                </button>
              </div>
              <input
                ref={upload}
                type="file"
                disabled={locked}
                accept=".csv,text/csv"
                className="sr-only"
                aria-label="Upload source CSV"
                onChange={async (event) => {
                  if (importInProgress.current || locked) return;
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  clearFeedback();
                  if (file.size > 200000) {
                    setError(
                      "CSV exceeds 200 KB. Split it into smaller batches.",
                    );
                    return;
                  }
                  importInProgress.current = true;
                  setImporting(true);
                  try {
                    addSources(parseSourceCsv(await file.text()));
                  } catch (cause) {
                    setError(
                      cause instanceof Error
                        ? cause.message
                        : "CSV import failed.",
                    );
                  } finally {
                    importInProgress.current = false;
                    setImporting(false);
                  }
                }}
              />
              <div className="source-layout">
                <form
                  className="source-form"
                  onSubmit={addSource}
                  onInvalidCapture={(event) => {
                    const field = event.target as HTMLInputElement;
                    const details = field.closest("details");
                    if (details) details.open = true;
                  }}
                >
                  <fieldset disabled={locked}>
                    <legend className="sr-only">Add a feedback item</legend>
                    <div className="form-row">
                      <label>
                        Source type
                        <select
                          value={draft.sourceType}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              sourceType: e.target
                                .value as Source["sourceType"],
                            })
                          }
                        >
                          {SOURCE_TYPES.map((type) => (
                            <option key={type}>{type}</option>
                          ))}
                        </select>
                      </label>
                      <span className="entry-caption">
                        FIELD NOTE <span>{draft.id}</span>
                      </span>
                    </div>
                    <label>
                      <span className="field-heading">
                        What did they say?<span>Original excerpt</span>
                      </span>
                      <textarea
                        required
                        minLength={20}
                        maxLength={5000}
                        rows={4}
                        value={draft.text}
                        onChange={(e) =>
                          setDraft({ ...draft, text: e.target.value })
                        }
                        placeholder="Paste their own words here. Keep the detail that explains what happened, and remove personal information."
                      />
                    </label>
                    <label>
                      Public source URL{" "}
                      {draft.sourceType === "Interview" && (
                        <span>(optional for an anonymised interview)</span>
                      )}
                      <input
                        type="url"
                        required={draft.sourceType !== "Interview"}
                        value={draft.url}
                        onChange={(e) =>
                          setDraft({ ...draft, url: e.target.value })
                        }
                        placeholder="https://..."
                        maxLength={2000}
                      />
                    </label>
                    <label>
                      Collection method / permission note
                      <input
                        required
                        minLength={3}
                        maxLength={500}
                        value={draft.collectionNote}
                        onChange={(e) =>
                          setDraft({ ...draft, collectionNote: e.target.value })
                        }
                        placeholder="How you found it and your permission to use it"
                      />
                    </label>
                    <details className="optional-details">
                      <summary>
                        Add context <span>Category, city, ID and date</span>
                        <Plus size={15} />
                      </summary>
                      <div className="form-row">
                        <label>
                          Service category
                          <input
                            value={draft.category}
                            maxLength={100}
                            onChange={(e) =>
                              setDraft({ ...draft, category: e.target.value })
                            }
                          />
                        </label>
                        <label>
                          City, if explicitly stated
                          <input
                            value={draft.city}
                            maxLength={100}
                            onChange={(e) =>
                              setDraft({ ...draft, city: e.target.value })
                            }
                          />
                        </label>
                      </div>
                      <div className="form-row">
                        <label>
                          Source ID
                          <input
                            required
                            maxLength={40}
                            value={draft.id}
                            onChange={(e) =>
                              setDraft({ ...draft, id: e.target.value })
                            }
                          />
                        </label>
                        <label>
                          Collection date
                          <input
                            type="date"
                            required
                            value={draft.collectedAt}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                collectedAt: e.target.value,
                              })
                            }
                          />
                        </label>
                      </div>
                    </details>
                    <div className="form-submit-row">
                      <button
                        type="submit"
                        className="primary-button"
                        disabled={sources.length >= MAX_ITEMS}
                      >
                        Add to collection <ArrowRight size={17} />
                      </button>
                      <span>Saved here first. Not sent to AI yet.</span>
                    </div>
                  </fieldset>
                </form>
                <aside className="intake-guide">
                  <span className="note-index">A NOTE BEFORE YOU START</span>
                  <h3>
                    Listen to people.
                    <br />
                    Not just ratings.
                  </h3>
                  <ol className="guide-list">
                    <li>
                      <strong>Keep the original words.</strong>
                      <p>
                        Add a source link so you can always go back. No names,
                        addresses or personal documents.
                      </p>
                    </li>
                    <li>
                      <strong>Look for the quiet stories.</strong>
                      <p>
                        A good experience does not always mean another booking.
                        Include positive and neutral accounts.
                      </p>
                    </li>
                    <li>
                      <strong>Leave room for "I don't know."</strong>
                      <p>
                        Missing details stay Unknown. A complaint is not proof
                        that someone never returned.
                      </p>
                    </li>
                  </ol>
                  <button
                    className="text-button"
                    onClick={() =>
                      download(
                        "uc-source-template.csv",
                        CSV_HEADERS.join(",") + "\n",
                        "text/csv",
                      )
                    }
                  >
                    <ArrowDownToLine size={16} /> Download blank CSV
                  </button>
                  <p className="fine-print">
                    Up to {MAX_ITEMS} items and {MAX_TEXT.toLocaleString()}{" "}
                    excerpt characters per run. Export each batch for a larger
                    study. Exact-text duplicates are removed; review
                    near-duplicates yourself.
                  </p>
                </aside>
              </div>
              <RedditFinder />
              <div className="collection-heading">
                <h3>
                  Collected items{" "}
                  <span className="count-pill">{sources.length}</span>
                </h3>
                <span>
                  {chars.toLocaleString()} / {MAX_TEXT.toLocaleString()}{" "}
                  characters
                </span>
              </div>
              {!sources.length ? (
                <div className="empty-state">
                  <span className="empty-symbol">
                    <FileText size={25} strokeWidth={1.3} />
                  </span>
                  <h3>Your collection starts here.</h3>
                  <p>Add a real account above. The patterns will come later.</p>
                </div>
              ) : (
                <div className="source-list">
                  {sources.map((source) => (
                    <article key={source.id} className="source-item">
                      <div>
                        <span className="mono">{source.id}</span>
                        <span className="tag">{source.sourceType}</span>
                        <span className="subtle">
                          {source.category} / {source.city}
                        </span>
                      </div>
                      <p>{source.text}</p>
                      <footer>
                        {source.url ? (
                          <a href={source.url} target="_blank" rel="noreferrer">
                            Original source <ArrowUpRight size={13} />
                          </a>
                        ) : (
                          <span>Private interview reference</span>
                        )}
                        <span>
                          {duplicates.some((d) => d.removedId === source.id)
                            ? "Duplicate: excluded from analysis"
                            : `Collected ${source.collectedAt}`}
                        </span>
                        <button
                          aria-label={`Remove ${source.id}`}
                          className="icon-button"
                          disabled={locked}
                          onClick={() => {
                            setSources(
                              sources.filter((s) => s.id !== source.id),
                            );
                            setLabels(
                              Object.fromEntries(
                                Object.entries(labels).filter(
                                  ([id]) => id !== source.id,
                                ),
                              ),
                            );
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </footer>
                    </article>
                  ))}
                </div>
              )}

              <section className="run-panel">
                <div>
                  <h3>
                    {run
                      ? "This run is complete"
                      : "Ready to find the patterns?"}
                  </h3>
                  <p>
                    {run
                      ? "Export this batch before starting another. The source snapshot and original AI output remain unchanged."
                      : "Add independent labels in Human checks first. Analysis sends these excerpts to Google's Gemini API."}
                  </p>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={permission}
                      disabled={locked}
                      onChange={(e) => setPermission(e.target.checked)}
                    />
                    I have permission to use these excerpts, removed personal
                    information, and can send them to Google for analysis.
                  </label>
                </div>
                <div className="run-controls">
                  {run ? (
                    <button
                      className="primary-button"
                      onClick={() => setTab("Findings")}
                    >
                      View findings <ArrowRight size={17} />
                    </button>
                  ) : (
                    <button
                      className="primary-button"
                      disabled={
                        !sources.length || !permission || busy || importing
                      }
                      onClick={analyse}
                    >
                      {busy ? (
                        <LoaderCircle className="spin" size={17} />
                      ) : (
                        <FlaskConical size={17} />
                      )}
                      {busy ? "Analysing evidence..." : "Analyse with Gemini"}
                    </button>
                  )}
                </div>
              </section>
            </>
          )}

          {tab === "Findings" &&
            (!run ? (
              <div className="empty-state large">
                <Search size={34} />
                <h2>Findings begin with evidence.</h2>
                <p>
                  Add permitted feedback, label a golden set, then run Gemini.
                  Candidate opportunities will appear here with their supporting
                  sources.
                </p>
                <button
                  className="primary-button"
                  onClick={() => setTab("Sources")}
                >
                  Go to sources <ArrowRight size={17} />
                </button>
              </div>
            ) : (
              <>
                <div className="analysis-summary">
                  <span className="eyebrow">
                    BATCH SYNTHESIS / HUMAN REVIEW REQUIRED
                  </span>
                  <p>{run.analysis.summary}</p>
                  <div className="run-meta">
                    <span>{run.model}</span>
                    <span>{(run.durationMs / 1000).toFixed(1)} seconds</span>
                    <span>Prompt {run.promptVersion}</span>
                  </div>
                </div>
                <div className="section-heading">
                  <div>
                    <h2>Candidate opportunities</h2>
                    <p>
                      Counts describe this corpus only. They do not estimate
                      customer prevalence or retention lift.
                    </p>
                  </div>
                </div>
                {!run.analysis.opportunities.length && (
                  <div className="message">
                    No supported opportunity was identified. Gather more diverse
                    evidence rather than forcing a problem.
                  </div>
                )}
                {run.analysis.opportunities.map((opportunity, index) => (
                  <article className="opportunity" key={index}>
                    <span className="opportunity-index">0{index + 1}</span>
                    <div>
                      <div className="opportunity-top">
                        <h3>{opportunity.title}</h3>
                        <span className="tag">
                          {opportunity.customerControl} customer-side control
                        </span>
                      </div>
                      <p>{opportunity.need}</p>
                      <div className="opportunity-details">
                        <div>
                          <span className="small-label">PRODUCT OUTCOME</span>
                          <p>{opportunity.productOutcome}</p>
                        </div>
                        <div>
                          <span className="small-label">
                            ALTERNATIVE EXPLANATION
                          </span>
                          <p>{opportunity.alternativeExplanation}</p>
                        </div>
                      </div>
                      <div className="evidence-counts">
                        {SOURCE_TYPES.filter(
                          (type) => type !== "Company report",
                        ).map((type) => {
                          const population = run.sources.filter(
                            (s) => s.sourceType === type,
                          );
                          const supporting = population.filter((s) =>
                            opportunity.sourceIds.includes(s.id),
                          );
                          return population.length ? (
                            <span key={type}>
                              {type}:{" "}
                              <strong>
                                {supporting.length}/{population.length}
                              </strong>
                            </span>
                          ) : null;
                        })}
                      </div>
                      <div className="evidence-links">
                        <span>Supports:</span>
                        {opportunity.sourceIds.map((id) => (
                          <a key={id} href={`#evidence-${id}`}>
                            {id}
                          </a>
                        ))}
                        <span>Counter-evidence:</span>
                        {opportunity.counterEvidenceIds.length ? (
                          opportunity.counterEvidenceIds.map((id) => (
                            <a key={id} href={`#evidence-${id}`}>
                              {id}
                            </a>
                          ))
                        ) : (
                          <span>None identified, not proof of absence</span>
                        )}
                      </div>
                      <div className="interview-question">
                        <span>ASK IN RESEARCH</span>
                        <p>{opportunity.interviewQuestion}</p>
                      </div>
                    </div>
                  </article>
                ))}
                <section className="limitations">
                  <ShieldCheck size={22} />
                  <div>
                    <h3>What this evidence cannot tell us</h3>
                    <ul>
                      {run.analysis.limitations.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                      <li>
                        Source balancing cannot recover silent non-returners.
                        Interview people who did not post, including those with
                        a satisfactory booking.
                      </li>
                      <li>
                        Exact quote matching checks provenance, not whether an
                        interpretation is correct.
                      </li>
                    </ul>
                  </div>
                </section>
                <div className="section-heading">
                  <h2>Trace the evidence</h2>
                  <label className="filter-label">
                    Source type
                    <select
                      value={sourceFilter}
                      onChange={(e) => setSourceFilter(e.target.value)}
                    >
                      <option>All sources</option>
                      {SOURCE_TYPES.map((type) => (
                        <option key={type}>{type}</option>
                      ))}
                    </select>
                  </label>
                </div>
                {run.analysis.annotations
                  .filter(
                    (annotation) =>
                      sourceFilter === "All sources" ||
                      run.sources.find((s) => s.id === annotation.sourceId)
                        ?.sourceType === sourceFilter,
                  )
                  .map((annotation) => (
                    <article
                      className="annotation"
                      id={`evidence-${annotation.sourceId}`}
                      key={annotation.sourceId}
                    >
                      <div className="annotation-heading">
                        <span className="mono">{annotation.sourceId}</span>
                        <span className="tag">{annotation.stage}</span>
                        <span className="tag">{annotation.returnStatus}</span>
                      </div>
                      <blockquote>{annotation.quote}</blockquote>
                      <p>{annotation.interpretation}</p>
                      <dl className="annotation-fields">
                        <div>
                          <dt>Need trigger</dt>
                          <dd>{annotation.needTrigger}</dd>
                        </div>
                        <div>
                          <dt>Expectation</dt>
                          <dd>{annotation.expectation}</dd>
                        </div>
                        <div>
                          <dt>Alternative / workaround</dt>
                          <dd>{annotation.alternative}</dd>
                        </div>
                        <div>
                          <dt>Uncertainty</dt>
                          <dd>{annotation.uncertainty}</dd>
                        </div>
                      </dl>
                    </article>
                  ))}
                <div className="export-bar">
                  <div>
                    <h3>Make the analysis auditable.</h3>
                    <p>
                      Export the evidence log, then review and sanitise it
                      before sharing.
                    </p>
                  </div>
                  <button
                    className="primary-button"
                    onClick={() => {
                      download(
                        "UC_AI_Evidence_Log.md",
                        evidenceMarkdown(run, labels, corrections),
                        "text/markdown",
                      );
                      setNotice(
                        "Evidence log downloaded. Review personal information and publish one sanitised document with view access.",
                      );
                    }}
                  >
                    <ArrowDownToLine size={17} /> Export evidence log
                  </button>
                </div>
              </>
            ))}

          {tab === "Human checks" && (
            <>
              <div className="method-note">
                <LockKeyhole size={23} />
                <div>
                  <h3>
                    {run
                      ? "Pre-run labels are frozen"
                      : "Label independently before you run Gemini"}
                  </h3>
                  <p>
                    Select about 20 diverse, deduplicated items. Use the fixed
                    rubric below. Do not inspect AI predictions first. Human
                    checks evaluate journey stage and reported return status,
                    not the quality of every emergent theme.
                  </p>
                </div>
              </div>
              <details className="rubric">
                <summary>Read the labelling rubric</summary>
                <dl>
                  {[
                    [
                      "Need recognition",
                      "Noticing or understanding a household need.",
                    ],
                    [
                      "Provider choice",
                      "Comparing or choosing who will do the work.",
                    ],
                    [
                      "Booking decision",
                      "Proceeding with or abandoning an actual booking.",
                    ],
                    [
                      "Post-service",
                      "Experience or expectations after service completion.",
                    ],
                    [
                      "No current need",
                      "Explicitly reporting no current service need.",
                    ],
                    [
                      "Unknown",
                      "Not enough evidence. Never infer repeat behaviour from sentiment.",
                    ],
                    [
                      "Returned within 90d",
                      "Explicit later completed qualifying booking within 90 days; exclude redo, warranty and refund.",
                    ],
                    [
                      "No repeat within 90d",
                      "Explicitly no qualifying repeat over a fully elapsed 90-day period.",
                    ],
                    [
                      "Not yet observable",
                      "Explicitly fewer than 90 days observed, with no qualifying repeat yet.",
                    ],
                  ].map(([term, definition]) => (
                    <div key={term}>
                      <dt>{term}</dt>
                      <dd>{definition}</dd>
                    </div>
                  ))}
                </dl>
              </details>
              {evaluation && (
                <div className="evaluation">
                  <div>
                    <span>PAIRED PRE-RUN LABELS</span>
                    <strong>{evaluation.count}</strong>
                  </div>
                  <div>
                    <span>JOURNEY STAGE AGREEMENT</span>
                    <strong>
                      {evaluation.count
                        ? `${evaluation.stageMatches}/${evaluation.count}`
                        : "Not evaluated"}
                    </strong>
                  </div>
                  <div>
                    <span>RETURN STATUS AGREEMENT</span>
                    <strong>
                      {evaluation.count
                        ? `${evaluation.returnMatches}/${evaluation.count}`
                        : "Not evaluated"}
                    </strong>
                  </div>
                </div>
              )}
              {!unique.length && (
                <div className="empty-state">
                  <ClipboardCheck size={30} />
                  <h3>Add sources before labelling</h3>
                  <p>
                    The golden set must come from real evidence, not synthetic
                    examples.
                  </p>
                  <button
                    className="secondary-button"
                    onClick={() => setTab("Sources")}
                  >
                    Add sources
                  </button>
                </div>
              )}
              {unique.map((source) => (
                <HumanReview
                  key={source.id}
                  source={source}
                  label={labels[source.id]}
                  locked={locked}
                  run={run}
                  correction={corrections.find((c) => c.sourceId === source.id)}
                  onLabel={(label) => {
                    setLabels({ ...labels, [source.id]: label });
                    setNotice(
                      `${source.id}: human labels recorded before analysis.`,
                    );
                  }}
                  onCorrection={(correction) =>
                    setCorrections([
                      ...corrections.filter((c) => c.sourceId !== source.id),
                      correction,
                    ])
                  }
                />
              ))}
              <p className="fine-print">
                Keep 2-3 genuine corrections with reasons. Do not manufacture AI
                mistakes. Reusing these examples to tune the prompt makes them
                tuning data, not an independent holdout.
              </p>
            </>
          )}

          {tab === "Research kit" && <ResearchKit />}
          <footer className="workspace-footer">
            <span>
              <LockKeyhole size={13} /> The saved overview stays available.
              Your live workspace is session-only: export before refreshing.
              Raw research is not saved to a database or published automatically.
            </span>
            <button
              className="text-button"
              disabled={busy || importing || !sources.length}
              onClick={newBatch}
            >
              <RotateCcw size={14} /> New batch
            </button>
          </footer>
        </main>
      </div>
    </div>
  );
}

function HumanReview({
  source,
  label,
  locked,
  run,
  correction,
  onLabel,
  onCorrection,
}: {
  source: Source;
  label?: HumanLabel;
  locked: boolean;
  run: Run | null;
  correction?: Correction;
  onLabel: (label: HumanLabel) => void;
  onCorrection: (correction: Correction) => void;
}) {
  const [stage, setStage] = useState<HumanLabel["stage"]>(
    label?.stage || "Unknown",
  );
  const [returnStatus, setReturnStatus] = useState<HumanLabel["returnStatus"]>(
    label?.returnStatus || "Unknown",
  );
  const [rationale, setRationale] = useState(label?.rationale || "");
  const [decision, setDecision] = useState<Correction["decision"]>(
    correction?.decision || "Correct",
  );
  const [explanation, setExplanation] = useState(correction?.explanation || "");
  const annotation = run?.analysis.annotations.find(
    (a) => a.sourceId === source.id,
  );
  return (
    <article className="human-review">
      <div className="annotation-heading">
        <span className="mono">{source.id}</span>
        <span className="tag">{source.sourceType}</span>
        {label && (
          <span className="saved">
            <Check size={14} /> Human labelled
          </span>
        )}
      </div>
      <blockquote>{source.text}</blockquote>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onLabel({
            stage,
            returnStatus,
            rationale,
            labelledAt: new Date().toISOString(),
          });
        }}
      >
        <fieldset disabled={locked}>
          <div className="form-row">
            <label>
              Dominant journey stage
              <select
                value={stage}
                onChange={(e) =>
                  setStage(e.target.value as HumanLabel["stage"])
                }
              >
                {STAGES.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              Reported return status
              <select
                value={returnStatus}
                onChange={(e) =>
                  setReturnStatus(e.target.value as HumanLabel["returnStatus"])
                }
              >
                {RETURN_LABELS.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Why these labels? Cite the words you used.
            <input
              required
              minLength={5}
              maxLength={1000}
              value={rationale}
              onChange={(e) => setRationale(e.target.value)}
              placeholder="State evidence or explain why it is unknown."
            />
          </label>
          <button className="secondary-button" type="submit">
            {label ? "Update human labels" : "Save human labels"}
          </button>
        </fieldset>
      </form>
      {annotation && (
        <div className="comparison">
          <h4>Gemini's labels</h4>
          <p>
            {annotation.stage} / {annotation.returnStatus}
          </p>
          <p className="subtle">
            {label
              ? `Stage: ${label.stage === annotation.stage ? "match" : "disagreement"}. Return status: ${label.returnStatus === annotation.returnStatus ? "match" : "disagreement"}.`
              : "No independent human labels recorded. This item is excluded from agreement scores."}
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              onCorrection({
                sourceId: source.id,
                decision,
                explanation,
                savedAt: new Date().toISOString(),
              });
            }}
          >
            <div className="form-row">
              <label>
                Human decision
                <select
                  value={decision}
                  onChange={(e) =>
                    setDecision(e.target.value as Correction["decision"])
                  }
                >
                  <option>Accept</option>
                  <option>Correct</option>
                  <option>Reject</option>
                </select>
              </label>
              <label>
                Evidence and corrected interpretation
                <input
                  required
                  minLength={5}
                  maxLength={2000}
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="What was wrong, and how does the evidence change it?"
                />
              </label>
            </div>
            <button className="secondary-button" type="submit">
              {correction ? "Update review decision" : "Record review decision"}
            </button>
            {correction && (
              <span className="saved">
                <Check size={14} /> Decision recorded
              </span>
            )}
          </form>
        </div>
      )}
    </article>
  );
}

function ResearchKit() {
  const files = [
    [
      "01",
      "Recruitment & segment",
      "Screen candidates, check 90-day observation and select an evidence-backed segment.",
      "01_Recruitment_and_Segment.xlsx",
    ],
    [
      "02",
      "Real user interviews",
      "Six interview guides and a timeline of subsequent household needs and workarounds.",
      "02_Real_User_Interviews.xlsx",
    ],
    [
      "03",
      "Discovery source evidence",
      "Source provenance, collection methods, theme codebook and opportunity comparison.",
      "03_Discovery_Source_Evidence.xlsx",
    ],
    [
      "04",
      "AI quality & evidence log",
      "About 20 hand-labelled items, model runs, agreement scores and genuine corrections.",
      "04_AI_Quality_and_Evidence_Log.xlsx",
    ],
    [
      "05",
      "MVP testing & success",
      "Three real-task tests, agent decisions, success metrics and risk assessment.",
      "05_MVP_Testing_and_Success.xlsx",
    ],
  ];
  return (
    <>
      <section className="metric-definition">
        <span className="eyebrow">THE BUSINESS METRIC</span>
        <h2>
          Another completed service.
          <br />
          Within 90 days.
        </h2>
        <p>
          Count each customer once, anchored on their first completed core
          booking in a selected month. Not their first-ever booking. Exclude
          InstaHelp anchors; later qualifying bookings may be in any category.
          Redos, warranty claims and refunded bookings do not count.
        </p>
        <div className="metric-fraction">
          <span>
            Anchor customers with a qualifying completed repeat within 90 days
          </span>
          <span>All eligible anchor customers in the monthly cohort</span>
        </div>
        <p className="fine-print">
          Use fully observed windows. The company rate requires internal
          transaction data; public reviews and a small interview sample cannot
          calculate it.
        </p>
      </section>
      <div className="section-heading">
        <div>
          <h2>Investigate the customer-side path</h2>
          <p>
            A diagnostic sequence, not an assumed causal funnel. People may skip
            or revisit steps.
          </p>
        </div>
      </div>
      <div className="outcome-path">
        {[
          [
            "01",
            "A genuine need arises",
            "Need timing can be seasonal or outside product control. No need is not a product failure.",
          ],
          [
            "02",
            "The need is recognised",
            "Understand how customers decide whether action is necessary, urgent or safe to defer.",
          ],
          [
            "03",
            "A provider is considered",
            "Compare UC, local providers, neighbours, family, DIY and doing nothing.",
          ],
          [
            "04",
            "A choice becomes action",
            "Investigate actual decision barriers. Completion also depends on availability and delivery.",
          ],
        ].map(([number, title, description]) => (
          <div key={number}>
            <span className="mono">{number}</span>
            <h3>{title}</h3>
            <p>{description}</p>
          </div>
        ))}
      </div>
      <div className="section-heading">
        <div>
          <h2>Your fieldwork kit</h2>
          <p>
            Blank workbooks. Upload to Google Drive and open with Google Sheets.
          </p>
        </div>
        <span className="tag">5 downloadable files</span>
      </div>
      <div className="download-list">
        {files.map(([number, title, description, filename]) => (
          <a href={`/templates/${filename}`} download key={number}>
            <span className="mono">{number}</span>
            <div>
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
            <ArrowDownToLine size={20} />
          </a>
        ))}
      </div>
      <section className="limitations">
        <BookOpen size={23} />
        <div>
          <h3>Use evidence to challenge the prototype.</h3>
          <p>
            Choose a provisional segment from discovery, then interview 5-6
            recent UC customers across more than one core category, including
            returners and mature non-returners. Record lifetime bookings. Do not
            collect screenshots, invoices, addresses or phone numbers.
          </p>
          <p>
            A hypothesis-led customer prototype is available at the main site.
            The saved Overview reports the existing interviews and two relayed
            rounds of task testing; it does not claim validated retention impact.
            Use this blank kit for further research and keep new results separate
            from that historical study.
          </p>
        </div>
      </section>
    </>
  );
}
