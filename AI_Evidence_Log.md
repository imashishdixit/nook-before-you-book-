# AI Evidence Log: Urban Company 90-Day Repeat Study

**Working draft, updated 12 December 2026; study evidence dated 11 December 2026. Assisted evaluation is reported transparently; external-source permission checks remain unresolved.** Independent student project, not affiliated with Urban Company.

## Important Correction

The previously published claim of **independent, blind human agreement is withdrawn**. After receiving a screenshot whose labels were not legible, the assistant filled the label file and incorrectly attributed those answers to the user. That was not valid human-label provenance.

The user has now explicitly submitted all 20 labels. Recalculation against the saved model outputs gives **13/20 agreement for journey stage and 13/20 for return status**. These are agreement with the submitted, AI-assisted reference, not independent accuracy. Earlier examples and model outputs were already visible, and the submitted labels match the prior assistant-generated reference. Four Reddit items had already been discussed with model corrections. Do not claim the set was labelled before any model exposure or that it is an unseen holdout.

## 1. Testable Links

- [Saved research overview and discovery engine](https://nook-before-you-book.vercel.app/research)
- [Customer MVP](https://nook-before-you-book.vercel.app/)
- [Shared evidence-log document](https://docs.google.com/document/d/1OvTx8cvjMbWjMEzAfKfTmGieWdYUMUq6rPJJ2MGXGpE/edit)

Local changes do not update the shared Google Doc. Replace its earlier text with this corrected version before submission. Public page access was checked earlier; that does not guarantee every future AI request will succeed.

### Always-Visible Research Overview

The website now includes a read-only **Overview** as the default research screen. Its public URL is **https://nook-before-you-book.vercel.app/research**. The implementation is local until the updated website is manually published; the existing public deployment is not automatically updated by these edits. The local preview is **http://localhost:3000/research**.

The overview contains the six-interview aggregate synthesis, historical source volumes and permission limits, two coordinator-relayed usability rounds, three assistant-made AI corrections, assisted/non-blind reference-evaluation caveats, and original source/context links. Its evidence date is 11 December 2026. It is a curated saved study summary, **not a fresh Gemini run, a live customer dataset, or independent validation**.

The summary is bundled with the website and is visible to every visitor on a fresh visit or refresh, without an AI call, browser storage, login or import. No raw interviews, personal identifiers, review excerpts or private research files are included. The live Sources, Findings and Human checks workspace remains separate and session-only: adding records or running analysis does not update or publicly publish the overview. Export working research before refreshing. Future changes to the saved overview require a reviewed website update.

## 2. Workflow and Provenance

The discovery engine accepts researcher-supplied excerpts with source IDs, URLs, collection dates and method notes. It removes normalised exact-text duplicates, asks Gemini for structured annotations and candidate opportunities, then validates source IDs and supporting quotations. Unsupported source IDs or quotations reject the batch. Quote matching is not proof that an interpretation is correct.

Annotations cover journey stage, reported return status, need triggers, expectations, alternatives, uncertainty and evidence-linked opportunity hypotheses. Company documents are context, not individual customer feedback. The discovery prompt/run version is retained in the private raw outputs. Model used in recorded runs: `gemini-3.5-flash-lite`.

The saved Overview is read-only and always available after the updated website is published. The live research workspace is session-only. It does not automatically scrape UC or fetch submitted URLs. Inputs require the researcher's permission attestation. Keep raw interviews and credentials private.

## 3. Corpus: What Was Processed and What Can Be Claimed

| Source | Observed/received | Model processing | Current treatment |
|---|---:|---:|---|
| User-pasted Reddit discussions | 3 threads; 18 selected, de-identified account records | 14 records, all from one bathroom-cleaning thread | Narrow pilot; source selection and cluster bias remain |
| Apple public review feed | 50 entries | 32 selected entries processed | Permission/lawful basis for automated use and redistribution unresolved; do not use as a cleared submission corpus or publish excerpts |
| UC investor documents | Shareholder letter and call transcript | Not pooled with customer annotations | Business context only; no customer prevalence claims |
| Primary research | 6 consented interviews relayed by the user | Assistant synthesis, separate from discovery batches | Retrospective self-report; no transaction verification |

**Historical technical processing total: 46 records.** This is not a claim that all 46 have cleared source-governance checks. The 32 App Store records are kept separately pending resolution. Technical accessibility and non-commercial intent alone do not establish permission; no further automated collection or analysis should occur on that basis.

The Reddit pilot retained 4 records as context only: 2 RO after-sales accounts, 1 unspecified regular-user comment and 1 Snabbit/worker-policy account. The 14 analysed records are not 14 independently sampled threads or verified customers.

Relevant original discussion links:

- [Bathroom-cleaning discussion](https://www.reddit.com/r/chennaicity/comments/1wutlrh/do_not_book_urban_company_bathroom_cleaning/)
- [RO after-sales discussion](https://www.reddit.com/r/india/comments/1url7s1/review_urban_company_ro_m1_experiance_check_it/)
- [Snabbit/housekeeping discussion](https://www.reddit.com/r/NewDelhi/comments/1ugu482/my_experience_with_urban_companysnabbit_maid/)

Direct Reddit fetching did not provide readable post content; the user supplied transcripts. No access challenge was bypassed. The third thread's body discusses Snabbit; do not attribute its allegations to UC. Warranty work and quick-housekeeping anchors have separate scope implications under the brief.

## 4. Submitted Reference Set: Assisted, Not Blind

The user supplied 20 labelled items after the provenance issue was raised. The private record `golden_set_user_submission.json` preserves the supplied labels and reasons. `golden_set_user_agreement.json` compares those exact labels against the original saved predictions; it does not substitute corrected predictions.

| Dimension | Agreement with submitted reference | Interpretation |
|---|---:|---|
| Journey stage | 13/20 (65%) | Agreement with one assisted reference, not ground-truth accuracy |
| Return status | 13/20 (65%) | All 20 submitted reference labels are Unknown |
| Always predict Unknown baseline | 20/20 for return status | The set cannot establish detection accuracy for actual returners/non-returners |

Seven model return labels disagreed with the supplied Unknown reference. Examples included treating yearly use or lifetime counts as proof of a 90-day repeat and treating never-again language as an observed non-repeat. These are useful error cases, but not a representative error-rate estimate. The journey-stage disagreements include legitimate ambiguity about dominant topics; do not label every difference an objectively incorrect interpretation.

Sixteen items originate from the App Store batch with unresolved source-use permission. The score is retained as an audit of historical processing, not a claim that this corpus is cleared for submission or redistribution. A stronger independent evaluation requires fresh permitted material and human labelling before viewing model predictions.

Before reporting a score:

1. Preserve the actual supplied labels, item IDs and rubric. Do not fill missing labels for the user or backdate them.
2. Record any prior exposure to AI answers or examples; do not claim blind independence where it did not occur.
3. Use source material whose intended use is permitted. Do not silently include permission-unresolved records.
4. Score journey stage and return status separately as matches / paired items. Report missing labels and class balance.
5. Distinguish agreement with one labeller from ground-truth accuracy. A set dominated by Unknown cannot establish sensitivity to true returns or non-returns.

For return labels, require evidence of a later qualifying **completed** booking in the 90-day window, or a fully elapsed window without one. Future intent, lifetime booking count, positive sentiment and yearly frequency do not establish the target outcome. Annual cleaning does not rule out a different category booked within 90 days.

## 5. Three Genuine AI Outputs Challenged in the Reddit Pilot

These corrections were made by the **AI assistant against the supplied text and brief**, not recorded as independent human validation. The fellow should review and accept, revise or reject them before claiming personal review.

| Case | Original output | Correction and reason |
|---|---|---|
| Unsupported repeat outcome | A yearly-cleaning account labelled Returned within 90d; other counts/intent also given 90-day labels | Keep target outcome Unknown when the specific qualifying interval is not established. Preserve reported cadence/intent separately. |
| Prohibited solution lever | Category-specific qualification checks and tool verification before dispatching professionals | Outside the assignment's allowed customer-side levers; do not propose changes to professional management. |
| Unverified causation | Permanent fixture damage due to chemical misuse | The commenter said they did not know what substance was used. Record alleged visible change; cause, substance and permanence are unverified. |

Additional corrections: a subreddit is not proof of service city; preferring a local provider is not proof a later transaction occurred; same-job repeat visits are not new qualifying repeat bookings.

The private raw run and review retain source IDs and original outputs, including the rejected interpretations. They should not be replaced with cleaned predictions and presented as what the engine originally produced.

## 6. Bias and Sampling Limits

Public feedback is self-selected. Keeping positive replies helps challenge a complaints-only narrative but does not statistically correct the bias. Excluding short reviews can also favour more detailed complaints. Count sources, records and distinct account groupings separately; do not present corpus percentages as percentages of customers.

Silent non-returners cannot be recovered from public posts alone. Six interviews included three self-reported mature non-returners and three returners, across several categories. This was purposive sampling, not a company cohort measurement. The three-versus-three split is not a 50% retention baseline.

We did **not** establish that none of the interviewees posted reviews. P6 explicitly reported leaving a three-star app rating and comments. Review-posting history was not systematically established for the others.

Five participants were in Bengaluru and one in Pune. Their reference months differ; dates and lifetime counts are approximate. These accounts cannot support population-level city comparisons. Household and category differences can be described qualitatively, not estimated statistically.

All three non-returners described mixed or negative anchor experiences, despite seeking a satisfied non-returner. Positive prior category experiences exist, but are not equivalent to a wholly satisfied anchor case. Report the gap instead of relabelling satisfaction.

## 7. How Primary Research Changed the Direction

- P1-P3 reported qualifying returns despite imperfect prior visits. Service imperfection alone is not a complete explanation of behaviour.
- P4 described a new AC need and explicitly considered UC before using a building referral. P5 checked UC for installation jobs, then selected a handyman. P6 switched salon services primarily for a cheaper community-recommended option.
- These accounts suggest different barriers: scope/material responsibilities, total cost and effort, appointment fit, local relationships and price. They do not establish a single universal root cause.
- Current deferred tasks often occur after the old anchor window. Extra jobs for someone who already returned do not change that anchor's binary outcome. Warranty fixes are excluded from the primary metric.
- The general symptom-helper prototype was therefore narrowed to a booking-fit decision aid. Its value and its incremental effect on UC repeat completions remain hypotheses.

## 8. MVP Task Testing and Iteration

The user relayed two rounds with P1, P2 and P5. The assistant did not independently observe them.

| Measure | Round 1 | Round 2 |
|---|---:|---:|
| Participants finishing without help | 1/3 | 3/3 |
| Reported goals fully achieved | 0/3 | 0/3 |
| Reported goals partly achieved | 1/3 | 3/3 |
| Reported goals not achieved | 2/3 | 0/3 |

Round 1 exposed provider outages, invalid output formats, generic questions and confusing navigation. Round 2 added verdicts, conditions, messages and offer comparison. All specified comparisons were reported to complete, but rating inconsistencies, message omissions, readability and performance concerns remained. The input offers changed, and the participants had used the tool before, so this is not a controlled A/B experiment.

The 4/7/4 and 8/9/8 usability ratings were the coordinator's assessments, not independent participant self-ratings. No actual post-test service bookings or 90-day lift were reported. Intended next steps are not completed transactions. P1 used a sample listing in round 1; provider terms in tests are not verified UC policy.

Version 2.1 changes were technically checked after that feedback, not participant-retested. A low temperature and fixed seed do not guarantee deterministic model outputs. Provider statements such as child-safe products are not safety certification; generic standard detergents do not prove danger or suitability.

## 9. Company Context and the 84% Figure

- [UC investor-relations page](https://www.urbancompany.com/investor-relations)
- [Q2 FY27 shareholder letter and results](https://uc-investor-reports.s3.ap-southeast-1.amazonaws.com/Urban_Company_Shareholders%27_Letter_and_Results_Q2_FY27.pdf)
- [Q2 FY27 earnings-call transcript](https://uc-investor-reports.s3.ap-southeast-1.amazonaws.com/Q2%20FY27%20Earnings%20Conference%20Call%20Transcript.pdf)

These are business context, not customer accounts. Published annual cohort NTV measures must not be substituted for the brief's 90-day customer-repeat share. The brief's approximately 84% repeat-customer NTV figure was not independently corroborated in the inspected documents; omit it or explicitly attribute it to the assignment brief.

## 10. Submission Gates

- Describe the submitted evaluation as AI-assisted/non-blind; use fresh permitted human-labelled material for any independent accuracy claim.
- Resolve source permissions or replace uncleared material; do not claim non-commercial use automatically grants rights.
- Update the shared Google Doc to match these corrections.
- Keep raw interviews, identifiers and credentials out of public source repositories.
- Retain known errors, negative findings and partial task outcomes. Do not claim measured retention lift, guaranteed safety or maximum marks.
