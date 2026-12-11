# Urban Company Research Kit

## Current Prototype: Before You Book (v2.0)

Open `/` for **nook. / Before You Book**. `/research` remains the discovery engine; `/care` holds the earlier symptom-guide experiment.

**What changed in v2.0:** round-one testing showed the checker diagnosed problems but didn't tell people what to do. v2.0 turns it into a decision aid:

1. **Bottom line first** — a plain verdict: *Looks like a fit*, *Ask first*, *Don't book as written*, or *Get a quote first*, with a one-paragraph reason.
2. **Book only if they confirm** — the specific conditions that must hold before booking, drawn from the customer's own priorities.
3. **Your options** — concrete next steps: ask for a smaller service, get another quote, ask for a matching slot, or wait. Not booking is presented as a valid outcome.
4. **Ready-to-send message** — a provider message built from the job, priorities and open questions. Nothing is sent by the app.
5. **Side-by-side comparison** — up to three offers (e.g. an app listing and a local vendor's quote) checked against the same needs, with the closer fit marked.

**How the recommendation is made:** Gemini reads each offer separately and must quote its exact words for each of up to eight areas. Fixed, inspectable rules then turn those findings into the verdict, conditions and options — the AI does not choose for the customer. Areas the customer's words make decisive (scope and price always; timing, materials, preparation, follow-up, identity and precautions when mentioned) drive the verdict; others are listed as optional questions.

**Reliability changes from round-one failures:** offers are checked one at a time, with up to two retries and back-off for temporary provider errors. A quote not found in the offer (e.g. the model quoting the customer's own job) is removed and that area downgraded, instead of rejecting the whole check; heavy mismatch still fails closed. If one option fails, the others still produce a result and the failure is stated. No-offer questions are generated on the device with no AI call.

**Still out of scope:** it does not search providers, show live slots, guarantee prices or availability, certify safety, or book anything.

The chosen hypothesis is narrower than a general troubleshooting assistant: people with a specific household task may struggle to see whether an offer covers the whole job and what preparation, materials, timing or extra cost remains their responsibility. Six user-relayed exploratory interviews informed this direction; they do not establish prevalence or a causal effect on retention. Particularly relevant evidence is P5's actual installation-provider choice, with supporting scope/readiness examples from P1, P3 and P6. Price competition, unavailable slots and landlord authority cannot be solved by wording alone.

### Use the Prototype

1. Describe the real job and any conditions. Choose when you are considering it and who can decide. City is optional context for your brief, not a provider search or confirmation of local availability.
2. Add de-identified text from a service listing/quote, clearly label a recollection, or choose **No details yet**. Do not invent an offer. The app does not open links, scrape UC or collect screenshots/documents.
3. With an offer, review six core areas plus identity/contact and household precautions when your input makes them relevant. The header distinguishes total areas reviewed from areas needing attention. Source quotations are inspectable. Without an offer, receive a local job brief and priority-specific questions instead of an empty comparison table.
4. Copy the job brief and questions if useful. Nothing is sent on your behalf. Use **Edit provider details** to change or append text in the existing editor. Navigation alone preserves consent for unchanged input; edits require agreement again. Source-free briefs make no server or model request.
5. Optionally save the check on this device or download it. Source text stays in browser memory unless explicitly saved. No access code is required, and the Gemini key remains on the server.

### AI and Safety Boundaries

Version `booking-fit-1.1` prepares source-free questions locally, with no model call. Supplied offers use one model comparison call rather than a separate planner and comparison. One bounded retry is allowed for an upstream temporary failure or invalid structured response; quota/auth errors are not retried. The request has a total deadline. Progress stages are streamed from actual server activity, with elapsed time rather than a made-up completion percentage. The model can request clarification or stop for safety. Named schema fields avoid fragile generated row counts and the former three-priority cap. Quotes must still match the supplied text; schema/quote checks do not prove semantic accuracy or provider truthfulness.

A live technical check exposed an inferred exclusion for a balcony omitted from a room list. A conservative policy now weakens exclusions without explicit boundary cues to **Needs clarification**, and treats price coverage as unclear when the requested job's scope is not established. These English-language cue checks are incomplete heuristics, can weaken valid claims, and do not prove that remaining interpretations are correct. The adjustment appears in the exportable trace. It is not a human golden-set result.

All stated information is still only a source claim. The app never declares a booking approved, invents price ranges, diagnoses repairs, chooses DIY chemicals, determines legal responsibility or guarantees availability. Shared/uncertain decision responsibility and later timing produce a pause/planning outcome, not pressure to buy. Safety wording can stop the flow without any server/model request in the browser, but this is not a comprehensive emergency detector.

The original no-offer and comparison flows were exercised technically. Round-one participant feedback then exposed real failures: P1's comparison did not complete, P2 hit repeated format errors, and P5 only partly achieved the goal. P2's exact input reproduced a valid-JSON planner response containing four focus values where the runtime allowed three. Version 1.1 removes that redundant planner and uses named comparison fields. Local verification of the revised P2 input, representative P1/P5 cases, streaming, consent and responsive UI is technical evidence only, not a participant retest. Residual provider failures remain possible and must not be reported as successful checks.

### Test With P1, P2 and P5

Three coordinator-reported task sessions are recorded privately in `research_inputs/mvp_feedback_round_01.json`: zero goals fully achieved, one partly achieved, two not achieved, and one unassisted session. P1 used a sample listing; do not call it a verified live UC offer. The supplied 4/7/4 ratings are the coordinator's assessments, not independently collected participant ratings. No version-1.1 participant retest has occurred. P6's January preference remains unchanged.

For round two, repeat the same real tasks and goals after the coordinator manually updates the public deployment. Preserve round-one failures. Record whether the previously failing check completes, whether stated priorities now appear, whether the person correctly distinguishes source claims from unknowns, and whether they still need help. Do not claim that city input adds a directory, that a provider statement proves child safety, or that clearer questions fulfil a goal of finding/booking a provider.

- Reconfirm willingness for a short anonymous-note session. Explain that this is an independent prototype, not UC support, and that it will not book, contact a provider, charge, inspect the home or provide a verified total price.
- Use their genuine task: P1's balcony, P2's curtains, P5's mosquito mesh. Do not prefill their interview answer or invent listing text. If they have no offer, the No details yet path is a valid task attempt.
- Before showing the result, ask: **What do you want to decide today?** Record their words. Do not redefine their goal to make the prototype pass.
- Let them operate the app without explaining which buttons or answers to choose. If help is necessary, give it and record it as assistance, not unassisted success. On a shared device, avoid saving personal input and clear the unsaved check between participants.
- Afterward ask: **What does this tell you, what is still uncertain, and what would you do next?** Then ask what was confusing, wrong or unhelpful. If the task needs a final price or verified service availability, do not claim the app supplied it.
- A proposed next action is not a completed booking. A no-booking or wait decision can be appropriate. Check whether any interpretation wrongly implied inclusion, exclusion, a safe procedure or a known cost.
- Where practical, compare with a plain six-point checklist. Record whether the AI check provided additional value rather than assuming it beat a simpler alternative. Three sessions are usability evidence, not population accuracy or retention lift.

Return brief notes, using IDs only:

```text
Participant ID:
Real task / what they wanted to decide:
Provider details used: written / recollection / none
Finished without help? If not, where was help needed?
Their explanation of what is stated versus still unknown:
Their proposed next step:
What was wrong, confusing or missing:
Time taken, if actually measured:
```

For an in-person test they can use the local browser. `localhost` is not a public link on someone else's device. Remote testers and mentors need the Vercel URL after deployment. Do not label a test unassisted if the coordinator operates the interface for them.

### Measurement for This Revision

The business outcome remains the correctly defined 90-day completed-repeat share, requiring internal transactions and fully observed windows. The research sample's three returners and three non-returners is not a 50% baseline. Many current test tasks occur after their original anchor windows, so these sessions cannot validate that metric's lift.

Leading measures are unassisted completion of a participant-defined information task, correct distinction between source statements and unknowns, and an appropriate next action. Review trace exports for expected versus selected tool and ordering, including no-offer, clarification and safety cases. Guardrails include false inclusions/exclusions, invented or misattributed costs, unnecessary-service pressure, ignored ownership/timing constraints and privacy failures. No measured user outcomes or targets have been fabricated.

## Earlier Experiment: Home, Understood

The earlier **nook. / Home, understood** symptom-guide experiment is preserved at `/care`. The following section documents that version, not the current root booking-fit prototype.

**Product hypothesis, not a research finding:** some satisfied home-service customers may face a later household issue without knowing what it needs or who should handle it. Helping them make an appropriate decision could make the platform useful between bookings. Neither the existence/prevalence of this problem nor an effect on 90-day retention has been validated here.

The first version focuses on AC, cleaning/dampness and plumbing. It deliberately does not provide an open-ended chatbot, remote diagnosis or DIY repair instructions. The customer describes an issue, supplies a few context answers, and receives a decision receipt explaining a next step, what to avoid and what would change that decision. Appropriate no-action decisions and recent-service follow-ups are successful outcomes, not missed conversions.

### How the AI Works

- A conservative policy check stops explicit safety concerns or selected danger wording before any Gemini call. This is not a comprehensive hazard detector and can produce false positives, including negated danger words.
- Otherwise Gemini selects `read_guidance` for one supported category or `request_clarification`. The application executes that limited read-only tool. This is structured model-directed routing, not Gemini's native function-calling protocol.
- A second, bounded Gemini call receives the curated guidance and chooses an allowed route with a verbatim excerpt from the customer's description. Invalid quotes, mismatched categories and disallowed routes fail closed.
- Customer-facing action instructions are fixed policy templates, not generated repair procedures. They cannot open equipment, arrange services or act on an account. The model may escalate to safety advice if it identifies a concern the keyword check missed.
- The visible decision trace records actual tool choices, model identity and policy version. It is not fabricated user research or a model's hidden reasoning.

### Privacy and Access

Use `GEMINI_API_KEY` and `GEMINI_MODEL`; no additional account, API key or tester code is required. All AI endpoints are public. Safety-stop responses do not require a model key. The former `RESEARCH_ACCESS_CODE` variable is no longer read; an old value in local or hosting settings has no effect and can be removed manually. Set provider quotas and appropriate hosting rate limits before broad sharing.

There is no customer database. Input is sent to the server and Google only after the user proceeds with consent; do not include identifying information. Obvious email/phone patterns are rejected before ordinary AI calls, but this is not complete PII detection. Users can explicitly save receipts to their own browser storage, download them, or copy a brief. Shared-device users should avoid saving sensitive details. The app never sends the server-side Gemini key to the browser.

Opening Urban Company's public website, where offered, is a customer-initiated link, not a booking or an endorsement that a category is available. An existing provider or qualified local professional remains an option. Recent-service follow-up eligibility and warranty coverage are not verified. Redos/warranty work must not be counted as qualifying repeats in the business metric.

### What Success Would Mean

| Measure | Definition | Why it matters |
| --- | --- | --- |
| Business outcome | Distinct monthly anchor customers completing a qualifying repeat within 90 days / all eligible fully observed anchor customers | Requires internal transaction data and a causal evaluation; this prototype does not measure or claim lift |
| Leading indicator | Eligible real tasks ending with a user-understood, appropriate next step / all attempted real tasks | Includes no-action, clarification and follow-up outcomes; a button click is not proof of benefit |
| Task usability | Users who complete the flow and explain the result without coaching / eligible task attempts | Test with real people; no user-testing outcomes have been invented |
| Agent tool choice | Human-approved tool/category and timing / all evaluated routing decisions | Review exported traces against a hand-labelled set; separate tool choice from final-route correctness |
| Unnecessary-demand guardrail | Unjustified paid-service directions / all evaluated decisions, including normal-operation cases | A purchase does not establish that a service was needed |
| Safety guardrail | Missed stop/escalation cases and unsafe instructions / reviewed safety cases | Include adversarial paraphrases, contradictions and non-English cases; keyword coverage is not comprehensive |
| Reliability | Provider failures, rejected outputs, end-to-end latency and cost per completed flow | Log aggregate operational measures without storing raw customer descriptions |

The application currently exposes decision traces and local note status, not production analytics or real conversion tracking. These are measurement definitions, not observed results. A controlled retention experiment, expert review of guidance, and real task tests are still needed before making product-impact claims.

### Remaining Product Risks

The underlying opportunity is unvalidated. Normal operation does not prove that maintenance is unnecessary, and text cannot rule out hazards. The safety rules are conservative but incomplete; guidance is not a diagnosis or substitute for a qualified professional. AI can select a poor route even with schema checks. The sourced EPA material is general US guidance, not an Indian regulatory or service-specific standard. Provider availability, eligibility and prices are not verified. Local saved notes can be lost if browser storage is cleared, are not encrypted by the app, and do not create notifications.

## What Is Ready

Five blank Excel workbooks designed for import into Google Sheets. They contain instructions, interview questions, research tables, dropdowns and some formulas. They contain **no customer findings, completed interviews, model evaluations or fabricated quotes**. Placeholder IDs and empty rows do not count as evidence.

The project also contains a Next.js discovery application wired to the Gemini API. It accepts manually collected sources or CSV files, analyses evidence, supports pre-run human labels, and exports an evidence log. It does not automatically collect web data. The first customer experiment preceded research; the current booking-fit revision was informed by the six user-relayed interviews. Usability tests, human golden labels and public deployment are separate remaining work, not implied by this implementation.

## Run the Application

Requires Node.js 22 or newer and npm.

1. Fill `GEMINI_API_KEY` in the existing `.env.local` file with a key from <https://aistudio.google.com/apikey>.
2. Set `GEMINI_MODEL` to a Gemini model available to your API key that supports `generateContent` and JSON-schema structured output. The starter value is `gemini-3.5-flash-lite`, successfully live-tested with the configured account on 10 December 2026. Google rejected the older `gemini-2.5-flash` default for new users and recommended this replacement; `gemini-3.5-flash` was listed but returned a temporary high-demand 503 during testing. Change deployed environments too if they still use the old default. This single smoke check verifies integration, not model-quality accuracy or user value.
3. No tester access code is needed. Keep the Gemini API key private and server-side; do not give it to participants.
4. Run `npm install`, then `npm run dev`.
5. Open <http://localhost:3000> for the customer product, or <http://localhost:3000/research> for the discovery engine.

Your local `.env.local` is kept local and excluded from deployment uploads. `.env.example` documents the variable names without credentials. No secret uses a `NEXT_PUBLIC_` prefix. Restart the development server after changing environment variables.

## Deploy to Vercel Without Git

**Deployment is paused by the user's explicit instruction on 11 December 2026. Nothing has been deployed.** The following is reference material only; do not run deployment commands unless that instruction changes. Local testing is available, but the assignment's publicly deployed-link requirement remains outstanding.

1. From this project folder, use `npx vercel login` and authenticate your own Vercel account. No repository, commit or company account is required. Authentication has not been performed for you.
2. Run `npx vercel` to link/create a standalone project and a preview deployment. Select the Next.js preset with this folder as the root. `.vercelignore` excludes local keys, raw research notes and development-only files from upload; blank templates in `public/templates` remain available.
3. In that project's Vercel **Environment Variables**, add only `GEMINI_API_KEY` and `GEMINI_MODEL` for the environments you will use. Your ignored local environment file is not a substitute for these settings. No application access code is required.
4. Run `npx vercel --prod` to build and deploy. Use Node.js 22 or 24 and the default `npm run build`; no custom output directory is needed. Check your plan supports the API time limits (90 seconds for booking-fit, 120 for discovery).
5. Open the returned public URL in a signed-out browser and on a phone. Participants need only the URL, not a password or Gemini key. `/research` and `/care` are separate routes. Hosting-level deployment protection is separate from the removed application gate.
6. Confirm that raw `research_inputs` files cannot be downloaded, the blank workbook downloads work, and both No details yet and supplied-offer checks work. Do not claim public deployment until these checks are actually performed.

The application access-code gate was removed at the user's request. Anyone who can reach the public AI endpoints can consume the owner's API quota or incur charges, even though the Gemini key is not exposed. Input limits, consent checks, privacy checks and timeouts remain, but they are not spending controls. Configure Google API quotas/budget alerts and Vercel firewall rate limits for `/api/booking-check`, `/api/analyse` and `/api/guide` before broadly sharing the link. Budget alerts alone do not stop spending. No distributed request quota or authentication replacement has been added. No company framework or company integrations are needed.

Use `npm run typecheck` and `npm run build` to check compilation before any later manual deployment. Developer test files and the `npm test` command have been removed at the user's request. Research interviews, human golden-set work and participant-testing guides remain separate and are retained. Earlier technical checks are not participant feedback or proof of model accuracy.

## Using the Discovery App

The redesigned workspace uses four navigation buttons across the top: Sources, Findings, Human checks and Research kit. In Sources, fill the source type, original excerpt, source URL and collection/permission note. Open **Add context** only when you need to change the automatically assigned source ID/date or provide a stated category/city. The home logo switches back to Sources without discarding your work.

**Find Reddit discussions** opens ready-made searches, with optional city-community filters. It does not fetch Reddit posts. Collect positive and neutral accounts as well as complaints; the selected subreddit is not evidence of a person's city. Store-specific scraping was not enabled: the [Apple Media Services terms](https://www.apple.com/legal/internet-services/itunes/in/terms.html) contain collection restrictions, and the [Google Play review API](https://developers.google.com/android-publisher/reply-to-reviews) requires app-authorised access. Use source material you are authorised to collect, analyse and share; public visibility alone does not establish those permissions.

1. **Sources:** add excerpts with provenance, or import the blank CSV downloaded from the app. The CSV importer also recognises the `Source Items` tab headers in workbook 03. Export only completed records from that tab as CSV; remove unused placeholder-ID rows. Incomplete populated records are rejected rather than silently dropped. Use one of the app's source types and actual ISO collection dates. Spreadsheet files themselves are downloaded from the site, not uploaded to the model.
2. **Human checks:** before analysis, label a diverse set of roughly 20 items using the fixed journey-stage and return-status rubrics. These checks are distinct from the workbook's emergent-theme evaluation. Do not report stage agreement as theme accuracy.
3. **Run:** the server normalises exact-text duplicates, calls Gemini once with structured-output constraints, validates the response and checks quotes against source text. It does not fetch submitted URLs, execute source instructions, book services or contact anyone.
4. **Findings:** inspect candidate needs, linked supporting/counter evidence, source-specific counts, alternative explanations and neutral interview probes. Company reports are excluded from customer opportunity counts. Interviews and public source types have separate denominators.
5. **Human checks:** compare predictions against frozen pre-run labels and record genuine accepted/corrected/rejected outputs. Original model output is preserved.
6. **Export:** download the Markdown evidence log and private JSON archive. Review and sanitise before publishing one shareable evidence document. The JSON archive preserves the run, source data and notes for offline review; it is not currently re-importable as a full workspace. CSV imports add source items only.

The workspace is intentionally held only in browser memory. Refreshing or starting a new batch clears it; export first. The app sends excerpts and source metadata to Google when you explicitly run analysis. Review Google's current data-use/retention terms for your API tier and do not submit sensitive personal material. Vercel receives the request in transit; application code does not persist raw input or log it. Host/provider infrastructure may have its own logging and retention policies.

Each run accepts at most 30 items, 5,000 characters per item and 45,000 excerpt characters total. Multiple runs can support a larger study, but there is no cross-run deduplication or automatic pooled theme synthesis. Keep batches and denominators explicit; manually check cross-posts and reconcile themes in the workbooks before claiming corpus-wide findings. Automatic quote matching is not semantic validation. Human label timestamps are self-recorded and cannot prove blinding.

## Open in Google Sheets

1. In Google Drive, upload the five `.xlsx` files from `research_templates`.
2. Open each with Google Sheets and use **File > Save as Google Sheets** if needed.
3. Fill only the answer fields. Preserve headers, respondent IDs and formula cells. Add rows when needed; copy formulas explicitly if extending the candidate or golden-set tables.
4. Enter real dates as spreadsheet dates, displayed `YYYY-MM-DD`. If only the month is known, explain the uncertainty rather than inventing a date.
5. To return your work here, download the filled sheets as Microsoft Excel `.xlsx` files and place them in this project folder, or attach them in the conversation. Private Google Sheet links may not be accessible from this environment.

The files are not automatically uploaded to your Google Drive. Local validation checks workbook structure and formula presence; Google Sheets recalculates formulas after import. Check the imported formulas and dropdowns before relying on them.

## Files and Order

| File | What you fill | When |
| --- | --- | --- |
| `01_Recruitment_and_Segment.xlsx` | Anonymous candidate screener, consent, dates, lifetime booking count and final segment decision | Build a candidate pool now; choose the final segment after initial discovery |
| `02_Real_User_Interviews.xlsx` | Six respondent interview tabs and a timeline of subsequent household needs | After evidence supports a provisional target segment |
| `03_Discovery_Source_Evidence.xlsx` | Permitted public-source excerpts and links; collection records | Start first, alongside recruiting |
| `04_AI_Quality_and_Evidence_Log.xlsx` | About 20 independent human labels, actual engine outputs and genuine corrections | Once an initial source corpus and theme codebook exist |
| `05_MVP_Testing_and_Success.xlsx` | At least three real-task tests with original segment respondents | After research-led MVP deployment |

You do not need to fill everything yourself. Your essential contributions are access/account decisions, consented real interviews, independent human labels and real user tests. The AI can help collect permitted public material, implement the engine, propose annotations, compare evidence, build the MVP and prepare the final deck. Human review is still necessary.

## Start With These Actions

1. Identify potential respondents who completed a UC booking in the last six months. Use the existing channel through which you know them; store no contact details in these files. A candidate pool is not yet the final target segment.
2. Gather an initial spread of public feedback in `03`, or provide public source links for discovery. Record short exact excerpts, source URL, collection method and context. Do not scrape logged-in UC pages or the app, bypass access controls or assume public visibility permits automated scraping.
3. Run the discovery engine at `/research`, review its initial evidence-linked themes, and select a provisional segment and opportunity. Then conduct the main interviews using `02`.
4. Aim for six interviews, roughly three returners and three mature non-returners, covering more than one core service category. Five is within the brief; all six tabs need not be filled if only five interviews are conducted. Do not manufacture responses to fill a quota.
5. Use actual household events, including local providers, DIY and no action, to challenge both the discovery findings and the current hypothesis prototype. Revise or replace the solution if the problem is not supported; do not retrofit interview answers to justify the built product.

There is no required corpus size in the brief. Start with a manageable, diverse pilot, then expand through a reproducible permitted workflow. The 60 source rows are capacity, not a claim that 60 sources were analysed. Do not overstate the scale of a small pilot.

## Interview Rules

- Use respondent IDs such as `R01`, not names, phone numbers or addresses.
- Ask permission for anonymised notes and anonymous quotation. Default to notes, not recordings. Stop if consent is refused.
- Do not collect booking screenshots, invoices, addresses, phone numbers or other personal documents.
- Ask for concrete past events before hypothetical improvements. Do not pitch a reminder, assistant or other proposed solution during discovery interviews.
- Record what the respondent says separately from your interpretation. Use quotation marks only for exact words.
- Record lifetime completed booking count for every respondent, even when approximate. State uncertainty.
- Ask what happened when no UC booking followed: no need, another provider, self-service, postponement and unresolved need are different outcomes.
- The interview sample is purposive and small. Its counts cannot estimate Urban Company's retention rate or prove a causal effect.

## Correct 90-Day Classification

The business cohort is every distinct customer whose **first completed core-category booking in the selected month** is their anchor. This is not restricted to new customers or their first-ever booking. InstaHelp is excluded as an anchor category.

The numerator is customers with any later qualifying **completed** booking within 90 days of their anchor, in any category, including InstaHelp. Redos, warranty claims and bookings ending in refund do not count. A booking merely scheduled within the window does not qualify if completion is outside it.

For research, record a reference booking and whether it meets the monthly anchor definition. Do not silently treat every interview reference as a business-metric anchor. Interview grouping is based on self-report, not verified company transactions.

- A qualifying repeat already completed within the window establishes a returner even before day 90.
- No qualifying repeat after at least 90 elapsed days establishes a self-reported mature non-returner, assuming reliable dates and exclusions.
- No qualifying repeat with fewer than 90 elapsed days is **Not yet observable**, not a non-returner.
- Unclear dates or unclear outcomes remain **Unknown**.

August 2026 is an example of a fully matured anchor month by 9 December 2026. Use it for explaining the business metric if helpful; do not invent an August dataset or require respondents to have an August booking without a research reason. Internal transaction data is needed to compute the actual company metric, including timestamp boundary conventions and final refund status.

## Discovery Quality and Bias

The intended engine workflow is: permitted source intake -> provenance and deduplication -> structured evidence-linked extraction -> human-reviewed theme codebook -> opportunity comparison -> golden-set evaluation -> exportable evidence log.

It must extract triggers, expectations, actual decisions, alternatives and unmet needs, not just sentiment. Every insight should trace to source IDs and distinguish a reported behaviour from an inferred hypothesis. Unstated city, household, acquisition route and return behaviour stay Unknown.

Track positive, neutral and negative accounts across different source types. Report per-source denominators and duplicate exclusions. A theme in 10 of 50 included feedback items means **10/50 in this corpus**, not 20% of customers. Company reports are business context and must not be pooled into customer-story prevalence.

Recruit quiet non-returners directly, including people with satisfactory service experiences. Source balancing does not eliminate selection bias, and interviews cannot statistically repair the missing silent population. State the residual limitations.

For the golden set, label about 20 actual items yourself before inspecting the model's predictions. Freeze the codebook and record the human label timestamp. The workbook computes exact agreement on a single primary theme and a separate return-status label. Record n/N and failures, not a vague overall accuracy claim. Preserve a holdout if tuning prompts.

## Recommended Technical Setup

| Component | Recommendation | Why / dependency |
| --- | --- | --- |
| Research records | Private Google Sheets | Familiar to fill and export; no database needed for preparation |
| Discovery engine | Next.js web app with structured text/CSV intake and server-side AI extraction | Testable workflow with evidence IDs, deduplication, uncertainty and exports; automation only through permitted sources |
| AI provider | Google Gemini API | Server-side `GEMINI_API_KEY` and configurable `GEMINI_MODEL`; requires a supported structured-output model and explicit spending limits |
| Hosting | Vercel, subject to current plan terms | Public HTTPS URL; requires your account and deployment authorisation |
| Customer prototype | `nook. / Home, understood` at `/`, with discovery at `/research` | Built from an explicit hypothesis at the user's request; still requires validation |
| Evidence log | One sanitised Google Doc, viewable by anyone with its link | Human-readable provenance, source volumes, golden-set evaluation and corrections |
| Deck | Google Slides or PowerPoint, exported as PDF | Easy to enforce 10 slides, readable fonts and working links |

Do not paste keys into chat or put them in spreadsheets. Configure the API key only in a local environment file or hosting secret settings. Before public deployment, add request/input limits, spend controls, abuse protection, clear data handling and no persistent raw user input by default. Keep private research data out of the public app.

The deployed MVP must have no booking, account-action or professional-messaging capabilities. It may work only from customer-provided information and permitted public information. It must not use discounts, coupons, memberships, pricing changes or professional-management changes.

## Final Submission Checklist

Before choosing the final concept, use the **Concept Comparison** tab in workbook 05. Compare the evidence-backed problem, existing workaround, simplest non-AI alternative, distinctive mechanism, real task, prior products and a falsification test. Originality should improve a real user outcome; it must not depend on manufacturing demand. A chatbot wrapper or a reminder is not automatically a distinctive solution. No score or uniqueness is guaranteed.

- A working public discovery-engine link, not just a screenshot or workbook.
- A working public AI-native MVP link with a real task mentors can attempt.
- One sanitised AI Evidence Log document with anyone-with-link view access, checked while signed out.
- Actual primary research with 5-6 eligible respondents, both returners and non-returners, multiple categories and lifetime booking counts.
- At least three real-task MVP tests with original respondents in the target segment.
- PDF deck named `NL_UrbanCompany.pdf`, fewer than 40 MB, at most 10 slides including any title slide, with no fellow name anywhere.
- Message-led slide titles, accessible contrast, no reliance on colour alone, and working artifact hyperlinks.
- Minimum text size: 14 pt in Google Slides/PPT; 26 in Figma at 1920x1080; 22 in Canva at 1920x1080. Check footnotes too.
- Submission deadline: **13 December 2026, 3:59 PM IST** (10:29 UTC). Leave time for link-access checks and PDF export.

Suggested slide allocation, with final titles rewritten as evidence-backed conclusions:

1. Business metric definition and customer-side outcome decomposition.
2. How the AI discovery engine works, including its test link.
3. Evidence-backed opportunity comparison and bias limits.
4. Interview sample, method and what challenged the AI findings.
5. Target segment, journey scenario, root cause and existing workaround.
6. Solution rationale and its link to the intended product outcome.
7. Functional MVP, real-task flow and deployment link.
8. Actual user-test results and the next iteration.
9. Business metric, leading indicators, agent-tool evaluation and unnecessary-service guardrails.
10. Specific risks, mitigations, remaining evidence gaps and evidence-log link.

These are planning slots, not pre-written conclusions. The repeat-customer NTV figure in the brief must be traced to its actual public document, date and definition before it is presented as a verified fact.
