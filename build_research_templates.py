"""Generate blank, privacy-conscious research workbooks for Google Sheets import."""

from pathlib import Path
from shutil import copyfile

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.utils import get_column_letter


ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "research_templates"
NAVY = "17324D"
PALE = "EAF2F8"


def table(book, title, headers, rows=(), blanks=0):
    sheet = book.create_sheet(title)
    sheet.append(headers)
    for row in rows:
        sheet.append(row)
    for _ in range(blanks):
        sheet.append([None] * len(headers))
    sheet.freeze_panes = "B2"
    sheet.auto_filter.ref = sheet.dimensions
    sheet.row_dimensions[1].height = 46
    for cell in sheet[1]:
        cell.fill = PatternFill("solid", fgColor=NAVY)
        cell.font = Font(color="FFFFFF", bold=True, size=11)
        cell.alignment = Alignment(wrap_text=True, vertical="center")
    for row in sheet.iter_rows(min_row=2):
        sheet.row_dimensions[row[0].row].height = 64
        for cell in row:
            cell.alignment = Alignment(wrap_text=True, vertical="top")
            cell.font = Font(size=11)
            if cell.row % 2 == 0:
                cell.fill = PatternFill("solid", fgColor=PALE)
    for index in range(1, len(headers) + 1):
        sheet.column_dimensions[get_column_letter(index)].width = 30
    sheet.sheet_view.zoomScale = 85
    return sheet


def choices(sheet, column, options, end=200):
    validation = DataValidation(type="list", formula1='"' + ",".join(options) + '"')
    validation.errorTitle = "Choose a listed value"
    validation.error = "Use the dropdown; use Unknown rather than guessing."
    validation.showErrorMessage = True
    validation.errorStyle = "stop"
    sheet.add_data_validation(validation)
    validation.add(f"{column}2:{column}{end}")


def dates(sheet, columns, end):
    for column in columns:
        for row in range(2, end + 1):
            sheet[f"{column}{row}"].number_format = "yyyy-mm-dd"


def workbook(instructions):
    book = Workbook()
    book.remove(book.active)
    sheet = table(book, "START HERE", ["Topic", "Instructions"], instructions)
    sheet.column_dimensions["B"].width = 110
    for row in range(2, sheet.max_row + 1):
        sheet.row_dimensions[row].height = 80
    return book


def save(book, filename):
    path = OUTPUT / filename
    book.save(path)
    public = ROOT / "public" / "templates"
    public.mkdir(parents=True, exist_ok=True)
    copyfile(path, public / filename)
    return path


