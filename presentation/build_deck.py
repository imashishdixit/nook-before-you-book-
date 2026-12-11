"""Build an evidence-audited, editable ten-slide deck and matching vector PDF."""

from pathlib import Path
import json
import re

from pptx import Presentation
from pptx.util import Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from pypdf import PdfReader
import pypdfium2 as pdfium
from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
OUT = Path(__file__).resolve().parent
W, H = 960, 540
PAPER = "F7F4EC"
INK = "172D2A"
BLUE = "234FD4"
MUTED = "4C5A54"
LINE = "BBC6BD"
PALE = "E8EEE7"
WHITE = "FFFFFF"
AMBER = "715319"
WARN = "F3E8CB"
MVP = "https://nook-before-you-book.vercel.app/"
ENGINE = MVP + "research"
EVIDENCE = "https://docs.google.com/document/d/1OvTx8cvjMbWjMEzAfKfTmGieWdYUMUq6rPJJ2MGXGpE/edit"
FONT_DIR = Path("/System/Library/Fonts/Supplemental")

for name, filename in [
    ("Body", "Arial.ttf"), ("BodyBold", "Arial Bold.ttf"),
    ("Display", "Georgia.ttf"), ("DisplayItalic", "Georgia Italic.ttf"),
]:
    pdfmetrics.registerFont(TTFont(name, str(FONT_DIR / filename)))


def wrap(text, width, font, size):
    lines = []
    for paragraph in text.split("\n"):
        if not paragraph:
            lines.append("")
            continue
        current = ""
        for word in paragraph.split():
            candidate = f"{current} {word}".strip()
            if current and pdfmetrics.stringWidth(candidate, font, size) > width:
                lines.append(current)
                current = word
            else:
                current = candidate
        lines.append(current)
    return lines


