# Greenroom Applied AI PM Case Study — Product Memo

**Candidate:** Sneha Reddy  
**Slice:** Deal modelling — AI-assisted deal capture + live Deal Sheet calculator  
**Branch:** `feature/deal-sheet-ai-parser`  
**Date:** May 19, 2026

---

## Executive summary

Greenroom’s settlement crisis is not a single bug. It is three compounding failures: **math that does not run** for the deals venues actually sign, **terms that live in prose** instead of structured fields, and **proof that does not travel** with the number. Eighty-two percent of customers settle in spreadsheets. Pri’s Q4 memo names settlement as the company’s largest craft gap.

This submission ships **Deal Sheet**: paste an agent email or contract excerpt → review AI-extracted fields with source highlighting → confirm → calculator produces a **line-item settlement worksheet** Mariana can share with Diego at 2am. The slice is **deal modelling** (upstream leverage). It unlocks pre-show warnings, shareable audit trails, and agent visibility in later roadmap stages—without building those in v1.

---

## 1. First principles: what is actually broken?

### 1.1 The 2am scene (case study)

At The Crescent, 2:14am Sunday: Mariana has gross from POS, fees, receipts, and a vs deal she cannot settle in-app. She uses a Google Sheet. Diego cannot trace the math. A $300 error goes to the venue or poisons the agent relationship. The case is explicit: *“The in-app tool can't handle the deal she just signed.”*

### 1.2 Three layers (not one feature request)

| Layer | Symptom | Evidence |
|-------|---------|----------|
| **Math** | Vs, % of net, door, ratchets unsupported | `dealMath.ts` handles only flat + % of gross; returns `supported: false` for vs |
| **Capture** | Truth in `deal_notes_freetext`, not structured columns | README + schema comments; Mariana: *“I enter deals as prose because the structured fields don't model the actual deals”* |
| **Trust** | No line sheet in-product; PDF next morning | Diego: *“I want to see the math”*; Mariana: spreadsheet has every line called out |

Fixing only PDF export or only a prettier settle page does not change behavior. **The deal must be structured before show night** so math can run and proof can render.

### 1.3 Root cause (one sentence)

**Settlement fails because the negotiated deal never becomes machine-readable terms inside Greenroom**—so the product cannot calculate, warn, or show work.

Mariana: *“If I knew those things on Wednesday I'd email the agent then. The Friday-night version goes much worse.”*  
Marcus: *“I wish she could see, before a show even happens, whether the deal is going to be a clean one or a messy one.”*

The Coastal Spell dispute ($720, WME) was dormant ambiguity in an 80-word email—not a calculator typo.

---

## 2. Data validation

### 2.1 Deal mix (SQLite, full corpus)

| Deal type | Count | Share |
|-----------|------:|------:|
| flat | 187 | 35% |
| vs | 188 | 35% |
| percentage_of_net | 119 | 22% |
| door | 29 | 5% |
| percentage_of_gross | 14 | 3% |

**~62% of deals are outside** flat + simple % of gross—the types the in-app tool supports today. Vs alone is **188 shows** at The Crescent-scale data; Mariana’s estimate of “~70% vs at this venue” directionally matches.

### 2.2 Product usage

- CEO memo: **18%** active in-app settlement; **82%** spreadsheets.  
- Case: **62%** of Crescent calendar outside supported calculator.  
- These align: unsupported deal types → spreadsheet default.

### 2.3 Canonical example — The Quiet Houses (`show_0368`)

**Prose (trusted):** `$6,583 vs 85% of GROSS (no expense deductions), whichever greater. Hospitality cap $500.`  
**Structured (already in DB):** `vs`, guarantee `6583`, `0.85`, basis `gross`.  
**Before this build:** settle page empty state — *“can't settle a vs deal yet.”*  
**After:** Option A $6,583 vs Option B 85% × gross → **$15,310.20** artist payment with sourced line sheet (demo on branch).

### 2.4 User research synthesis

| Persona | Job | Quote / signal | Implication for Deal Sheet |
|---------|-----|----------------|----------------------------|
| **Mariana** (booker) | Settle fast, no surprises | Vs deals force spreadsheet; wants line visibility; Wednesday > Friday for ambiguity | Parse prose → structured; line sheet; deal health warnings |
| **Diego** (TM) | Sign in 20 min with trust | *“Math is opaque”*; won't sign unexplained totals | Shareable read-only line sheet with sources |
| **Marcus** (GM) | Approve without 10-min reviews | Signs screenshot at 2am; reputation > $720 | Future: approval on line sheet link, not lone number |
| **Sarah** (agent) | Catch errors before TM signs | Disputes from ambiguous recoup language | Extraction warnings + recoup flags at capture time |
| **Pri** (CEO) | Craft on settlement | 82% bypass = existential | Leading metric: in-app settle rate for vs deals |

---

## 3. The slice: Deal Sheet (deal modelling)

