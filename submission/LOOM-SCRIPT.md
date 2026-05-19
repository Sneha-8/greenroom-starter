# Loom Walkthrough Script (5–10 minutes)

**Title:** Deal Sheet — AI deal capture + vs settlement line sheet  
**Branch:** `feature/deal-sheet-ai-parser`  
**Demo show:** The Quiet Houses — `show_0368` (vs, 85% of gross)

---

## Setup (before recording)

1. `npm run dev` → http://localhost:3000  
2. Branch checked out; no env vars required.  
3. Optional: reset DB if needed — `npm run db:reset`  
4. Open tabs: **`/demo`**, show `show_0368`, settle page, memo export.

---

## [0:00–1:00] Start at `/demo` — show the difference

**Navigate:** http://localhost:3000/demo (sidebar → **Submission demo → Open demo**)

**Say:**  
“This mirrors the case study’s ‘Case study mode’ card, but for my solution. Before/after in one glance, six edge-case scenarios, and a live parser stress test.”

**Do:**

1. Scroll **Before vs after** — starter empty state vs Deal Sheet.  
2. Point at **edge-case table** — full calculate vs review vs blocked.  
3. Open **Live stress test** — run “Ambiguous gross vs net” → show warnings.  
4. Read **Do we create new fields?** — existing schema first, no silent columns.

**Say:**  
“When prose is ambiguous we don’t invent fields — we warn and force Wednesday clarification.”

---

## [1:00–1:45] Hook — the problem in one scene

**Say:**  
“It’s 2:14am at The Crescent. Mariana has gross, fees, and receipts—but Greenroom’s calculator stops at flat deals. For vs deals she’s in a Google Sheet. Diego can’t see the math. Pri’s memo: 82% of venues bypass us for spreadsheets. This isn’t a UI polish problem—the deal never became structured, so the product can’t calculate or show proof.”

**Show:** `/shows` → pick a vs show that still shows unsupported state on main, OR go straight to Quiet Houses.

---

## [0:45–2:00] Case evidence (30 seconds, don’t over-index)

**Say:**  
“I read the data: 188 vs deals in the DB, ~62% of deal types unsupported. Mariana’s interview: ~70% vs at this room, spreadsheet has every line. Diego won’t sign opaque totals. Marcus lost routing after a bad settlement. Coastal Spell was ambiguous prose, not bad arithmetic.”

**Show:** Quick flash of `data/transcripts/mariana.md` or reports page — optional, 10 sec max.

---

## [2:00–4:30] Slice — Deal Sheet on show detail

**Navigate:** `/shows/show_0368`

**Say:**  
“My slice is **deal modelling**—upstream of settlement night. Mariana pastes the agent email; AI extracts fields; she confirms; only then does math run. AI is a senior teammate: it proposes, she disposes.”

**Do:**

1. Scroll to **Deal Sheet — parse from email**.  
2. Click **Paste deal** — text area already has Quiet Houses notes.  
3. Click **Extract deal terms**.  
4. Walk the review panel:
   - Deal type: vs — high confidence  
   - Guarantee $6,583 — source quoted  
   - 85% of gross  
   - Hospitality cap $500  
5. Point at **Deal health** banner if visible (Wednesday warnings).  
6. Click **Confirm deal terms** → page refresh.

**Say:**  
“Nothing writes until she confirms. Ambiguous recoup or gross-vs-net conflict surfaces here—not at 2am with the tour manager.”

---

## [4:30–7:30] Payoff — settlement line sheet at “2am”

**Navigate:** `/shows/show_0368/settle`

**Say:**  
“This is what was broken: empty state ‘can’t settle a vs deal yet.’ Now the engine runs guarantee vs percentage.”

**Do:**

1. Hero number — total to artist (~$15,310 on current ticket/expense data).  
2. **Option A / Option B** cards — guarantee vs 85% of gross; winner highlighted.  
3. Scroll line sheet — each row tagged ticketing, expense, deal, calc.  
4. Call out: expenses shown but not deducted from artist share — matches ‘no expense deductions’ in deal.  
5. Click **Share line sheet** → link copied.  
6. Open preview URL in incognito / new window — dark read-only view for Diego.

**Say:**  
“Diego’s ask: show the math. This replaces the spreadsheet conversation—not the conversation itself, but the proof. Marcus still gets a number today; v2 is approving this link instead of a screenshot.”

---

## [7:30–8:30] What I cut

**Say (fast):**

- Tier ratchets and walkout pots — flagged, not silently calculated.  
- % of net and door — same UI pattern, next engine PR.  
- No agent portal — share link only, Mariana controls access.  
- Parser in prototype is rules-based; production is schema-constrained LLM, same API shape.

---

## [8:30–9:30] Metrics & roadmap

**Say:**  
“Leading metric: fields confirmed without edit on standard vs prose. Outcome: in-app settle rate for vs deals. This slice unlocks pre-show estimates, GM approval on the sheet, and agent pre-review—documented in the memo roadmap. Pri’s bet is settlement craft; Deal Sheet is the root.”

---

## [9:30–10:00] Close

**Say:**  
“Settlement isn’t one problem. I picked the leverage point: turn verbal deals into math the product can run, with a line sheet people trust at 2am. Code and memo are on branch `feature/deal-sheet-ai-parser`. Happy to go deeper on any cut.”

**End card:** Repo fork URL + memo link.

---

## B-roll / backup clips (if something breaks)

- Flat deal settle still works (`percentage_of_gross` or flat show).  
- Parse a different vs note from `show_0023`: `7,910 g'tee vs 85% of net. Expenses to 3950.`  
- Show old unsupported UI on a door deal if needed to contrast.

---

## Recording tips

- Zoom browser to 125% for readability.  
- Use dark settle page as the “2am” visual—mention fatigue explicitly.  
- Keep mouse movement slow on line sheet rows.  
- Total time target: **7 minutes** core + **2 minutes** Q&A buffer.