class Deck:
    def __init__(self):
        self.ppt = Presentation()
        self.ppt.slide_width, self.ppt.slide_height = Pt(W), Pt(H)
        self.ppt.core_properties.title = "nook. | Urban Company Consumer Growth | Working Draft"
        self.ppt.core_properties.subject = "90-day repeat-booking case study"
        self.ppt.core_properties.author = ""
        self.ppt.core_properties.last_modified_by = ""
        self.ppt.core_properties.comments = "Evidence-audited working draft; source-permission and assisted-evaluation caveats are explicit."
        self.pdf_path = OUT / "NL_UrbanCompany.pdf"
        self.pdf = canvas.Canvas(str(self.pdf_path), pagesize=(W, H), pageCompression=1)
        self.pdf.setTitle("nook. | Urban Company Consumer Growth | Working Draft")
        self.pdf.setAuthor("")
        self.pdf.setSubject("Ten-slide case study; no claim of measured retention lift")
        self.slide = None
        self.n = 0
        self.text_records = []
        self.links = []

    def rect(self, x, y, w, h, fill, stroke=None, radius=False):
        assert x >= 0 and y >= 0 and x + w <= W + .1 and y + h <= H + .1
        shape = self.slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE, Pt(x), Pt(y), Pt(w), Pt(h))
        shape.fill.solid()
        shape.fill.fore_color.rgb = RGBColor.from_string(fill)
        if stroke:
            shape.line.color.rgb = RGBColor.from_string(stroke)
            shape.line.width = Pt(.7)
        else:
            shape.line.fill.background()
        self.pdf.setFillColor(HexColor("#" + fill))
        self.pdf.setStrokeColor(HexColor("#" + (stroke or fill)))
        self.pdf.setLineWidth(.7)
        self.pdf.rect(x, H - y - h, w, h, stroke=bool(stroke), fill=1)

    def line(self, x1, y1, x2, y2, color=LINE, width=.8):
        shape = self.slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Pt(x1), Pt(y1), Pt(x2), Pt(y2))
        shape.line.color.rgb = RGBColor.from_string(color)
        shape.line.width = Pt(width)
        self.pdf.setStrokeColor(HexColor("#" + color))
        self.pdf.setLineWidth(width)
        self.pdf.line(x1, H - y1, x2, H - y2)

    def text(self, text, x, y, w, h, size=17, color=INK, bold=False, serif=False, italic=False, align="left", link=None):
        assert size >= 14, (self.n, text, size)
        font = "DisplayItalic" if serif and italic else "Display" if serif else "BodyBold" if bold else "Body"
        lines = wrap(text, w, font, size)
        leading = size * 1.22
        assert len(lines) * leading <= h + .5, (self.n, text, len(lines), round(len(lines)*leading, 1), h)
        assert x >= 0 and y >= 0 and x + w <= W + .1 and y + h <= H + .1
        shape = self.slide.shapes.add_textbox(Pt(x), Pt(y), Pt(w), Pt(h))
        tf = shape.text_frame
        tf.clear()
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = Pt(0)
        tf.word_wrap = False
        tf.vertical_anchor = MSO_ANCHOR.TOP
        for index, line in enumerate(lines):
            paragraph = tf.paragraphs[0] if index == 0 else tf.add_paragraph()
            paragraph.space_before = paragraph.space_after = Pt(0)
            paragraph.line_spacing = Pt(leading)
            paragraph.alignment = {"left": PP_ALIGN.LEFT, "center": PP_ALIGN.CENTER, "right": PP_ALIGN.RIGHT}[align]
            run = paragraph.add_run()
            run.text = line
            run.font.name = "Georgia" if serif else "Arial"
            run.font.size = Pt(size)
            run.font.bold = bold
            run.font.italic = italic
            run.font.color.rgb = RGBColor.from_string(color)
            if link:
                run.hyperlink.address = link
                run.font.underline = False
            self.pdf.setFont(font, size)
            self.pdf.setFillColor(HexColor("#" + color))
            dx = x
            if align == "center": dx += (w - pdfmetrics.stringWidth(line, font, size)) / 2
            if align == "right": dx += w - pdfmetrics.stringWidth(line, font, size)
            self.pdf.drawString(dx, H - y - size - index * leading, line)
        if link:
            self.pdf.linkURL(link, (x, H-y-len(lines)*leading, x+w, H-y), relative=0, thickness=0)
            self.links.append({"slide": self.n, "label": text, "url": link})
        self.text_records.append({"slide": self.n, "text": text, "fontSize": size, "box": [x,y,w,h]})

    def label(self, text, x, y, w, fill=PALE, color=INK):
        self.rect(x, y, w, 28, fill)
        self.text(text, x+10, y+5, w-20, 20, 14, color, bold=True)

    def button(self, label, url, x, y, w, fill=BLUE):
        self.rect(x, y, w, 38, fill)
        self.text(label, x+12, y+9, w-24, 22, 16, WHITE, bold=True, link=url)

    def new(self, section, title, notes, footer_label="Working evidence log", footer_url=EVIDENCE):
        if self.n: self.pdf.showPage()
        self.n += 1
        self.slide = self.ppt.slides.add_slide(self.ppt.slide_layouts[6])
        self.rect(0, 0, W, H, PAPER)
        self.text(f"{self.n:02d} / {section.upper()}", 44, 20, 410, 21, 14, MUTED, bold=True)
        self.text("nook. / URBAN COMPANY CASE STUDY", 490, 20, 426, 21, 14, MUTED, align="right")
        self.text(title, 44, 56, 872, 76, 30, INK, serif=True)
        self.line(44, 500, 916, 500)
        self.text("WORKING DRAFT / DECEMBER 2026", 44, 508, 310, 20, 14, MUTED)
        self.text(footer_label, 382, 508, 410, 20, 14, BLUE, link=footer_url)
        self.text(f"{self.n:02d} / 10", 834, 508, 82, 20, 14, MUTED, align="right")
        frame = self.slide.notes_slide.notes_text_frame
        frame.text = notes
        for paragraph in frame.paragraphs:
            for run in paragraph.runs:
                run.font.size = Pt(14)
                run.font.name = "Arial"

    def save(self):
        assert self.n == 10
        self.pdf.save()
        path = OUT / "NL_UrbanCompany.pptx"
        self.ppt.save(path)
        return path