### 3.1 What we ship in v1

1. **Paste deal** on show detail — email, contract, or existing `deal_notes_freetext`.  
2. **Extract & review** — fields with confidence (high / review / unclear) and source phrases; warnings for gross/net conflict, recoup ambiguity, tier ratchet / walkout.  
3. **Confirm** — writes structured deal via API; Mariana always approves (AI never silent-writes).  
4. **Vs deal math** in `dealMath.ts` — guarantee vs % of gross or net; expenses deducted per basis; full `steps[]` with sources.  
5. **Deal Sheet UI** on `/shows/[id]/settle` — night-mode line sheet for vs; Option A/B comparison; hero total.  
6. **Share preview** — signed read-only link (`/settle/[id]/preview?token=…`), 7-day expiry, Mariana-controlled copy.  
7. **Deal health banner** on show detail — hospitality cap, expense cap, missing fields, recoup ambiguity.

### 3.2 What we cut (and why)

| Cut | Rationale |
|-----|-----------|
| Tier ratchets & walkout pots | ~⅓ of vs variants; flag + estimate standard vs only |
| % of net & door in calculator | Next engine branch; same UI pattern |
| Agent portal / auto-notify Sarah | Legal + auth surface; share link is MVP visibility |
| Automated dispute detection | Reports integrity issue; different workflow |
| Expense chasing automation | Real pain (½ Wednesday) but data-entry, not deal math |
| Live LLM in prototype | Deterministic parser proves flow; production swaps extractor, same schema |

**Defensible scope:** Standard vs (~⅔ of unsupported volume) + capture + line sheet + share link. One coherent 2am path for the case’s hero deal type.

### 3.3 Why deal modelling, not “2am walkthrough UI”

| Alternative | Why not first |
|-------------|----------------|
| 2am co-pilot UI | Needs trusted math underneath |
| Agent comms / PDF v2 | Needs line sheet artifact first |
| Dispute audit only | Needs structured calculation record |
| Pre-show forecast | Needs structured deal first |

**Deal modelling is the root.** Forecast, walkthrough, and agent collaboration are branches on the same tree (called out in roadmap §6).

---

## 4. End-to-end flow

```
BOOKING / ADVANCE          SHOW WEEK (Wed)              SHOW NIGHT (2am)
─────────────────          ─────────────────            ────────────────
Agent email (prose)   →    Paste → Extract → Review  →  Settle page live
                           Deal health warnings    →    Line sheet + share
                           Email agent if ambiguous     Diego traces lines
                                                        Marcus gets link (v2)
```

### Step-by-step (Mariana)

1. Open show → **Deal terms** → toggle **Paste deal**.  
2. Paste WME email → **Extract deal terms** (~2s).  
3. Review grid: deal type, guarantee, %, caps; yellow/red warnings.  
4. **Confirm deal terms** → DB updated.  
5. **Deal health** on show: hospitality tight, recoup unclear, etc.  
6. Show night → **Settle** → Deal Sheet (dark, large tabular type) → **Share line sheet** → copy link to Diego.  
7. Submit settlement (existing lifecycle); frozen line sheet = audit record (v2 persist).

### AI usage (senior teammate, not autopilot)

- Extractor proposes; **Mariana disposes**.  
- Confidence + source span = auditability.  
- Warnings encode domain rules (recoup inside/outside cap, gross vs net).  
- Wrong extraction caught in 30s beats silent wrong math at 2am.

---

## 5. Design for 2am (exhaustion, stress)

| Principle | Implementation |
|-----------|----------------|
| **One screen, one number** | 72px hero “Total to artist” above fold |
| **Show the work** | Every line tagged `ticketing` / `expense` / `deal` / `calc` |
| **Vs = compare, not guess** | Side-by-side Option A / B; winner highlighted |
| **Low cognitive load** | Night-mode sheet (ink-900) for vs settle; monospace tabular |
| **No silent failure** | Unsupported deal types still show old empty state + inputs |
| **Fatigue-proof trust** | Share link = Diego’s calculator replacement |

Stress test: phone glare, TM pointing at hospitality—Mariana scrolls one sheet, not app + Sheet + receipts.

---

## 6. Business alignment

| Stakeholder | How Deal Sheet helps |
|-------------|----------------------|
| **Pri / ARR** | Moves settlement from “comprehensive but mediocre” toward craft; attacks 82% bypass |
| **Marcus** | Fewer surprise concessions; path to approve line sheet not screenshot |
| **Agents / routing** | Fewer Monday disputes; Coastal Spell class caught Wednesday |
| **Mariana retention** | *“Please fix this”* — removes worst weekly ritual |

**North-star metric:** In-app settlement rate for vs deals at pilot venues (baseline ~0% calculator use → target **>50%** on confirmed Deal Sheet path within one quarter).

