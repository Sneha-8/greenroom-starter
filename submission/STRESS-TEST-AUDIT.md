# Stress test & gap audit (May 2026)

## UI change

- Removed “night mode” / dark settle styling. Worksheet, preview link, and deal review preview now use the same light Greenroom surfaces (`brand-50`, `canvas`, `ink-900` type) as show detail and cards.

## Calculation verification (SQLite)

| Show | Deal | Gross | Engine total | Notes |
| --- | --- | --- | --- | --- |
| `show_0368` | vs, $6,583 vs 85% **gross** | $18,012 | **$15,310.20** | 85% × gross wins over guarantee. Matches manual math. |
| `show_0023` | vs, $7,910 vs 85% **net** | $17,884 | **$12,321.60** | Net after fees $16,096 − expenses $1,600 = $14,496; ×0.85 = $12,321.60. E2E supported. |
| `show_coastal_spell_dispute` | vs, $5k vs 80% net | $19,840 | **~$13,004.80** | Deal math runs. Logged settlement $12,285 is **off-platform** / disputed—not a calculator bug. |

**Important:** Logged `total_to_artist` on many shows reflects spreadsheet settlement, not the live engine. UI now labels this: “Logged in Greenroom (may be off-platform).”

## Coverage by deal type (537 shows)

| Type | Count | Worksheet |
| --- | --- | --- |
| `vs` | 187 | **Supported** (gross or net basis) |
| `flat` | 187 | **Supported** |
| `percentage_of_gross` | 14 | **Supported** |
| `percentage_of_net` | 120 | **Not supported** (deal_type gate) |
| `door` | 29 | **Not supported** |

~**388 / 537 (72%)** can run in-app math today. Remaining ~28% need engine v1.5 (% of net, door) or vs-style reclassification.

### Vs breakdown (Mariana’s core deal type)

| Vs bucket | Count | Notes |
| --- | --- | --- |
| **Standard vs** | **131** | No ratchet / walkout language in `deal_notes_freetext` — v1 primary target |
| **Complex vs** | **56** | Ratchet or walkout mentioned — parse warns; engine uses standard vs only |
| **Total vs** | **187** | 35% of all shows in corpus |

Query (reproducible):

```sql
SELECT COUNT(*) FROM deals WHERE deal_type='vs'
  AND lower(COALESCE(deal_notes_freetext,'')) NOT LIKE '%ratchet%'
  AND lower(COALESCE(deal_notes_freetext,'')) NOT LIKE '%walkout%'
  AND lower(COALESCE(deal_notes_freetext,'')) NOT LIKE '%walk out%'
  AND lower(COALESCE(deal_notes_freetext,'')) NOT LIKE '%walk-out%';
-- → 131 standard vs
```

## Parser scenarios (`/demo`)

| Scenario | Expected | Observed |
| --- | --- | --- |
| Clean vs (Quiet Houses) | Full calculate | `vs`, guarantee, 85% gross, caps |
| Net vs prose | Full calculate | Parses net basis + caps |
| Ambiguous gross/net | Review | Warnings, no silent basis |
| Tier ratchet | Review | `unsupportedFeatures` + warn |
| Coastal recoup | Review | Recoup warning |
| Sparse prose | Blocked | `unknown` type, no invented numbers |

## E2E flows tested

| Path | Status |
| --- | --- |
| Show → paste → parse → apply → settle | OK (`show_0368`) |
| Edit % on structured terms → save → settle recalculates | OK (no re-parse) |
| Settle → download / print / share / save draft | OK |
| Unsupported → “Go to deal terms” | OK |
| Preview link (read-only) | OK, light UI |
| Flat / % gross shows → settle worksheet | OK (engine already supported) |

## Gaps vs research (honest)

### Solved in v1 scope

- Context switch for **standard vs** (gross and net basis)
- Prose → structured → **editable review** → confirm on show page
- **Structured terms editor** on show — save + live preview without re-parse
- Line sheet with sourced rows + share link
- Wednesday deal-health warnings + **Open in email / Copy draft** for agent clarification
- Flat and simple % of gross still work on same settle path

### Not solved — document as cuts / roadmap

1. **`percentage_of_net` as deal_type (120 shows)** — Often structurally similar to vs but blocked by type enum. **v1.5:** map to vs engine when guarantee + % present, or add net-only branch.

2. **Door deals (29)** — Different math entirely. Flag only.

3. **Tier ratchets / walkout** — Parser warns; engine does not compute ratchet breakpoints. **v1.5:** `bonuses_json` + stepped vs.

4. **Recoups in deal total** — Deal math = artist share from **terms**. Agreed recoups now shown as **footnote** on worksheet (net after recoups); disputed recoups excluded. Full recoup negotiation workflow unchanged.

5. **Comps counting toward gross** — Not in engine (noted in `dealMath.ts` header).

6. **Disputed status vs positive sign-off** — Surface in lifecycle UI; no auto-reconciliation (correct cut for this slice).

7. **Production LLM extractor** — Rules-based parser in prototype; API shape ready.

### Suggested before submission demo

- [x] Memo: Mariana v2 pains (expenses, conversation, paper trail) — `submission/MEMO.md`
- [x] Memo + audit: standard vs (131) / complex vs (56) / blocked % of net (120)
- [x] Deal health: working agent email draft (mailto + copy)
- [ ] Walk `show_0023` on video to prove **net vs** works (demo matrix says “full” — now true in product).
- [ ] On Coastal Spell settle, point at recoup footnote + disputed recoups card.
- [ ] Mention 120 `percentage_of_net` rows as v1.5, not silent failure.
- [ ] Loom: Diego pre-review — share link sent **before** 2am, open in incognito on phone.

## Run stress script locally

```bash
npx tsx scripts/stress-test-settlement.ts
```

(Requires writable temp for `tsx` IPC.)