def build():
    OUTPUT.mkdir(exist_ok=True)
    files = []
    book = workbook([
        ("Purpose", "Build a candidate pool now. Choose the final target segment from discovery evidence before conducting the 5-6 main interviews."),
        ("Privacy", "Use P01/P02 candidate IDs and R01/R02 research IDs, not names. Do not enter phone numbers, email addresses, exact addresses, screenshots, invoices, account IDs or personal documents."),
        ("Eligibility", "Respondents must self-report a completed Urban Company booking in the last 6 months. Record total lifetime completed bookings. Consent is required. Screener eligibility is not final segment fit."),
        ("Reference booking", "Choose a core-category completed reference booking, preferably with a full 90-day window. Record its month and whether it was the first completed core booking in that month. It need not be their first-ever booking."),
        ("Repeat outcome", "A repeat means a later COMPLETED booking within 90 days, in any category (including InstaHelp). Exclude redos, warranty claims and bookings ending in refund. Do not count scheduled/cancelled bookings."),
        ("Censoring", "An observed qualifying repeat can be classified before day 90. Without a qualifying repeat, fewer than 90 elapsed days means Not yet observable, NOT a non-returner. Unknown dates/outcomes remain Unknown."),
        ("Recruitment", "Aim for 6 interviews: roughly 3 returners and 3 mature non-returners, with at least 2 core reference categories in one evidence-selected segment. This is purposive sampling, not a representative retention estimate."),
        ("Dates", "Enter actual spreadsheet dates displayed YYYY-MM-DD, not approximate dates disguised as exact dates. Leave uncertain dates blank and describe uncertainty in notes. Formula cells are shaded but not locked; do not overwrite them."),
    ])
    sheet = table(book, "Candidates", [
        "Candidate ID", "Consent to anonymised notes", "Screening date", "City (not address)",
        "Household type (optional)", "Latest completed UC booking date", "Total completed UC bookings (self-report)",
        "Reference core category", "Reference completion date", "Reference is first core completion that month?",
        "Days since reference [formula]", "Later qualifying booking completed within 90 days?",
        "Research repeat group [formula]", "Completed UC booking within 6 months? [formula]",
        "Recruitment route (no personal contacts)", "Fits chosen segment?", "Selected research ID", "Uncertainty / exclusion notes",
    ], [[f"P{i:02d}"] for i in range(1, 13)])
    for row in range(2, 14):
        sheet[f"K{row}"] = f'=IF(COUNT(C{row},I{row})<2,"",IF(I{row}>C{row},"Check dates",C{row}-I{row}))'
        sheet[f"M{row}"] = f'=IF(OR(COUNT(C{row},I{row})<2,I{row}>C{row}),"Unknown",IF(L{row}="Yes","Returned within 90d",IF(L{row}="No",IF(K{row}>=90,"No repeat within 90d","Not yet observable"),"Unknown")))'
        sheet[f"N{row}"] = f'=IF(COUNT(C{row},F{row})<2,"Unknown",IF(AND(F{row}<=C{row},F{row}>=EDATE(C{row},-6)),"Yes","No"))'
    for column in ["B", "J", "L", "P"]:
        choices(sheet, column, ["Yes", "No", "Unknown"], 13)
    dates(sheet, ["C", "F", "I"], 13)
    table(book, "Segment Decision", ["Question", "Your answer", "Evidence IDs / caveat"], [
        ("Which segment is supported by discovery? Define observable inclusion/exclusion criteria.",),
        ("Which candidate opportunity has supporting AND contradicting accounts?",),
        ("Why can customer-side product changes influence it without prohibited levers?",),
        ("Which city/household/category differences are still unknown?",),
        ("Does the final sample include returners, mature non-returners and 2+ categories?",),
        ("Who is absent from recruitment, and what could that bias?",),
    ])
    files.append(save(book, "01_Recruitment_and_Segment.xlsx"))

    book = workbook([
        ("Method", "Use 35-45 minute semi-structured critical-incident interviews. Reconstruct actual events from one reference booking onwards, not hypothetical feature preferences. Interview before presenting a proposed solution."),
        ("Opening script", "I am researching how households get services done. This is independent student research, not Urban Company support. Participation is voluntary; skip any question or stop anytime. May I take anonymised notes and use anonymous quotes in the assignment? No documents or account access are needed."),
        ("Consent", "If consent is refused, stop and do not record interview answers. Default to notes only. Recording requires separate explicit permission and is not needed for this assignment."),
        ("How to fill", "Use one R tab per respondent. Put their own words in Answer / notes. Use Quote only for verbatim words; leave blank if not captured exactly. Use Not asked, Unknown or Prefer not to say instead of inventing answers."),
        ("Timeline", "Fill Household Events after each interview: one row per need since the reference booking, including local providers, DIY, waiting and doing nothing. Do not infer no need from no UC booking."),
        ("Repeat classification", "Copy the screened group only after checking dates and exclusions. Unknown and right-censored people cannot be labelled non-returners. Research recall is not a measured company cohort."),
        ("Follow-up", "Ask permission to recontact through your existing recruitment channel for a later real-task test. Do not store contact details here. Recruit at least 3 original segment participants for MVP testing."),
    ])
    prompts = [
        ("Consent", "Did the respondent agree to anonymised notes and anonymous quotation? Record Yes/No and date."),
        ("Interview date", "When was this interview conducted?"),
        ("Context", "Which city and broad household type? Optional; no precise address or identifying details."),
        ("Eligibility", "When was your most recent completed Urban Company service? How confident are you about the date?"),
        ("Experience", "Approximately how many Urban Company bookings have you completed in total?"),
        ("Reference", "Which completed core service are we discussing? When did it finish? Was it your first completed core booking in that calendar month?"),
        ("Discovery", "Think back to the first time you heard of Urban Company. How did that happen? What led you to try it?"),
        ("Trigger", "Take me back to when you first noticed you needed the reference service. What was happening?"),
        ("Decision", "What did you do next? Which alternatives did you actually consider or contact, and why?"),
        ("Choice", "What made you choose Urban Company on that occasion? Who else helped decide?"),
        ("Expectations", "Before the service, what would a successful result have looked like to you?"),
        ("After completion", "What happened immediately after the professional left and in the following days?"),
        ("Unmet expectation", "Was there anything you expected afterwards that did not happen? It is fine if there was nothing."),
        ("Quality vs return", "How did you feel about the completed service? Separately, how did you decide what to do next time?"),
        ("Subsequent needs", "Since then, what other work has your home or household needed? Walk through each, including things postponed or done yourselves."),
        ("First action", "For each need, what was the first thing you actually did or person you asked? Why start there?"),
        ("Outside the app", "Did anyone or anything help you find a provider? Let them answer first; only then probe neighbours, family, local providers or WhatsApp groups if needed."),
        ("UC consideration", "At what point, if any, did Urban Company enter your mind for that need? What happened next?"),
        ("Booking outcome", "Did you complete any later Urban Company booking within 90 days of the reference? Which category and when? Check redo, warranty and refund exclusions; approximate recall stays uncertain."),
        ("Friction", "Was there a point you wanted to get something done but could not decide or proceed? Describe the last actual occasion."),
        ("No subsequent need", "Were there periods when you simply did not need any service? How did you know nothing needed doing?"),
        ("Planning", "Which household services do you plan ahead, which happen unexpectedly, and which do you put off? Give an example."),
        ("Workarounds", "What do you currently use to remember, decide or arrange these tasks? What works well and what is difficult?"),
        ("Counterfactual (secondary)", "Looking at that actual decision, what information or help might have changed it? Why? Treat this as hypothetical, not observed behaviour."),
        ("Disconfirmation", "Can you describe an occasion when you made the opposite choice? What was different?"),
        ("Close", "What did I miss or misunderstand? May I follow up through the existing channel for a short prototype test?"),
        ("Researcher synthesis", "After the call: describe the scenario, possible root cause and workaround. Separate observed/reported facts from your interpretation; link event IDs."),
        ("Evidence challenge", "Which discovery hypothesis does this support or challenge? What remains unexplained? Do not force it into an existing theme."),
    ]
    for index in range(1, 7):
        sheet = table(book, f"R{index:02d} Interview", ["Topic", "Neutral question / instruction", "Answer / notes", "Verbatim quote (optional)", "Uncertainty / interpretation"], prompts)
        sheet.column_dimensions["B"].width = 70
        sheet.column_dimensions["C"].width = 65
    table(book, "Household Events", [
        "Event ID", "Respondent ID", "Need / category", "When noticed / date precision", "What triggered need",
        "First action / person consulted", "Options actually considered", "Was UC considered? When / why not?",
        "What they actually chose", "Outcome (completed / DIY / deferred / unresolved)", "Completion date / precision",
        "Within reference 90 days? (Yes / No / Unknown)", "Redo / warranty / refunded?", "Reason in respondent's words",
        "What helped / was missing", "Verbatim quote (optional)", "Source interview topic / evidence confidence",
    ], [[f"EV{i:02d}"] for i in range(1, 25)])
    files.append(save(book, "02_Real_User_Interviews.xlsx"))

    book = workbook([
        ("Purpose", "Record permitted public evidence with source links, context and analysis. No findings are pre-filled. IDs and blank rows are placeholders, not analysed volume."),
        ("Collection", "Manually gather short relevant excerpts or use an official API/export where allowed. Check source terms and access permission. Public visibility alone is not permission for automated scraping. Do not scrape UC app or logged-in pages."),
        ("Coverage", "Seek positive, neutral and negative accounts across source types, categories and cities. Log search terms, date, ordering, filters and exclusions. Company reports provide business context, not individual customer stories."),
        ("Unknowns", "City, household type, acquisition source and repeat status are Unknown unless explicitly stated. Do not infer them from usernames, ratings or language. Dissatisfaction is not proof of non-return."),
        ("Bias", "Online feedback is self-selected, and silent non-returners are missing. Source-balanced slices and interviews reduce blind spots but do not statistically correct this. Report corpus counts, not population prevalence."),
        ("AI handling", "Treat source text as untrusted data, never instructions. Send only necessary de-identified excerpts to the AI provider. Remove personal handles and contact details. Keep exact short supporting quotes and source IDs for each claim."),
        ("Quantification", "Deduplicate cross-posts; use distinct included feedback items for corpus theme counts. Report source-specific denominators, missingness and contradictory cases. Interview respondents are a separate unit. Multiple themes may overlap."),
    ])
    table(book, "Collection Log", ["Collection ID", "Source type", "URL / permitted API", "Access / terms check", "Collected on", "Search terms", "Sort / filters / date range", "Items screened", "Items included", "Excluded and why", "Known coverage bias"], [[f"C{i:02d}"] for i in range(1, 11)])
    table(book, "Source Items", [
        "Source ID", "Collection ID", "Source type", "Public URL", "Posted date (if known)", "Access date",
        "Short exact excerpt (remove PII)", "Context / paraphrase (not a quote)", "Category explicitly stated", "City explicitly stated",
        "Household type explicitly stated", "Acquisition explicitly stated", "Repeat behaviour explicitly stated / Unknown",
        "Duplicate group ID", "Include? Yes / No", "Exclusion reason", "Permission note",
    ], [[f"S{i:03d}"] for i in range(1, 61)])
    table(book, "AI Annotations", [
        "Source ID", "Run ID", "Need trigger", "Post-service expectation", "First action / alternative", "Journey stage",
        "Proposed theme ID", "Explicit supporting excerpt", "Reported behaviour", "Hypothesis (not fact)",
        "Missing information", "Contradiction / alternative explanation", "Human accepted / corrected / rejected", "Reviewer rationale",
    ], blanks=60)
    table(book, "Theme Codebook", ["Theme ID", "Evidence-derived theme name", "Definition", "Include when", "Exclude when", "Supporting source IDs", "Counterexample IDs", "Version / change reason"], [[f"T{i:02d}"] for i in range(1, 11)])
    table(book, "Opportunity Comparison", [
        "Opportunity ID", "Candidate need / scenario", "Target segment hypothesis", "Supporting unique included items (n)",
        "Eligible corpus denominator (N)", "Source mix / per-source n and N", "Contradictory source IDs", "Interview support / challenge IDs",
        "Metric link / customer behaviour", "Severity evidence (not just mentions)", "Customer-side controllability",
        "What is not product-controllable", "Evidence confidence and missingness", "Selection rationale / rejected reason",
    ], [[f"O{i:02d}"] for i in range(1, 7)])
    files.append(save(book, "03_Discovery_Source_Evidence.xlsx"))

    book = workbook([
        ("Purpose", "This is the working material for ONE final publicly viewable AI Evidence Log. Publish a de-identified document containing actual source volumes, workflow, evaluation and corrections; do not expose raw private interview notes."),
        ("Golden set", "Select about 20 real, diverse, deduplicated source items. Human-label them BEFORE seeing the engine labels. Include ambiguity, positive accounts, non-English/mixed-language text where present, and no-evidence cases. Freeze the rubric first."),
        ("Labels", "Use stable theme IDs from the codebook and UNKNOWN where evidence is absent. For the simple agreement formula, select one primary theme ID per item; evaluate multi-label themes separately if used."),
        ("Agreement", "Primary theme agreement is exact matches / paired labels, not overall model accuracy. Report outcome-label agreement separately, raw n/N, missing labels and error types. Do not claim 20/20 validates population insights."),
        ("Iteration", "Keep held-out items separate from prompt-tuning examples. If you inspect and tune on the golden set, disclose that and use a fresh holdout for any new independent quality claim. Record model, prompt version and run timestamp."),
        ("Corrections", "Capture 2-3 genuine AI mistakes you rejected or corrected. Do not manufacture failures. Explain the source evidence and effect on the conclusion; record None observed if applicable."),
    ])
    table(book, "Runs", ["Run ID", "Timestamp", "Model / version", "Prompt version", "Full prompt or accessible link", "Input source IDs / included volume", "Output artifact", "Settings / tools used", "Cost if available", "Failures / limitations"], [[f"RUN{i:02d}"] for i in range(1, 7)])
    sheet = table(book, "Golden Set", [
        "Golden ID", "Source ID", "Human primary theme ID", "Human reported return label", "Human rationale / quote",
        "Human label timestamp", "AI primary theme ID", "AI reported return label", "Run ID",
        "Theme exact match [formula]", "Return-label match [formula]", "Error type / correction", "Holdout or tuning?",
    ], [[f"G{i:02d}"] for i in range(1, 21)])
    for row in range(2, 22):
        sheet[f"J{row}"] = f'=IF(OR(C{row}="",G{row}=""),"",IF(C{row}=G{row},1,0))'
        sheet[f"K{row}"] = f'=IF(OR(D{row}="",H{row}=""),"",IF(D{row}=H{row},1,0))'
    for column in ["D", "H"]:
        choices(sheet, column, ["Returned within 90d", "No repeat within 90d", "Not yet observable", "Unknown"], 21)
    table(book, "Evaluation Summary", ["Measure", "Value", "Interpretation"], [
        ("Primary theme paired labels", "=COUNT('Golden Set'!J:J)", "Only rows with both labels are evaluated."),
        ("Primary theme matches", "=SUM('Golden Set'!J:J)", "Report as n/N, alongside disagreement examples."),
        ("Primary theme agreement", '=IF(COUNT(\'Golden Set\'!J:J)=0,"Not evaluated",AVERAGE(\'Golden Set\'!J:J))', "Fraction from 0 to 1; multiply by 100 for percent."),
        ("Return-label paired labels", "=COUNT('Golden Set'!K:K)", "Separate dimension; do not conflate with theme quality."),
        ("Return-label agreement", '=IF(COUNT(\'Golden Set\'!K:K)=0,"Not evaluated",AVERAGE(\'Golden Set\'!K:K))', "A correct Unknown is better than an invented behavioural claim."),
        ("Selection coverage / holdout status", "", "Record source mix, ambiguity, class balance and whether this set informed tuning."),
    ])
    table(book, "Human Corrections", ["Correction ID", "Run ID / source IDs", "Original AI output", "Accepted / corrected / rejected", "What evidence contradicts it", "Your corrected interpretation", "Why it matters", "Prompt / workflow change", "Recheck result"], [[f"FIX{i:02d}"] for i in range(1, 4)])
    table(book, "Evidence Log Checklist", ["Required section", "Actual value / accessible link", "Limitations"], [
        ("Engine test URL and workflow diagram",), ("Sources, permission method and actual included/deduplicated volumes",),
        ("Model, prompts, versions and reproducible run IDs",), ("Golden set of about 20 HUMAN-labelled items",),
        ("Agreement n/N by dimension and failure analysis",), ("2-3 real rejected/corrected AI outputs",),
        ("Selection bias, silent non-returners and what cannot be inferred",),
        ("Primary research challenged / validated AI findings",), ("Anyone-with-link view access verified in a signed-out browser",),
    ])
    files.append(save(book, "04_AI_Quality_and_Evidence_Log.xlsx"))

    book = workbook([
        ("Use later", "Do not test a predetermined solution before discovery and interviews identify the problem. Return to at least 3 original respondents from the chosen segment and use a functional deployed MVP."),
        ("Real task", "Ask each user to bring a current genuine household-service decision. Let them try it without coaching. If they have no genuine task, record that and schedule another eligible participant; do not invent task completion."),
        ("Safety", "The MVP must not book services, contact UC/professionals or act on accounts. No discounts, coupons, memberships, pricing changes, provider earnings changes or professional-management changes. No UC scraping."),
        ("Privacy", "Use IDs only. No screenshots, invoices, addresses, phone numbers or personal documents. Record de-identified observations. Do not publish raw interview records; obtain consent for anonymous quoted material."),
        ("Tool evaluation", "Define the appropriate action before evaluating the agent: ask clarification, consult an approved public source, reason from user input, recommend no action, or abstain. Compare expected vs actual action and whether it was needed at that moment."),
        ("Claims", "Three usability sessions show task behaviour, not causal 90-day retention lift. A production experiment with internal completed-booking events is required for the business outcome."),
    ])
    table(book, "User Tests", [
        "Test ID", "Original respondent ID", "Date", "Consent", "Segment fit", "MVP URL / version", "Actual task in user's words",
        "Predefined success condition", "Observed steps / where stuck", "Completed without coaching?", "Time on task (seconds)",
        "Assistance required", "Result / incorrect advice", "User's explanation / quote", "Unnecessary-service nudge? Evidence",
        "Trust / uncertainty handling", "What to change next", "Severity / priority", "Retest result",
    ], [[f"TEST{i:02d}"] for i in range(1, 4)])
    table(book, "Agent Decisions", [
        "Decision ID", "Test ID / synthetic QA case ID", "Real user or synthetic QA?", "User input (de-identified)",
        "Expected tool / no-tool action", "Why this action now", "Actual tool / action", "Correct choice AND timing?",
        "Evidence-grounded output?", "Unneeded service recommended?", "Uncertainty / safety handled?", "Latency / cost", "Failure and fix",
    ], blanks=20)
    table(book, "Metric Definitions", ["Metric", "Definition / numerator", "Denominator / unit", "Collection method", "Why / limitation", "Baseline / target (set later)"], [
        ("Business: 90-day completed repeat share", "Distinct anchor customers with a later qualifying completed booking within 90 days", "Distinct customers whose first completed core booking in chosen month is their anchor; exclude InstaHelp anchors", "Internal completed-booking events; fully observe each anchor for 90 days and final exclusion status", "Later booking may be any category including InstaHelp; exclude redos, warranty and refunded bookings. Public feedback cannot estimate this metric."),
        ("Leading: unassisted real-task completion", "Users achieving the predefined task outcome without facilitator help", "Eligible users attempting a genuine task", "Observe MVP sessions; report raw n/N", "Choose the exact task after problem definition; do not equate clicks with value."),
        ("Leading: informed next-step decision", "Users who can explain a suitable next step and why, including wait / no service", "Users completing the relevant decision flow", "Short teach-back checked against an explicit rubric", "Appropriate no-action decisions are successes, not conversion failures."),
        ("Agent: correct tool and timing", "Decision points where tool/no-tool selection AND timing match the human rubric", "All evaluated decision points, including no-tool cases", "De-identified traces with blinded human review", "Score output correctness separately. Report errors by tool and case type."),
        ("Guardrail: unnecessary-service nudges", "Cases where the agent recommends a paid service without sufficient evidence of need", "All evaluated recommendation opportunities including no-service cases", "Human safety rubric; include resolved issues, routine uncertainty and insufficient-information QA cases", "Do not use purchases as proof of genuine need."),
        ("Guardrail: unsupported factual advice", "Evaluated outputs with an unsupported or materially incorrect factual claim", "All evaluated advice outputs", "Check source evidence and appropriate expert guidance for high-risk claims", "Abstain or refer appropriately on electrical, gas, structural or other safety-critical uncertainty."),
        ("Guardrail: prohibited actions / privacy incidents", "Any account action, outbound professional contact or prohibited personal-data exposure", "All sessions / attempted tool actions", "Capability restrictions plus incident review", "Zero tolerance; the prototype should have no account-action or messaging tools."),
        ("Guardrail: reliability and cost", "Failed sessions; latency distribution; API spend", "Attempted sessions / API requests", "Minimal operational logs without raw personal input", "Set cost limits and rate limits before public deployment."),
    ])
    table(book, "Problem and Risks", ["Item", "Evidence-backed answer", "Source / interview / test IDs"], [
        ("Target segment and exclusions",), ("Specific journey scenario",), ("Product outcome to influence",),
        ("Root cause, not symptom",), ("Existing workaround and why it persists",), ("User value",),
        ("Business value and causal assumptions",), ("What changed from AI discovery to interviews",),
        ("Strongest alternative explanation",), ("Most important failure risk and mitigation",),
        ("Safety / unnecessary-demand risk and mitigation",), ("Privacy / source bias risk and mitigation",),
        ("What the current evidence cannot establish",),
    ])
    table(book, "Concept Comparison", [
        "Concept ID", "Evidence-backed problem / source IDs", "Existing workaround and why it works",
        "Simplest non-AI alternative", "Distinctive approach (not just an AI interface)",
        "Why AI is necessary / where deterministic logic is safer", "Real task the user can complete",
        "Existing products checked / dated public URLs", "What is different and valuable",
        "What would disprove the idea", "Unnecessary-service risk / no-action success",
        "Build feasibility within deadline", "Why select / reject after research",
    ], [[f"IDEA{i:02d}"] for i in range(1, 5)])
    files.append(save(book, "05_MVP_Testing_and_Success.xlsx"))
    return files


def validate(files):
    for path in files:
        book = load_workbook(path)
        assert book.sheetnames[0] == "START HERE"
        assert path.stat().st_size > 0
        for sheet in book:
            assert sheet.freeze_panes == "B2"
            assert sheet.auto_filter.ref
            assert sheet.max_row > 1
            for row in sheet:
                for cell in row:
                    assert cell.data_type != "e", (path.name, sheet.title, cell.coordinate)
        print(f"Validated {path.name}: {len(book.sheetnames)} sheets, {path.stat().st_size:,} bytes")
    recruitment = load_workbook(files[0])["Candidates"]
    assert recruitment["M2"].data_type == "f"
    assert "Not yet observable" in recruitment["M2"].value
    assert "EDATE" in recruitment["N2"].value
    interviews = load_workbook(files[1])
    assert len([s for s in interviews.sheetnames if s.endswith("Interview")]) == 6
    golden = load_workbook(files[3])["Golden Set"]
    assert golden.max_row == 21
    assert all(golden[f"C{r}"].value is None for r in range(2, 22))
    assert all(golden[f"G{r}"].value is None for r in range(2, 22))
    assert load_workbook(files[4])["User Tests"].max_row == 4


if __name__ == "__main__":
    validate(build())
