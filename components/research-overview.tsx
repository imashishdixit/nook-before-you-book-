import { ArrowRight, ExternalLink } from "lucide-react";
import styles from "./research-overview.module.css";

export function ResearchOverview({ onOpenWorkspace }: { onOpenWorkspace: () => void }) {
  return (
    <section id="study-overview" className={styles.overview} aria-label="Saved study overview">
      <div className={styles.introduction}>
        <div>
          <span className={styles.label}>SAVED STUDY / 11 DECEMBER 2026 / UPDATED <time dateTime="2026-12-13">13 DECEMBER 2026</time></span>
          <h2>Research you can inspect, without running AI.</h2>
          <p>
            A curated summary of the existing study, not a new Gemini result or
            a live customer dataset. Available to every visitor on refresh.
            Private transcripts and uncleared review excerpts are not published here.
          </p>
        </div>
        <a className="secondary-button" href="https://docs.google.com/document/d/1OvTx8cvjMbWjMEzAfKfTmGieWdYUMUq6rPJJ2MGXGpE/edit">
          AI evidence log <ExternalLink size={16} />
        </a>
      </div>

      <dl className={styles.summary}>
        <div><dt>Completed interviews</dt><dd>6<span>User-relayed, purposively recruited; not a representative sample.</span></dd></div>
        <div><dt>Historical discovery records</dt><dd>46<span>14 Reddit + 32 App Store records processed. Not a permission-cleared corpus.</span></dd></div>
        <div><dt>Original participants retested</dt><dd>3<span>All three reported partial goals in round two. No measured retention lift.</span></dd></div>
      </dl>

      <section aria-labelledby="research-salon-update">
        <span className={styles.label}>NEW SOURCE / 13 DECEMBER / ASSISTANT REVIEW ONLY</span>
        <h2 id="research-salon-update">Salon services: a useful contrast, not a proven pattern</h2>
        <p className={styles.description}>
          A newly supplied <a href="https://www.reddit.com/r/TwentiesofIndia/comments/1wjkl1r/i_tried_three_at_home_salon_services_urban/">Reddit salon-services discussion</a>
          {" "}adds four UC-relevant account records and four competitor-only context
          accounts. User-pasted text, not independently fetched or verified.
          Four records are prepared privately for import; none has been processed
          by the Gemini research engine. The historical total above remains 46.
        </p>
        <div className={styles.findings}>
          <article><h3>Urgent availability did not guarantee the same outcome.</h3><p>One group-event account reports fast UC assignment but an average styling result. Another account describes successful UC makeup for a friend on two occasions. Both are useful perspectives, not a platform quality estimate.</p></article>
          <article><h3>Service delivery remains outside Nook&apos;s control.</h3><p>Other accounts report dissatisfaction after a first salon service and repeated cancellations of an unspecified service. Clearer offer wording cannot itself prevent poor execution or cancellations.</p></article>
        </div>
        <p className={styles.caveat}>
          All four 90-day outcomes remain Unknown: the two positive services have
          no stated interval, and future refusal is not observed non-return.
          Competitor comments about product expectations and service discovery
          are not UC findings. This is one selected thread, not eight independent
          sources or verified customers. Prices, authenticity and service dates
          remain unverified. Reuse permission is unknown; raw text, usernames and
          ads are not published here. No new independent human labels are claimed.
        </p>
      </section>

      <section aria-labelledby="research-hairdo-update">
        <span className={styles.label}>SECOND NEW THREAD / 13 DECEMBER / ASSISTANT REVIEW ONLY</span>
        <h2 id="research-hairdo-update">Occasion hair styling: reassurance before deciding</h2>
        <p className={styles.description}>
          A second supplied <a href="https://www.reddit.com/r/TwoXIndia/comments/1y50kci/need_honest_reviews_has_anyone_booked_urban/">Reddit hair-styling discussion</a>
          {" "}adds two records: a prospective customer asking for experiences before
          choosing UC, and one responding account reporting a good hairstyle that
          lasted all day. The respondent&apos;s two comments are grouped, not counted
          as two customers. The original request does not establish a booking.
        </p>
        <p className={styles.caveat}>
          This adds positive counterevidence and a question about peer reassurance,
          not proof of missing reviews, a package-clarity problem or retention lift.
          Both 90-day outcomes remain Unknown. No service dates, city or repeat
          interval were supplied. Across these two salon threads, six UC-relevant
          records are prepared privately, alongside four competitor-only context
          accounts. None was sent to Gemini; reuse permission is unknown. Nook
          does not search reviews or guarantee a stylist&apos;s performance.
        </p>
      </section>

      <section aria-labelledby="research-purifier-update">
        <span className={styles.label}>PRODUCT CONTEXT / RECEIVED 13 DECEMBER</span>
        <h2 id="research-purifier-update">Installation friction is not a completed repeat booking</h2>
        <p className={styles.description}>
          A <a href="https://www.reddit.com/r/IsThisAScamIndia/comments/1uzwip3/never_buying_from_urban_company_again_6_days/">purifier-installation discussion</a>
          {" "}contributes three contextual account records, separate from the
          core-service sample. The complaint describes failed installation
          attempts and a disputed accessory charge; positive replies and the
          author&apos;s own earlier satisfactory repairs provide important contrasts.
          The author explicitly discloses using AI to rewrite the post.
        </p>
        <p className={styles.caveat}>
          The reported accessory and installation charges are not verified
          like-for-like prices. Pressure, accessory necessity and warranty claims
          are unverified. July dates have no year; city-tier anecdotes are not
          population evidence. No eligible completed anchor or 90-day outcome is
          established. Product installation and warranty remain context, not new
          core-service repeats. No Gemini processing; reuse permission unknown.
        </p>
      </section>

      <section aria-labelledby="research-recovery-update">
        <span className={styles.label}>SERVICE RECOVERY AND TRUST / RECEIVED 13 DECEMBER</span>
        <h2 id="research-recovery-update">Some concerns go beyond offer clarity</h2>
        <p className={styles.description}>
          A <a href="https://www.reddit.com/r/HonestBuyerReviews/comments/1uqmpog/urban_companys_deep_clean_nightmare/">deep-cleaning discussion</a>
          {" "}adds two service accounts: dissatisfaction despite a corrective
          cleaning visit, and a separate allegation about electrical workmanship.
          The original author also expresses concern about complaint confidentiality
          and future professional allocation. One other account&apos;s advice about
          excluding a professional is retained as unverified context, not a
          confirmed platform feature.
        </p>
        <p className={styles.caveat}>
          A redo is not a qualifying new repeat. Drainage causation, identity
          disclosure and technical safety claims are unverified; fear of
          retaliation is not evidence that an incident occurred. No electrical
          guidance or workmanship guarantee is inferred. Both 90-day outcomes
          remain Unknown. No Gemini processing; reuse permission unknown.
          This challenges Nook&apos;s limits, rather than proving that clearer
          packages solve service delivery or confidentiality problems.
        </p>
      </section>

      <section aria-labelledby="research-massage-update">
        <span className={styles.label}>MASSAGE AND REASSURANCE / RECEIVED 13 DECEMBER</span>
        <h2 id="research-massage-update">Positive experiences need careful attribution too</h2>
        <p className={styles.description}>
          A <a href="https://www.reddit.com/r/AskWomenIndia/comments/1thvpxm/has_anyone_used_urban_company_services_for_body/">body-massage discussion</a>
          {" "}adds eight records: one prospective customer seeking reassurance
          and seven service-experience accounts, including one about a friend.
          Reported cadence ranges from a single visit to monthly or annual use.
          One commenter explicitly corrects their initial provider attribution:
          their bedding, discount and value comments concerned YesMadam, while
          they report only one good UC service.
        </p>
        <p className={styles.caveat}>
          Cadence and plans are not dated 90-day outcomes; annual spa use does not
          rule out other-category bookings. All eight target labels remain
          Unknown. Perceived safety, therapist tenure, equipment and package
          availability are not independently verified. A separate comment with
          unclear moderation status is retained only as a provenance note; deleted
          content was not reconstructed. No medical recommendation, current
          platform-feature guarantee, Gemini run or independent human labels.
          Reuse permission remains unknown.
        </p>
      </section>

      <section aria-labelledby="research-painting-update">
        <span className={styles.label}>PAINTING PROVIDER CHOICE / RECEIVED 13 DECEMBER</span>
        <h2 id="research-painting-update">A quote raises questions, not proof of hidden costs</h2>
        <p className={styles.description}>
          A <a href="https://www.reddit.com/r/ghaziabad/comments/1sw43r2/need_advice_on_home_painting_urban_company_3bhk/">home-painting discussion</a>
          {" "}adds one prospective customer record asking about finish, timing,
          cleanup, cost and local alternatives after obtaining a UC quote. A
          separate local-painter account is retained as context, not a UC outcome
          or a like-for-like price comparison.
        </p>
        <p className={styles.caveat}>
          The referenced quote screenshot was not supplied. No price, package
          terms, completed UC service or later decision is inferred. Locality and
          contact solicitations are omitted. This motivates questions to test,
          not a verified package defect, actual switching or measured savings.
          Return status Unknown; no Gemini processing; reuse permission unknown.
        </p>
      </section>

      <section aria-labelledby="research-corpus">
        <h2 id="research-corpus">Where the evidence came from</h2>
        <div className={styles.tableScroll} role="region" aria-label="Source provenance table" tabIndex={0}>
          <table>
            <caption>Initial study volumes as of 11 December. Six threads received on 13 December add 17 core-service-relevant records (including pre-booking requests), three product-context records and seven other context account groupings, all assistant-reviewed only. The historical Gemini total remains 46. These are not records loaded into your live workspace.</caption>
            <thead><tr><th scope="col">Source</th><th scope="col">Volume</th><th scope="col">How to interpret it</th></tr></thead>
            <tbody>
              <tr><th scope="row">Primary interviews</th><td>6 interviews</td><td>Three self-reported returners and three mature non-returners. Dates and bookings were not independently verified; this is not a 50% company retention rate.</td></tr>
              <tr><th scope="row">Reddit discussions</th><td>18 selected account records received across 3 threads; 14 processed from 1 thread</td><td>User-pasted transcripts, not live scraping. Strong selection and thread-cluster bias. Reuse rights were not independently verified; no raw excerpts are included here.</td></tr>
              <tr><th scope="row">App Store review feed</th><td>50 entries collected; 32 processed, 18 excluded</td><td>Historical processing only. Automated-use and redistribution permission remains unresolved; these records are not a cleared submission corpus.</td></tr>
              <tr><th scope="row">UC investor documents</th><td>2 documents</td><td>Business context only. Not pooled with customer feedback and not evidence of customer-level prevalence.</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="research-findings">
        <h2 id="research-findings">What changed our thinking</h2>
        <p className={styles.description}>Assistant synthesis of user-relayed interviews. These are bounded hypotheses, not verified causes of non-return.</p>
        <div className={styles.findings}>
          <article><span className={styles.label}>01 / A NEW NEED CAN GO ELSEWHERE</span><h3>Non-return did not always mean no new job.</h3><p>The three selected non-returners described later needs met through alternatives. Price, timing and local relationships mattered, not just dissatisfaction.</p><p className={styles.provenance}>Basis: three non-returner accounts. Approximate event dates and no transaction verification.</p></article>
          <article><span className={styles.label}>02 / IMPERFECTION IS NOT THE WHOLE STORY</span><h3>Some customers returned despite imperfect visits.</h3><p>Three interviewees reported later bookings after issues with an earlier service. This challenges a simple assumption that every service issue prevents return.</p><p className={styles.provenance}>Basis: three returner accounts across different categories. Not proof that service quality is unimportant.</p></article>
          <article><span className={styles.label}>03 / THE WHOLE COMMITMENT MATTERS</span><h3>A listed price does not explain the whole job.</h3><p>Accounts raised material responsibilities, preparation, scheduling and uncertain costs. Some customers struggled to map their actual task onto package wording.</p><p className={styles.provenance}>Basis: interview synthesis. Some examples concerned warranty work or jobs after an already-observed repeat, not the primary metric.</p></article>
          <article><span className={styles.label}>04 / CLARITY HAS LIMITS</span><h3>A good decision can still be to wait or go elsewhere.</h3><p>Nook became a job-to-offer decision aid rather than a general symptom helper. It cannot reduce prices, create slots or make a service available.</p><p className={styles.provenance}>Product hypothesis, not proven retention impact. The strongest direct non-return support for scope/material coordination came from one account.</p></article>
        </div>
      </section>

      <section aria-labelledby="research-retests">
        <h2 id="research-retests">What the prototype tests actually showed</h2>
        <p className={styles.description}>
          The same three original interviewees attempted balcony cleaning, curtain
          cleaning and mosquito-mesh installation tasks. Two rounds were relayed
          by the coordinator, not independently observed by the assistant.
        </p>
        <div className={styles.tableScroll} role="region" aria-label="Reported usability outcomes" tabIndex={0}>
          <table>
            <caption>Three participants per round, not six different participants</caption>
            <thead><tr><th scope="col">Reported outcome</th><th scope="col">Round 1</th><th scope="col">Round 2</th></tr></thead>
            <tbody>
              <tr><th scope="row">Finished without help</th><td>1 / 3</td><td>3 / 3</td></tr>
              <tr><th scope="row">Goal fully achieved</th><td>0 / 3</td><td>0 / 3</td></tr>
              <tr><th scope="row">Goal partly achieved</th><td>1 / 3</td><td>3 / 3</td></tr>
              <tr><th scope="row">Goal not achieved</th><td>2 / 3</td><td>0 / 3</td></tr>
            </tbody>
          </table>
        </div>
        <p className={styles.caveat}>
          Round one included provider and output-format failures. Later comparisons
          and messages helped, but inconsistencies remained. Offers changed and
          participants had prior exposure, so this was not a controlled A/B test.
          No completed post-test bookings or 90-day uplift were measured.
          Version 2.1 received technical checks, not participant retests.
        </p>
      </section>

      <section aria-labelledby="research-ai-review">
        <h2 id="research-ai-review">Where AI needed correction</h2>
        <p className={styles.description}>These historical corrections were made by the assistant against the supplied text and assignment constraints, not by an independent human evaluator.</p>
        <ol className={styles.corrections}>
          <li><h3>Unsupported 90-day outcomes</h3><p>Annual usage, lifetime booking counts and future intent were treated as repeat outcomes. The correction was to keep the target outcome Unknown without a dated qualifying booking window.</p></li>
          <li><h3>An out-of-scope solution</h3><p>AI proposed changes to professional qualification and tool verification. These were rejected because the assignment permits customer-side interventions, not professional-management changes.</p></li>
          <li><h3>Unverified damage causation</h3><p>AI inferred a substance, cause and permanence from an uncertain account. The correction retained the reported concern without presenting that technical explanation as verified fact.</p></li>
        </ol>
        <details className={styles.evaluation}>
          <summary>Reference evaluation: assisted, not independent accuracy</summary>
          <p>
            The saved 20-item, AI-assisted, non-blind reference review produced
            13/20 agreement for journey stage and 13/20 for return status.
            All 20 reference return labels were Unknown: an always-Unknown
            baseline would score 20/20. This cannot establish detection accuracy
            for actual returners or non-returners.
          </p>
          <p>
            Sixteen items came from the permission-unresolved App Store batch.
            Scores are retained only as a historical processing audit. An earlier
            independent-human-agreement claim was withdrawn after assistant-filled
            labels were incorrectly attributed to the user. Later submitted labels
            were already exposed to AI suggestions. Fresh permitted, pre-AI human
            labels are needed for an independent evaluation.
          </p>
        </details>
      </section>

      <section className={styles.references} aria-labelledby="research-links">
        <h2 id="research-links">Source links and study boundaries</h2>
        <ul>
          <li><a href="https://www.reddit.com/r/chennaicity/comments/1wutlrh/do_not_book_urban_company_bathroom_cleaning/">Reddit pilot discussion</a> - historical provenance link, not permission to republish.</li>
          <li><a href="https://uc-investor-reports.s3.ap-southeast-1.amazonaws.com/Urban_Company_Shareholders%27_Letter_and_Results_Q2_FY27.pdf">UC Q2 FY27 shareholder letter and results</a> - business context.</li>
          <li><a href="https://uc-investor-reports.s3.ap-southeast-1.amazonaws.com/Q2%20FY27%20Earnings%20Conference%20Call%20Transcript.pdf">UC Q2 FY27 earnings-call transcript</a> - business context.</li>
        </ul>
        <p>
          The target metric requires internal transaction data: anchor each
          customer on their first eligible completed core booking in a chosen
          month, then count a qualifying completed repeat within 90 days.
          InstaHelp cannot be the anchor; redos, warranty visits and refunded
          bookings are excluded. Non-return requires a mature window.
          This study does not calculate Urban Company&apos;s retention rate.
        </p>
      </section>

      <div className={styles.workspace}>
        <div><h2>Try the discovery engine separately</h2><p>Add your own permitted sources, label them and run a new analysis. Working records are session-only: export before refreshing. They do not change or publish this saved overview.</p></div>
        <button className="primary-button" onClick={onOpenWorkspace}>Open live workspace <ArrowRight size={17} /></button>
      </div>
    </section>
  );
}
