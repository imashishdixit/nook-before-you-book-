# Assignment Narrative: Evidence-Audited Draft

Prepared for the ten-slide deck. This replaces earlier overconfident phrasing. Counts describe a small purposive sample, not customer-wide prevalence. Human-label assistance and unresolved external-source permission must be disclosed.

## Business Metric and Product Outcomes

Pick a month and count each customer once at their first completed core-category booking that month. This is the anchor, not necessarily their first-ever booking. InstaHelp is excluded as an anchor. The numerator is anchor customers with at least one later qualifying completed booking in any category within 90 days; later InstaHelp can count, but redos, warranty claims and refunded bookings do not.

Use a fully observed cohort when reporting the final rate. Existing company baseline data is not available here. Interviews provide self-reported groupings across different reference months, not a measured monthly company rate.

The diagnostic pathway is: a subsequent household need arises; UC is considered; the customer judges whether an offer fits; a booking is made; it completes and qualifies. This is not an estimate obtained by multiplying independent rates. Multiple household jobs and alternative-provider paths exist.

Need timing, price levels, professional staffing and fulfilment are not all customer-side levers. The selected hypothesis focuses on understanding the job-to-offer commitment while a customer is considering a new booking. The current standalone prototype does not bring back people who never encounter it. Proposed in-product placement requires UC integration and is not implemented.

## Discovery and Primary Research

The engine processed 14 selected accounts from a user-pasted Reddit thread. Four further account records from the supplied discussions were retained as context. It also historically processed 32 of 50 App Store entries, but permission or another lawful basis for that automated use/redistribution was not established; this material is not treated as a cleared submission corpus. Company documents are background, not customer records.

Three assistant-reviewed errors are preserved: unsupported 90-day labels, an operational solution outside the allowed professional-management levers, and unverified chemical causation. Source quote matching checks text provenance, not interpretation accuracy.

The user subsequently supplied 20 reference labels. Agreement is 13/20 for stage and 13/20 for return status, labelled AI-assisted and non-blind. All reference return labels are Unknown, so an always-Unknown baseline gets 20/20; the set cannot establish positive/negative return detection accuracy. Do not revive the prior false claim of a blind human holdout.

Six consented interviews were relayed by the user: three self-reported returners and three mature non-returners. Five participants were in Bengaluru, one in Pune. Lifetime booking counts are approximate. The primary research was retrospective critical-incident interviewing: reconstruct the anchor, expectations, outcome, subsequent needs, actual alternatives and decisions. No documents, exact addresses or contacts were requested.

P4 described using a locally recommended AC mechanic after considering UC; P5 checked installation listings before using a building handyman; P6 moved salon services to a community-recommended beautician primarily for price. These are reported later needs, not proof that every need was addressable or exactly dated within the anchor window. P1-P3 returned despite some imperfections, challenging a simplistic bad-experience explanation.

All three non-returners had mixed or negative anchor accounts. A wholly satisfied-anchor non-returner was not established. P6 nevertheless reported good prior UC salon experiences; price-driven switching must not be erased to suit a feature hypothesis.

## Selected Problem Hypothesis

Target existing core-service customers who have identified a genuine new job, are considering an offer, and cannot clearly reconcile its scope and customer responsibilities with their own situation.

They may need to interpret what is included, what materials or preparation fall to them, whether timing works, and what cost remains conditional. This additional decision effort can favour a familiar alternative or deferral. It is a hypothesis supported most directly by P5's reported new-job decision, with related but not equivalent examples in P1, P3 and P6.

Do not claim the app hid information: P6 did not open exclusions, P5 partly recalled material notes and P1 did not confirm balcony coverage. Do not imply that better wording resolves low urgency, rental investment, landlord authority, unavailable slots or cheaper competitors.

User value: a clearer commitment and reusable questions, without an unnecessary purchase. Business hypothesis: when UC actually fits, fewer appropriate repeat opportunities may be lost at consideration. Net incremental repeat lift and economic return remain unmeasured.

## Solution and Alternatives

The current MVP accepts one job and up to three customer-supplied written or recalled offers. Gemini proposes per-area interpretations and source quotations. Rules validate/correct some claims and produce a verdict, booking conditions, alternatives and an editable message. No provider is contacted or booked; no prices, slots or coverage are guaranteed. It can recommend another option or waiting.

Alternatives considered: a generic symptom helper (many interviewees already found the right service), reminders alone (do not remove scope, price or authority constraints), and a plain checklist (simpler and a valid benchmark). The prototype's distinctive mechanism is job-specific, evidence-linked comparison and a reusable decision artefact, not a claim of market-first uniqueness. Superiority over a checklist or general AI has not been established.

The production placement hypothesis is on a relevant UC listing or pre-booking decision flow for an eligible prior customer. The standalone URL demonstrates the interaction, not that integration or an organic re-engagement channel.

## User Testing and Iteration

P1, P2 and P5 attempted their real tasks in two coordinator-reported rounds. Round one: 1/3 unassisted, 0/3 goals fully achieved, 1/3 partly achieved and 2/3 not achieved. Round two: 3/3 unassisted, 0/3 fully achieved and 3/3 partly achieved. Reported comparisons completed, but inconsistencies, message omissions and performance/readability concerns remained.

The coordinator's usability scores moved from 4/7/4 to 8/9/8; they are not participant self-ratings. The same people repeated tasks with changed offers/features, so no causal attribution or population improvement is claimed. Intended WhatsApp calls/bookings are not completed transactions. P1's first input was a sample listing.

The sequence was: general symptom helper -> evidence-informed offer checker -> failed/unclear user tasks -> plain recommendations, conditions, messages and comparison -> technical refinements. Latest refinements were not participant-retested. Rules and fixed seeds do not guarantee consistency or safety.

## Success and Experiment Design

For a future monthly anchor cohort, randomly assign eligible customers before tool exposure. Offer the check in context when treatment users consider another job; retain the current journey for controls. Analyse all assigned eligible customers, not just people who used the checker or received a positive verdict. Observe each anchor for 90 days and apply consistent refund/exclusion handling. Stratify by city, anchor category and prior use. Baseline, traffic, power and minimum detectable effect require internal data and must be specified before the experiment; no lift target is invented here.

Leading measures: participant-defined information-task completion without help; correct distinction between stated terms and unknowns against an independent audit; appropriate next-step decisions. A decision to wait can be successful. Tool-action agreement should cover compare, clarification, safety and no-offer local guidance, with class-specific results. Record raw model errors separately from policy corrections and final output.

Guardrails: false coverage/exclusions, unjustified price or safety certainty, inappropriate paid recommendations in no-need cases, privacy incidents, model failure rate, latency and API spend. A raw wait share should not be forced above an arbitrary threshold; correctness depends on case mix. Clicks, messages, positive verdicts and stated intention are not completed repeat bookings.

## Risks and Submission Gates

- Standalone reach is limited; in-app placement is proposed and requires approval/integration.
- Interpretation can still be wrong despite exact quotes and rules; audit held-out cases and never certify chemical safety.
- Honest comparison may send customers elsewhere; demonstrate net incremental UC benefit before scaling.
- Price, staffing, eligibility and landlord constraints cannot be wished away or changed by this prototype.
- Data remains narrow and self-selected; preserve negative cases and do not estimate city-level effects from 5 versus 1 participants.
- Resolve external-source permission, disclose assisted labelling and update the shared evidence document before submission.
- No fellow name in the deck; maximum ten slides; all slide text at least 14 pt; linked artefacts accessible signed out; PDF under 40 MB.
