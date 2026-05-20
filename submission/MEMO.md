# Greenroom Applied AI PM Case Study — Product Memo

**Candidate:** Sneha Reddy  
**Slice:** Deal modelling — keep settlement in Greenroom (one problem, end-to-end)  
**Branch:** `feature/deal-sheet-ai-parser`  
**Prototype:** Fork of [greenroom-starter](https://github.com/samay-cbh/greenroom-starter)

---

## The cut (read this first)

Settlement at The Crescent is not one broken feature. It is **one broken handoff**: Mariana negotiates in email, trusts prose in Greenroom, then **leaves the product** for a spreadsheet because the in-app tool cannot run the deal she signed. That context switch is where trust dies—Diego gets a number without proof, Marcus signs a screenshot, and ambiguous language (Coastal Spell) surfaces as a dispute instead of a Wednesday email.

I did **not** try to fix settlement end-to-end. I took **deal modelling** as the single leverage point: turn agent prose into structured terms **inside the show record**, then run the same math and line sheet **on the existing settle path**—so Mariana never opens Google Sheets for the job Greenroom was hired to do.

Everything else in the brief (2am walkthrough, agent comms, live forecast, dispute automation) is **downstream**. Without machine-readable deals, those features decorate an empty calculator. I built the foundation aggressively narrow so the roadmap compounds instead of shipping ten half-solutions.

---

## What is broken (one root, three symptoms)

| Symptom | What Mariana experiences | What the data says |
| --- | --- | --- |
| **Tool switch** | Vs deal → “can’t settle here” → Google Sheet at 2am | ~62% of deals in the DB are outside flat + simple % of gross; **82%** of customers bypass in-app settlement (CEO memo) |
| **Prose ≠ product** | She enters deals as free text because structured fields don’t match WME emails | Truth lives in `deal_notes_freetext`; engine ignores it |
| **No proof in-product** | Diego: *“I want to see the math”* | Spreadsheet has every line; Greenroom shows inputs, not audit trail |

**Root cause (one sentence):** The negotiated deal never becomes terms the product can calculate—so Greenroom cannot be the system of record for settlement night.

Mariana: *“If I knew those things on Wednesday I'd email the agent then. The Friday-night version goes much worse.”*  
That is not a request for more screens. It is a request to **stop switching tools** once the deal is known.

---

## Why this slice—and not the others

| Alternative in the brief | Why I cut it for v1 |
| --- | --- |
| 2am walkthrough / co-pilot UI | Needs trusted math and a line sheet first—otherwise we coach her through a broken calculator |
| Real-time settlement forecast | Needs structured deal + ticket actuals; same upstream blocker |
| Agent PDF / comms | Needs an artifact worth sending; spreadsheet exists because we don’t generate one |
| Dispute resolution workflow | Coastal Spell was ambiguous **language**, not bad arithmetic—catch at capture, not after sign-off |
| Expense automation | Real pain (½ of Wednesday), but **data entry**—orthogonal to vs math |

**Deal modelling is the smallest cut that removes the spreadsheet for the highest-volume failure mode** (standard vs at indie rooms). I validated against SQLite: **187 vs deals** in corpus; The Quiet Houses (`show_0368`) is the canonical path—`$6,583 vs 85% of GROSS` in prose, structured fields in DB, settle page previously dead.

---

## What I built (one workflow, embedded—not a side demo)

The prototype is **one Mariana journey in the real product**, not a bolt-on playground.

```
IMPORT (prose)  →  STRUCTURED TERMS (edit & save)  →  SETTLE  →  SHARE
   parse once         system of record              worksheet   proof link
```

**1. Show page — Deal terms** (`/shows/show_0368`)  

*Structured terms (system of record)*  
- Editable fields: deal type, guarantee, artist %, gross/net basis, expense and hospitality caps.  
- **Settlement math reads these fields** — not the prose block.  
- **Save terms** persists to the DB; **live preview** recalculates total to artist as she edits.  
- At 2am she can change **85% → 84%** here without re-pasting the agent email — no loose end between capture and calculation.

*Import from email (one-time path)*  
- Paste agent prose → **Parse deal & preview settlement** → **editable review panel** (confidence + source phrases still shown).  
- Warnings for gross/net conflict, recoup ambiguity, missing caps.  
- **Apply & open settlement worksheet** writes structured terms; **no silent AI writes**.  

*Also on show page:* **Live estimate** in header; **deal health** for Wednesday (not Friday); **Open in email / Copy draft** on ambiguous recoup language.

**2. Settle page — production worksheet** (`/shows/show_0368/settle`)  
- Full **vs line sheet**: Option A (guarantee) vs Option B (% of gross/net), every line tagged `ticketing` / `expense` / `deal` / `calc`.  
- Worksheet is **output only** — deal terms are edited on the show, not buried in prose.  
- **Download CSV**, print/PDF, **share preview link** (7-day read-only for Diego).  
- **Save draft settlement** → persists `totalToArtist` + `calculationJson` on the show’s settlement record.  
- Unsupported deals **link back to deal terms** on the show—not “go use a spreadsheet.”

**3. `/demo`** — reviewer map only (before/after, edge-case matrix, live parser stress test). The product path above is what Mariana would actually use.

**AI role:** Extractor proposes; Mariana confirms. Deterministic parser in the prototype proves UX and guardrails; production swaps a schema-constrained LLM with the **same contract**—I did not outsource product judgment to the model.

---

## What I deliberately did not build

| Cut | Rationale |
| --- | --- |
| Tier ratchets, walkout pots, door deals, % of net in engine | Flag or defer; **false precision** erodes trust faster than “not yet supported” |
| Agent portal, auto-email Sarah, Marcus approval workflow | Policy + auth surface; share link is MVP **visibility** without a second product |
| Automated dispute detection / badge fixes | Different slice (data integrity); I designed for **disputed + positive sign-off** messiness by not trusting badges alone |
| Expense chasing, POS integrations | Operational pain, not deal capture |
| New DB columns for every email quirk | **Existing schema first**—warnings + `deal_notes_freetext` + `recoups_json` at settle; new columns only when recurring and machine-actionable |

**Scope rule I used:** If it doesn’t remove the spreadsheet for a standard vs show, it’s not v1.

---

## Corpus coverage (SQLite, 537 shows)

| Bucket | Count | % of corpus | v1 behavior |
| --- | --- | --- | --- |
| **Standard vs** (no ratchet/walkout in `deal_notes_freetext`) | **131** | 24% | Full worksheet after confirm — primary v1 win |
| **Complex vs** (ratchet / walkout language in notes) | **56** | 10% | Parse + warn; standard vs math only — no false ratchet precision |
| **All vs** | **187** | 35% | Engine supports gross and net basis |
| **Flat + % of gross** | 201 | 37% | Already supported; same settle path |
| **`percentage_of_net` blocked** | **120** | 22% | Unsupported until v1.5 (engine branch, same UI) |
| **Door blocked** | **29** | 5% | Unsupported — different math |
| **Engine can run today** | **388** | **72%** | `flat` + `vs` + `percentage_of_gross` |

Mariana’s pain is concentrated in **vs** (~70% of her deals per research). v1 targets the **131 standard vs** shows first; complex vs and blocked types are honest deferrals, not silent failure. See `submission/STRESS-TEST-AUDIT.md` for spot-check math.

---

## What Mariana still suffers (and why it’s v2)

v1 fixes the **spreadsheet handoff for calculable deals**. It does **not** fix all of settlement. From `data/transcripts/mariana.md` and Diego’s interview, three pains remain:

| Pain | What she said | Why not v1 | v2 direction |
| --- | --- | --- | --- |
| **Expense chasing** | *“Half my Wednesday is chasing expenses… if they were ready when I sat down, that alone would change my life.”* | Operational data entry across POS, receipts, production — **orthogonal** to “deal never became terms.” Faster expenses still end in a Sheet if vs math is broken. | Expense readiness dashboard, imports, “settlement-ready” checklist before Friday |
| **2am conversation** | Settlement is a *conversation*, not a calculation — hospitality arguments, who absorbs overages | Needs trusted line sheet first; co-pilot without math coaches a broken tool | Line-item acknowledgments, TM notes, “what we agreed in the room” on the worksheet |
| **Paper trail** | *“No record of what happened in the room… operating on trust and short-term memory.”* | `calculationJson` freezes **math**, not verbal agreements | Audit log per line + sign-off timestamps (TM, GM) |

**Diego’s pre-review** (partially in v1): *“On the drive between load-out and the back office, I'd love to pull up the venue's settlement on my phone.”* The **share line sheet** link is built for that — Mariana can send it **Thursday or right after doors** so the 2am meeting is “here are the two lines I’m confused about,” not 45 minutes of opaque math. v2 productizes that as “Send preview to tour manager” with read receipts.

Wednesday deal-health warnings + **Open in email / Copy draft** on recoup ambiguity turn Mariana’s “email the agent on Wednesday” quote into a one-click action, not a dead button.

---

## Prose vs structured terms (no loose end)

| Layer | Role |
| --- | --- |
| **`deal_notes_freetext`** | Import path + audit reference (what the agent wrote) |
| **Structured fields** | What `dealMath` runs — editable before and after show night |
| **Settlement worksheet** | Proof artifact from structured terms + box office + expenses |

Mariana’s spreadsheet already separates “deal terms” from “show math.” Greenroom now mirrors that: **paste once, edit terms directly, settle from fields.** Re-parsing email is optional, not required for every percentage tweak.

---

## Design choices (2am, not demo polish)

- **One product surface** — No “submission mode” as the primary path; parse and settle live on show + settle routes Mariana already has.  
- **Three outcomes, not binary AI** — (1) calculate after confirm, (2) review required with warnings, (3) block rather than guess—see stress scenarios on `/demo`.  
- **Show the work** — Line sheet is the trust artifact; share link replaces Diego’s “send me the Sheet.”  
- **Wednesday > Friday** — Deal health and extraction warnings push ambiguity to the agent email, not the TM call.  
- **Edit terms, not prose** — Settlement sheet stays read-only for deal inputs; avoids mixing negotiated terms with 2am line-item arguments.

---

## Trade-offs (honest)

1. **Standard vs only in the engine** — ~⅔ of unsupported volume; complex deals get warnings, not invented numbers.  
2. **Human confirm is the feature** — Parser imperfection is expected; 30s review beats silent wrong math.  
3. **Share link ≠ agent portal** — No login or read receipts yet; the link still enables Diego’s **pre-review before the back office** if Mariana sends it early. Full agent workflow waits on v2.  
4. **I improve Greenroom; I don’t fix agent emails** — Surfacing ambiguity earlier is v1; structured agent confirmation is later.

---

## How I would validate

| Test | Success signal |
| --- | --- |
| **Shadow week** | Mariana runs one vs show in-product parallel to her Sheet; totals match |
| **Extraction audit** | 50 historical `deal_notes_freetext` rows—field accuracy, edit rate on confirm |
| **Diego test** | 3 TMs: “Could sign from this link alone?” ≥4/5 |
| **Leading metric** | % of vs shows with confirmed structured terms **before** show night |
| **North star (pilot)** | In-app settlement completion for vs deals (baseline ~0% on calculator → **>50%** in one quarter) |

---

## What ships next (built on this cut only)

| Phase | Slice | Why it waits |
| --- | --- | --- |
| **v1.5** | % of net + door in `dealMath` | Same UI; engine branch only |
| **v2** | Pre-show TM preview workflow, expense readiness, Marcus approve-on-link, in-room agreement log | Needs trusted line sheet + share URL as substrate |
| **v3** | Agent notify, agency term libraries (WME patterns) | Needs extraction logs + policy |
| **v4** | 2am co-view walkthrough mode | Needs math + share as substrate |

---

## How to review

| Artifact | Location |
| --- | --- |
| Branch | `feature/deal-sheet-ai-parser` |
| **Primary path** | `/shows/show_0368` → paste deal → apply → `/shows/show_0368/settle` |
| Reviewer map | `/demo` (edge cases + live parser) |

```bash
git clone https://github.com/samay-cbh/greenroom-starter
cd greenroom-starter && git checkout feature/deal-sheet-ai-parser
npm install && npm run db:reset && npm run dev
```

---

## Rubric (how this maps)

| Principle | Where |
| --- | --- |
| **Scope tightly. Defend the cut.** | One problem: tool switch; one slice: deal modelling; §What I did not build, §What Mariana still suffers |
| **Take it deep.** | Vs math, editable structured terms E2E, corpus coverage (131/56/120), Coastal Spell-class warnings |
| **Show reasoning.** | §Why not others, §Trade-offs, §Corpus coverage |
| **Design for humans (2am).** | §Design choices; settle worksheet + share, not hero UI theater |
| **AI as senior teammate.** | Confirm gate, warnings, no silent writes |

---

*Pri: “We’re winning on completeness and losing on craft.”* This submission bets craft on the moment venues leave Greenroom—and makes the product the place Mariana finishes the night, not the place she opens a spreadsheet.
