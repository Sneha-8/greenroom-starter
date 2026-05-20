#!/usr/bin/env python3
"""Generate submission/MEMO.pdf (2-page product memo)."""

from fpdf import FPDF

OUT = "/Users/snehareddy/greenroom-starter/submission/MEMO.pdf"


class MemoPDF(FPDF):
    def header(self):
        pass

    def footer(self):
        self.set_y(-12)
        self.set_font("Helvetica", "", 8)
        self.set_text_color(120, 120, 120)
        self.cell(0, 8, f"Sneha Reddy  |  Greenroom Applied AI PM  |  Page {self.page_no()}", align="C")

    def section(self, title: str):
        self.ln(2)
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "B", 11)
        self.set_text_color(20, 20, 20)
        self.multi_cell(0, 6, title)
        self.ln(1)

    def body(self, text: str):
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "", 9.5)
        self.set_text_color(40, 40, 40)
        self.multi_cell(0, 4.8, text)
        self.ln(0.5)

    def bullet(self, text: str):
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "", 9.5)
        self.set_text_color(40, 40, 40)
        x = self.get_x()
        self.cell(4, 4.8, chr(149))
        self.set_x(x + 5)
        w = self.w - self.r_margin - self.get_x()
        self.multi_cell(w, 4.8, text)


def build():
    pdf = MemoPDF(orientation="P", unit="mm", format="Letter")
    pdf.set_auto_page_break(auto=True, margin=14)
    pdf.set_margins(18, 16, 18)
    pdf.add_page()

    pdf.set_font("Helvetica", "B", 14)
    pdf.set_text_color(20, 20, 20)
    pdf.multi_cell(0, 7, "Deal Modelling: Keep Settlement in Greenroom")
    pdf.set_x(pdf.l_margin)
    pdf.set_font("Helvetica", "", 9)
    pdf.set_text_color(80, 80, 80)
    pdf.multi_cell(0, 5, "Slice: prose/email to structured terms to line sheet to settle in-app")
    pdf.set_x(pdf.l_margin)
    pdf.multi_cell(0, 5, "Branch: feature/deal-sheet-ai-parser  |  Hero demo: show_0368 (The Quiet Houses)")
    pdf.ln(2)

    pdf.section("Why this slice")
    pdf.body(
        "Settlement at The Crescent is not ten broken features. It is one broken handoff. "
        "Mariana negotiates in email, trusts prose in Greenroom, then leaves for Google Sheets "
        "because in-app settlement cannot run the deal she signed. That context switch is where "
        "trust dies: Diego gets a number without proof, Marcus signs a screenshot, and ambiguous "
        "language (Coastal Spell) becomes a dispute instead of a Wednesday email."
    )
    pdf.body(
        "This is the highest-frequency pain that makes operators switch tooling. CEO memo: 82% "
        "bypass in-app settlement. Our SQLite corpus: ~62% of deals sit outside flat guarantee plus "
        "simple % of gross; 187 vs deals, 131 engine-ready on the standard path. Mariana: "
        "\"If I knew those things on Wednesday I'd email the agent then. The Friday-night version "
        "goes much worse.\" She is not asking for more screens. She is asking to stop switching "
        "tools once the deal is known."
    )
    pdf.body(
        "I did not try to fix settlement end-to-end. I took deal modelling as the leverage point "
        "because it is the infrastructure every other slice needs. Without machine-readable terms, "
        "2am walkthrough, live forecast, agent PDFs, and dispute workflows decorate an empty "
        "calculator. I built the foundation narrow so the roadmap compounds."
    )

    pdf.section("What we are changing (deal model and journey)")
    pdf.body(
        "Today the negotiated deal lives in deal_notes_freetext while structured fields go stale. "
        "Vs deals surface \"can't settle here\" and the spreadsheet becomes the real system of record."
    )
    pdf.body(
        "Target state: the show record is the system of record. When anything changes, the user "
        "pastes agent email or prose, edits structured fields directly, or both. AI proposes terms "
        "with a confirm gate; the line sheet regenerates on each iteration. Mariana can accept "
        "autocalculated values, override a field (e.g. bump guarantee without re-parsing), or "
        "describe negotiations in prose and re-run. Settlement uses the same math on the existing "
        "settle path, with a shareable line sheet that shows every line tied to inputs (Diego: "
        "\"I want to see the math\")."
    )
    pdf.body(
        "Canonical path: The Quiet Houses (show_0368), $6,583 vs 85% of GROSS in prose, previously "
        "dead on settle. Now: paste, review structured terms, preview line sheet, settle in-app or "
        "export with proof for edge cases."
    )

    pdf.section("Design choices")
    pdf.bullet(
        "Embedded in the show record, not a side demo. Settlement night workflow stays in one place."
    )
    pdf.bullet(
        "Confirm-before-apply on AI output. Trust beats speed when money and relationships are on the line."
    )
    pdf.bullet(
        "Dual input: prose for capture, structured form for surgical edits without forcing a re-parse."
    )
    pdf.bullet(
        "Honest boundaries: % of net (120 corpus deals) gets blocked UX plus one-click clarification "
        "email draft, not fake math."
    )
    pdf.bullet(
        "Read-only share link so Marcus and Diego get proof without reopening Sheets."
    )

    pdf.section("What I cut and tradeoffs")
    pdf.bullet(
        "Not claiming \"fixed all settlement.\" v1 wins standard vs at indie rooms; complex % of net "
        "still hand off with clear messaging."
    )
    pdf.bullet(
        "Deferred: 2am co-pilot, real-time forecast, agent comms automation, dispute workflow, expense "
        "automation (real Wednesday pain, but orthogonal to vs math)."
    )
    pdf.bullet(
        "Tradeoff: spreadsheet export remains for edge cases. In-product settlement is the default for "
        "the volume path, not a blanket replacement on day one."
    )

    pdf.section("How I would validate")
    pdf.body("Primary metrics:")
    pdf.bullet("% of vs shows settled without leaving for Sheets (north star)")
    pdf.bullet("Time from prose paste to confirmed line sheet")
    pdf.bullet("Re-parse rate after field-only edits (should fall with editable structured terms)")
    pdf.bullet("Line sheet drill-down / share opens (proof consumed)")
    pdf.bullet("Clarification email opens on blocked deals (catch ambiguity early)")

    pdf.body(
        "Stress test (SQLite, 537 shows): 388 engine-ready (~72%); 120 % of net explicitly blocked; "
        "187 vs total with 131 on flat + % of gross. Editable terms E2E: tweak guarantee, preview "
        "updates, no re-parse required."
    )
    pdf.body(
        "Next testing: five Mariana-style sessions across corpus shows; golden-file line sheets vs "
        "her spreadsheet; Coastal Spell ambiguity cases; Pri partial-actuals edge cases."
    )

    pdf.section("MVP and what ships next")
    pdf.body(
        "This MVP: machine-readable deals, iterative line sheet, settle in-app for standard vs, "
        "auditable proof, honest blockers for unsupported math."
    )
    pdf.bullet("Phase 2: % of net and expense actuals in engine (unblocks 120+ deals)")
    pdf.bullet("Phase 3: Real-time settlement forecast (needs structured deal + ticket actuals)")
    pdf.bullet("Phase 4: Agent settlement PDF generated from line sheet, not Sheets")
    pdf.bullet("Phase 5: Dispute workflow on versioned terms (Coastal Spell at capture)")
    pdf.bullet("Phase 6: 2am co-pilot on top of trusted math and line sheet")

    pdf.output(OUT)
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    build()