**Leading indicators (prototype):**  
- % fields confirmed without edit (target >80% on standard vs prose).  
- Paste path adoption vs structured-only.  
- Share link created per vs settlement.

**Lagging:** Dispute rate (case: ~4.2%); agent rebooking at venue.

---

## 7. Edge cases, stress tests, and when we add fields

### 7.1 Three outcomes (not binary “AI works / fails”)

| Outcome | Meaning | Example |
|---------|---------|---------|
| **Full calculate** | Parser fills standard vs fields; Mariana confirms; line sheet runs | Quiet Houses — `$6,583 vs 85% of GROSS` |
| **Review required** | Partial extract + warnings; confirm only after edits | Gross/net conflict; tier ratchet; Coastal Spell recoup |
| **Cannot auto-fill** | Sparse prose; force manual type or better source doc | “Back-end deal. Talk to agent.” |

The in-app demo at **`/demo`** runs six scenarios through the live parser so reviewers can stress-test this matrix.

### 7.2 Ambiguous deals — product behavior

- **Gross vs net in same email:** Error-level warning; no silent pick. Mariana chooses basis at confirm.  
- **Marketing recoup without inside/outside cap:** Warn on Wednesday; recoup handled at settlement via existing `recoups_json`, not a new deal column.  
- **Tier ratchet / walkout:** Flag “complex terms”; estimate standard vs; disclose on line sheet; full math in v1.5 via `bonuses_json`.  
- **Missing guarantee or %:** Field stays empty with `unclear` confidence; deal_type may be `unknown` until Mariana fixes.

### 7.3 Do we create new structured fields?

**Default: no.** Use existing deal columns + freetext + settlement recoups.

| Situation | Approach |
|-----------|----------|
| Standard vs, caps, basis | Existing `deals` columns |
| Prose the parser cannot structure | Keep in `deal_notes_freetext`; block calculate until resolved |
| Recoups, overages | `settlements.recoups_json` at settle time |
| Tier escalators | `bonuses_json` (v1.5) |
| New column candidate | Only if recurring, machine-actionable, and no fit in schema — e.g. walkout threshold (v2) |

**Principle:** Warnings and human confirm beat schema sprawl. A bad silent field is worse than an empty one.

---

## 8. Trade-offs (honest)

1. **Parser imperfection** — Agents write ambiguity on purpose. Human review is the feature, not a bug.  
2. **Standard vs only** — Complex deals get warnings, not false precision.  
3. **Share link ≠ portal** — No agent login, no enforced pre-sign review.  
4. **Prototype parser is rules-based** — Demonstrates UX; production uses schema-constrained LLM, same contract.  
5. **Does not fix bad emails at source** — Surfaces ambiguity earlier; structured agent confirmation is v3.

---

## 9. Roadmap (coupled slices, post-v1)

| Phase | Slice | Depends on |
|-------|-------|------------|
| **v1 (this)** | Deal modelling + vs math + line sheet + share | — |
| **v1.5** | % of net + door in engine | vs scaffolding |
| **v2** | Pre-show settlement estimate on show card | Structured deal |
| **v2** | Marcus approval on line sheet URL | Share link |
| **v3** | Agent notify + optional pre-sign review | Portal policy |
| **v3** | Deal term library per agency (WME patterns) | Extraction logs |
| **v4** | 2am walkthrough mode (TM co-view) | Trusted math + share |

---

## 10. Validation plan

1. **Shadow week** — Mariana runs one vs show in Deal Sheet parallel to Sheet; diff totals.  
2. **Extraction audit** — Sample 50 historical `deal_notes_freetext`; measure field accuracy.  
3. **Diego test** — 3 TMs rate “could sign from this link alone” 1–5.  
4. **Wednesday metric** — Count deal-health warnings acted on before show night.

---

## 11. How to review this submission

| Artifact | Location |
|----------|----------|
| Code branch | `feature/deal-sheet-ai-parser` |
| **In-app demo** | **`/demo`** — before/after, edge-case matrix, live stress test |
| Product path | `/shows/show_0368` → Paste deal → `/shows/show_0368/settle` |
| Memo | `submission/MEMO.md` (this file) |
| Loom script | `submission/LOOM-SCRIPT.md` |

**Fork:** Push branch to your fork per README submit instructions; include memo PDF/Notion export + Loom.

---

## Appendix: Case rubric mapping

| Criterion | Response |
|-----------|----------|
| **Scope tightly / defend cut** | §3.2 — vs standard only; modelling not full settlement platform |
| **Take it deep** | Vs math paths (gross vs net), extraction confidence, Coastal Spell class warnings |
| **Show reasoning / trade-offs** | §7, §3.3 alternatives table |
| **Design for humans (2am)** | §5 |
| **AI amplifies judgment** | §4 — confirm gate, no silent writes |

---

*“We're winning on completeness and losing on craft.”* — Pri Shankar, Q4 memo. Deal Sheet is the craft bet on the moment agents remember.