def build():
    OUT.mkdir(exist_ok=True)
    # Do not read private names, contacts or credentials into presentation content.
    audit = json.loads((ROOT / "research_inputs/golden_set_user_agreement.json").read_text())
    assert audit["n"] == 20 and audit["stageMatches"] == 13 and audit["returnMatches"] == 13
    r1 = json.loads((ROOT / "research_inputs/mvp_feedback_round_01.json").read_text())
    r2 = json.loads((ROOT / "research_inputs/mvp_feedback_round_02.json").read_text())
    assert r1["counts"]["reportedUnassistedSessions"] == 1
    assert r2["counts"]["unassisted"] == 3 and r2["counts"]["goalFullyAchieved"] == 0
    d = Deck()

    d.new("Business outcome", "Win the next suitable booking, not another app open.",
          "Source: assignment brief. Monthly cohort includes existing customers, not only new users. Anchor is the first completed core-category booking in the selected month. InstaHelp cannot be an anchor but can be a later qualifying repeat. Repeat exclusions are redos, warranty claims and refunded bookings. Use fully observed 90-day windows. No actual company retention baseline or lift was supplied or measured. The brief's 84% repeat-NTV figure is omitted because it was not independently corroborated.")
    d.text("90", 45, 150, 190, 115, 86, BLUE, serif=True)
    d.text("DAYS TO A QUALIFYING REPEAT", 48, 266, 190, 58, 16, BLUE, bold=True)
    d.text("Help a customer act on a genuine next need. Do not manufacture demand.", 48, 340, 190, 120, 19, INK)
    d.label("PRIMARY BUSINESS METRIC", 282, 151, 306)
    d.text("Anchor customers with a later qualifying completed booking within 90 days", 282, 195, 620, 54, 21, INK, bold=True, align="center")
    d.line(286, 258, 902, 258, INK, 1.2)
    d.text("All distinct customers with a monthly core-service anchor", 282, 271, 620, 52, 20, INK, align="center")
    d.text("Anchor: first completed core booking in the month; not first-ever use. InstaHelp anchors excluded.", 282, 343, 620, 48, 17, MUTED)
    d.text("Repeat: any later category can count, including InstaHelp. Redos, warranty claims and refunds do not.", 282, 402, 620, 48, 17, MUTED)

    d.new("Metric decomposition", "Reduce decision friction without manufacturing demand.",
          "This is a diagnostic pathway, not an estimated multiplication of independent rates. Customers can have multiple needs and take different routes. Customer-side influence is strongest at recognition/consideration and offer interpretation. Actual need timing, price levels, professional staffing and fulfilment cannot simply be changed under the brief. In interviews, subsequent need, UC consideration and provider choice are retrospective accounts; they do not estimate stage conversion rates. Production measurement would require internal consideration, booking and completed-order events.")
    steps = [("A", "A genuine need", "Season, event, wear or breakdown.", "Mostly contextual"), ("B", "UC is considered", "Habit, referral or a deliberate search.", "Partly influenceable"), ("C", "The offer fits", "Scope, effort, timing and cost make sense.", "Selected lever"), ("D", "Work completes", "Booked, delivered and not excluded.", "Shared / operational")]
    for i, (number, title, body, control) in enumerate(steps):
        x = 44 + i * 223
        d.rect(x, 151, 203, 180, BLUE if i == 2 else WHITE, LINE if i != 2 else None)
        col = WHITE if i == 2 else INK
        d.text(number, x+16, 166, 170, 30, 22, col, bold=True)
        d.text(title, x+16, 204, 174, 52, 20, col, bold=True)
        d.text(body, x+16, 263, 174, 58, 16, col)
        d.text(control, x, 343, 203, 43, 15, BLUE if i == 2 else MUTED, bold=True)
    d.rect(44, 405, 872, 70, PALE)
    d.text("Decision boundary", 60, 419, 190, 24, 17, INK, bold=True)
    d.text("Ask, compare, wait or choose another provider can all be appropriate. A click, claim or cancelled visit is not a qualifying repeat.", 260, 417, 637, 49, 17, INK)

    d.new("Discovery engine", "Discovery reveals hypotheses; repeat labels need scepticism.",
          "Live engine: " + ENGINE + "\nSource records: research_inputs/reddit_batch_01.json, reddit_pilot_gemini_run.json and reddit_pilot_review.json. Fourteen selected accounts from one Reddit thread were analysed; 18 account records from three user-supplied discussions were screened/grouped. Thirty-two of fifty App Store entries were also processed historically, but automated-use/reuse permission was not established: do not treat these as a cleared submission corpus or reproduce their excerpts here. Two company documents are background only. Submitted labels arrived after AI examples and outputs were exposed. Agreement is 13/20 on each of two dimensions, not independent accuracy; all return reference labels are Unknown, so always-Unknown scores 20/20. Three genuine assistant-reviewed correction cases: unsupported return timing, professional-management intervention outside scope, and unverified chemical causation. Source balance cannot recover silent customers; interviews address a different sample and do not statistically debias the corpus.", "Try the discovery engine", ENGINE)
    flow = ["Source + method", "Deduplicate", "Gemini + quotes", "Challenge claims", "Compare needs"]
    for i, label in enumerate(flow):
        x = 44+i*178
        d.rect(x, 146, 160, 48, INK if i == 2 else PALE)
        d.text(label, x+10, 158, 140, 30, 15, WHITE if i == 2 else INK, bold=True, align="center")
        if i < 4: d.text(">", x+163, 157, 14, 25, 16, BLUE, bold=True)
    d.text("A narrow, traceable pilot", 44, 215, 410, 28, 21, INK, bold=True)
    d.text("14 analysed Reddit accounts / one thread\n6 interviews, analysed separately\n2 company documents for context", 44, 255, 420, 82, 17, INK)
    d.text("32 App Store records were also processed; source-use permission remains unresolved.", 44, 348, 420, 62, 16, AMBER)
    d.text("The audit must challenge the model", 500, 215, 416, 28, 21, INK, bold=True)
    for y, label, body in [(254, "Timing invented", "Yearly use is not proof of a 90-day repeat."), (307, "Wrong intervention", "Professional vetting is outside allowed levers."), (360, "Cause overstated", "Reported damage is not a verified chemical cause.")]:
        d.text(label, 500, y, 180, 24, 16, BLUE, bold=True)
        d.text(body, 500, y+23, 416, 26, 15, MUTED)
    d.rect(44, 430, 872, 49, WARN)
    d.text("Assisted reference audit: 13/20 agreement per dimension; NOT blind accuracy.", 56, 437, 850, 21, 16, AMBER, bold=True)
    d.text("All return labels were Unknown: the always-Unknown baseline is 20/20.", 56, 459, 850, 18, 14, AMBER)

    d.new("Primary research", "Six accounts show new jobs moving to familiar alternatives.",
          "Sources: research_inputs/interviews/P1.json through P6.json. Consent for anonymous notes/quotes was relayed by the user; the assistant did not independently observe or record interviews. Retrospective critical-incident method reconstructed reference booking, expectations, outcome and subsequent job decisions. No invoices, addresses, phone numbers or screenshots requested; volunteered neighbourhoods omitted. P6's June date was recalled as about 13 or 14 June, inside six months at the 11 December interview. Groups use different anchor months and are not a common company cohort. P4's September AC and P5's later installation jobs were described in the post-anchor three-month discussion but lack precise event dates; avoid asserting precise boundary calculations. All three non-return anchors had mixed/negative experiences; no wholly satisfied-anchor non-returner is established. Five participants in Bengaluru, one in Pune; no city-level inference.")
    widths = [50, 220, 95, 105, 402]
    headers = ["ID", "Monthly anchor", "Month", "Lifetime", "Reported outcome"]
    x = 44
    for label, width in zip(headers, widths):
        d.rect(x, 145, width, 33, INK)
        d.text(label, x+9, 153, width-18, 23, 15, WHITE, bold=True)
        x += width
    rows = [
        ("P1", "Bathroom cleaning", "Nov", "~8", "Return: geyser repair ~3 weeks later"),
        ("P2", "Purifier service", "Oct", "~4-5", "Return: sofa cleaning in November"),
        ("P3", "Pest control", "Sep", "~10", "Return: chimney cleaning in 7-8 weeks"),
        ("P4", "Washing-machine repair", "Jul", "~3", "No UC repeat; later AC job went local"),
        ("P5", "Furniture assembly", "Aug", "~4", "No UC repeat; installations went local"),
        ("P6", "Full-home cleaning", "Jun", "~7-8", "No UC repeat; salon work went local"),
    ]
    for i, row in enumerate(rows):
        y, x = 178+i*41, 44
        for value, width in zip(row, widths):
            d.rect(x, y, width, 41, WHITE if i%2 == 0 else PALE)
            d.text(value, x+9, y+11, width-18, 29, 16, BLUE if x == 44 else INK, bold=x == 44)
            x += width
    d.text("5 Bengaluru / 1 Pune. Histories and counts are self-reported and approximate.", 44, 439, 872, 21, 15, MUTED)
    d.text("Different reference months: the 3:3 sampling split is NOT a measured 50% retention rate.", 44, 465, 872, 20, 14, AMBER, bold=True)

    d.new("Problem definition", "Target the work of translating a package into a real job.",
          "Chosen problem is a bounded hypothesis, not the sole root cause of non-return. Segment: previous core-service customers with a specific new task, considering an offer, whose scope/customer responsibilities remain unclear. P5 Q13-Q14 is the strongest direct non-return choice evidence: checked UC installation listings, then selected a building handyman for timing/material coordination. P1 balcony scope concern is a later extra-job case after an already-observed repeat; P3's unclaimed warranty work is excluded from the metric; P6 mainly switched salon providers for price, which is outside permitted interventions. Root cause may involve salience/interpretation rather than missing information: P6 did not open exclusions and P5 partly recalled notes. Current raw UC listings were not verified. Do not claim all customers share this problem or that clarity removes actual labour, budget, availability or landlord constraints. P5 quote is from Q14 as relayed by the user.")
    d.label("TARGET SEGMENT", 44, 145, 190)
    d.text("Previous UC customers comparing offers for a specific, non-emergency job.", 44, 192, 415, 100, 25, INK, serif=True)
    d.text("The burden: reconcile included work, customer-supplied materials, preparation, timing and conditional costs.", 44, 295, 415, 90, 18, MUTED)
    d.rect(500, 145, 416, 220, WHITE)
    d.text('"It just felt like more things to buy and figure out, so I closed the app."', 520, 167, 376, 136, 25, BLUE, serif=True, italic=True)
    d.text("P5 / installation listing check", 520, 320, 376, 23, 15, MUTED, bold=True)
    d.text("Existing workarounds: building referrals, direct calls, DIY and postponement.", 500, 387, 416, 61, 17, INK)
    d.rect(44, 440, 415, 43, PALE)
    d.text("User: less effort and fewer wrong bookings. UC hypothesis: fewer decision-stage losses.", 55, 447, 392, 35, 14, INK, bold=True)
    d.text("Boundary: clearer wording cannot fix price, capacity or decision authority.", 500, 451, 416, 35, 14, AMBER, bold=True)

    d.new("Solution rationale", "One job brief makes competing offers easier to judge.",
          "Current implementation: user enters job, priorities, city context and readiness/responsibility; supplies up to three written or recalled offers. Gemini proposes per-area interpretations with quotations; fixed rules check/correct some findings and derive a verdict. Rules depend on model interpretations and heuristic language cues; they do not guarantee truth or determinism. Recommendations and messages are editable/inspectable; no provider is contacted, no account is accessed, no booking or purchase occurs. Existing symptoms helper at /care preceded research; the main product evolved after interviews and usability feedback. A plain checklist and generic AI remain legitimate benchmarks: no measured superiority or global novelty claim is made.")
    stages = [("1", "Your job", "Outcome + household conditions"), ("2", "Actual offers", "Written text or labelled recollection"), ("3", "Evidence check", "Scope, materials, timing, cost + limits"), ("4", "Next decision", "Conditions + options + editable message")]
    for i, (number, title, body) in enumerate(stages):
        x = 44+i*223
        d.text(number, x, 148, 203, 43, 30, BLUE, serif=True)
        d.text(title, x, 199, 203, 27, 19, INK, bold=True)
        d.text(body, x, 239, 192, 70, 17, MUTED)
        d.line(x, 322, x+203, 322, LINE)
    alternatives = [("Not another reminder", "A cue cannot remove price, scope or household constraints."), ("Not a general diagnosis", "Interviewees often found existing service categories themselves."), ("Must beat a checklist", "AI adds value only if it reduces effort or mistakes with real offer text.")]
    for i, (title, body) in enumerate(alternatives):
        x = 44+i*298
        d.text(title, x, 350, 276, 26, 18, BLUE, bold=True)
        d.text(body, x, 390, 276, 78, 17, INK)
    d.text("AI proposes interpretations. Rules constrain them. The customer decides.", 44, 476, 872, 18, 14, BLUE, bold=True)

    d.new("Functional MVP", "The MVP gives a next step, not just a list of unknowns.",
          "Example is based on the coordinator's balcony input: job 'i just want to clean my balcony', priority morning, provider wording 'charging for whole house'. This is an illustration of the implemented interaction, not a verified UC package or a new participant test. The live app accepts supplied offers and does not fetch UC listings or search providers. Proposed production entry point: an in-context check on a UC listing/pre-booking screen for a previously served customer; it is NOT actually integrated into UC. The standalone site demonstrates the mechanism, not organic re-engagement. Other valid outcomes include ask, compare another offer, agree with another decision-maker, or wait. Safety and prices cannot be certified from copied wording.", "Open the functional MVP", MVP)
    d.rect(44, 145, 516, 323, WHITE, LINE)
    d.label("ILLUSTRATIVE BALCONY CHECK", 62, 162, 312)
    d.text("Don't book this as written.", 64, 208, 478, 74, 28, INK, serif=True)
    d.text("The supplied wording charges for the whole house; your job is only the balcony.", 64, 282, 470, 67, 18, INK)
    d.text("Confirm first", 64, 361, 440, 26, 18, BLUE, bold=True)
    d.text("Balcony-only scope. Full total. Morning slot.", 64, 400, 470, 49, 18, INK)
    d.text("Evidence, then agency", 596, 148, 320, 31, 23, INK, bold=True)
    d.text("See the quoted clause.\nCompare another real offer.\nEdit a message yourself.\nChoose to book, ask or wait.", 596, 199, 320, 127, 19, INK)
    d.button("Try the live MVP", MVP, 596, 354, 280)
    d.text("No scraping, messages, bookings or price guarantees.", 596, 408, 320, 58, 16, MUTED)
    d.text("Proposed placement: UC listing / pre-booking flow. Standalone demo is not that integration.", 44, 474, 872, 18, 14, MUTED)

    d.new("User testing", "Three retests ran unaided; all goals remained partial.",
          "Sources: research_inputs/mvp_feedback_round_01.json and mvp_feedback_round_02.json, both coordinator-relayed rather than independently observed. Round-one unassisted 1/3; fully achieved 0/3, partial 1/3, not achieved 2/3. Round-two unassisted 3/3; fully achieved 0/3, partial 3/3. User feedback specified successful A-only and A+B comparisons for each participant and mentioned a slower three-offer run; do not reduce this to a precisely audited total error rate. Coordinator ratings (not participant self-ratings) were P1 4 to 8, P2 4 to 8, P5 7 to 9. Offers and functionality changed, and participants were familiar with the flow: not a controlled A/B experiment. P1 originally used a sample listing; quote authenticity is not verified. Proposed next actions are not completed bookings. Version 2.1 fixes have technical checks but no participant retest.")
    d.label("REPORTED UNASSISTED COMPLETION", 44, 145, 460)
    d.text("1 / 3", 44, 187, 170, 70, 50, MUTED, serif=True)
    d.text("to", 226, 208, 60, 31, 20, MUTED)
    d.text("3 / 3", 306, 187, 198, 70, 50, BLUE, serif=True)
    d.text("Round 1", 44, 264, 170, 24, 16, MUTED)
    d.text("Round 2", 306, 264, 198, 24, 16, MUTED)
    d.rect(554, 145, 362, 148, PALE)
    d.text("3 / 3", 574, 161, 322, 65, 45, INK, serif=True)
    d.text("goals partly achieved in round two", 574, 232, 322, 48, 18, INK)
    d.text("What changed", 44, 322, 410, 26, 20, INK, bold=True)
    d.text("Added verdicts, comparisons and messages. Coordinator ratings improved; inconsistencies remained.", 44, 362, 418, 70, 18, INK)
    d.text("Original interviewees retested: P1 - balcony cleaning; P2 - curtain cleaning; P5 - mosquito-mesh installation.", 44, 435, 418, 60, 14, MUTED)
    d.text('"Finally it told me balcony is extra..."', 520, 323, 396, 71, 25, BLUE, serif=True, italic=True)
    d.text("P1 retest, excerpt as relayed", 520, 407, 396, 22, 15, MUTED)
    d.text("0/3 goals fully achieved. No bookings or retention lift observed.", 520, 443, 396, 43, 14, AMBER, bold=True)

    d.new("Success metrics", "Measure incremental repeat completion, not confidence alone.",
          "Proposed experiment, not implemented. Randomise eligible customers at their monthly core anchor, treatment versus current journey. Expose the tool only in the relevant new-job decision moment. Keep all assigned eligible customers in the intent-to-treat analysis, including those who never use the tool. Compare qualifying 90-day repeat shares after full observation and consistent refund treatment; stratify by city, anchor category and prior use. Do not compare only tool users or condition the primary analysis on a fits verdict. Baseline, sample size, practical minimum effect and power need internal data. Leading measure: participant-defined information task achieved without assistance / all eligible task attempts; comprehension scored against an independently reviewed reference; appropriate next decision does not require a purchase. Agent measure: correct action and timing / labelled decision points, by action class, separating raw model from policy-adjusted output. Guardrails: false coverage/exclusion and unsupported price/safety claims / audited clauses; unjustified paid-service nudges / no-need or out-of-scope cases; privacy incidents, failures, latency and spend. A raw wait rate is not a target: correctness depends on case mix.")
    d.rect(44, 145, 872, 111, INK)
    d.text("PRIMARY / INTENT-TO-TREAT", 62, 159, 836, 24, 16, WHITE, bold=True)
    d.text("Randomise eligible anchor customers, not just tool users. Compare qualifying repeat shares after 90 days against the current journey.", 62, 195, 836, 50, 20, WHITE)
    d.text("Leading indicators", 44, 282, 413, 29, 22, INK, bold=True)
    for y, title, body in [(324, "Task success", "Unassisted goal completion / task attempts."), (374, "Correct understanding", "Correct stated-vs-unknown judgements / audited cases."), (424, "Appropriate next step", "Valid book, clarify, compare or wait decisions / cases.")]:
        d.text(title, 44, y, 414, 22, 16, BLUE, bold=True)
        d.text(body, 44, y+23, 414, 35, 14, MUTED)
    d.text("Agent quality + guardrails", 502, 282, 414, 29, 22, INK, bold=True)
    for y, title, body in [(324, "Tool choice + timing", "Correct action / labelled decision points; by action class."), (374, "No false certainty", "Audit wrong coverage, cost and safety interpretations."), (424, "No needless demand", "Audit paid nudges in no-need / out-of-scope cases.")]:
        d.text(title, 502, y, 414, 22, 16, BLUE, bold=True)
        d.text(body, 502, y+23, 414, 35, 14, MUTED)
    d.text("Baseline and power require internal data. No lift or economic return is claimed here.", 44, 479, 872, 18, 14, AMBER)

    d.new("Risks and next gates", "Launch narrowly; resolve evidence gaps before scaling.",
          "This working draft is not a guarantee of marks or a claim that all assignment gates are complete. Source permission remains unresolved for automated App Store use; no raw App Store text appears in this deck. The 20 reference labels were explicitly submitted after earlier assistant-generated labels/model examples were visible and must be described as assisted/non-blind. Update the shared Google Doc with the corrected local evidence log before submission. Keep raw research and keys private. Public app access is not provider quality/safety assurance. No automatic account actions or provider messages exist. Clinical/chemical safety claims need qualified review; standard products are not proof of unsafe or safe. Technical repeatability on a few cases is not general LLM determinism. The prototype may recommend a competitor; only an intent-to-treat experiment can establish net UC repeat benefit. Latest build also needs participant retesting of remaining inconsistencies. Hyperlinks are the current known public MVP, discovery and shared evidence-log locations.")
    risks = [
        ("Reach", "A separate site cannot recover people who never encounter it. In-app placement is a proposal, not an integration."),
        ("Wrong certainty", "Quotes and rules do not prove truth. Audit scope, cost and safety claims; keep unknowns visible."),
        ("Outside control", "Do not invent slots, change prices/pay or override landlord decisions. Another provider or waiting can be right."),
        ("Evidence integrity", "Disclose assisted labelling, resolve source permission and update the shared log before submission."),
    ]
    for i, (title, body) in enumerate(risks):
        y = 145+i*62
        d.line(44, y, 916, y)
        d.text(title, 44, y+13, 196, 40, 18, BLUE, bold=True)
        d.text(body, 257, y+11, 659, 46, 17, INK)
    d.button("Open MVP", MVP, 44, 420, 260)
    d.button("Try discovery", ENGINE, 350, 420, 260)
    d.button("Working evidence log", EVIDENCE, 656, 420, 260)
    d.text("No discounts, memberships, pricing changes or professional-management changes.", 44, 473, 872, 18, 14, MUTED)

    ppt_path = d.save()
    for path in [ppt_path, d.pdf_path]:
        assert path.stat().st_size < 40_000_000
    report = {
        "slideCount": d.n,
        "minimumDeclaredSlideFontPt": min(item["fontSize"] for item in d.text_records),
        "pdfBytes": d.pdf_path.stat().st_size,
        "pptxBytes": ppt_path.stat().st_size,
        "links": d.links,
        "contentStatus": "Working draft: non-blind assisted labels and source-permission limitations explicitly disclosed. Shared Google Doc must be updated.",
    }
    reader = PdfReader(str(d.pdf_path))
    assert len(reader.pages) == 10
    pdf_sizes = []
    all_text = ""
    pdf_links = []
    for page in reader.pages:
        def visitor(text, _cm, _tm, _font, font_size):
            if text.strip(): pdf_sizes.append(font_size)
        all_text += page.extract_text(visitor_text=visitor)
        for annotation in page.get("/Annots", []):
            action = annotation.get_object().get("/A")
            if action and action.get("/URI"): pdf_links.append(str(action["/URI"]))
    assert min(pdf_sizes) >= 14
    assert all(url in pdf_links for url in [MVP, ENGINE, EVIDENCE])
    assert not re.search(r"ashish|dixit|imashish", all_text, re.I)
    assert not re.search(r"ashish|dixit|imashish", str(reader.metadata), re.I)
    reopened = Presentation(str(ppt_path))
    assert len(reopened.slides) == 10
    ppt_font_sizes = []
    ppt_text = ""
    for slide in reopened.slides:
        for shape in slide.shapes:
            if not shape.has_text_frame: continue
            ppt_text += shape.text_frame.text
            for paragraph in shape.text_frame.paragraphs:
                for run in paragraph.runs:
                    if run.text.strip():
                        assert run.font.size is not None
                        ppt_font_sizes.append(run.font.size.pt)
        ppt_text += slide.notes_slide.notes_text_frame.text
    assert min(ppt_font_sizes) >= 14
    assert not re.search(r"ashish|dixit|imashish", ppt_text, re.I)
    assert reopened.core_properties.author == "" and reopened.core_properties.last_modified_by == ""
    report["minimumObservedPdfFontPt"] = min(pdf_sizes)
    report["pdfLinkAnnotations"] = len(pdf_links)
    report["minimumObservedPptxFontPt"] = min(ppt_font_sizes)
    report["pptxSlideCount"] = len(reopened.slides)
    report["pptxNativeRender"] = "Not performed; PDF visuals checked and PPTX uses the same geometry, fonts and line breaks"
    report["fellowNameCheck"] = "No name found in slide text or PDF metadata"
    (OUT / "deck_validation.json").write_text(json.dumps(report, indent=2))

    previews = OUT / "previews"
    previews.mkdir(exist_ok=True)
    pdf = pdfium.PdfDocument(str(d.pdf_path))
    thumbs = []
    for index, page in enumerate(pdf):
        image = page.render(scale=1.5).to_pil().convert("RGB")
        image.save(previews / f"slide-{index+1:02d}.png")
        thumb = image.resize((480,270))
        thumbs.append(thumb)
        page.close()
    pdf.close()
    montage = Image.new("RGB", (1000, 1480), "#d9ded6")
    draw = ImageDraw.Draw(montage)
    for index, thumb in enumerate(thumbs):
        x, y = 10+(index%2)*490, 10+(index//2)*294
        montage.paste(thumb, (x,y))
        draw.text((x+5,y+272), f"{index+1:02d}", fill="#172d2a")
    montage.save(OUT / "deck_contact_sheet.png")
    print(json.dumps({key: value for key, value in report.items() if key != "links"}, indent=2))
    print(f"PDF: {d.pdf_path}\nEditable slides: {ppt_path}")


if __name__ == "__main__":
    build()
