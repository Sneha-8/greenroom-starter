# Case study submission — Deal modelling

**Repo:** [Sneha-8/greenroom-starter](https://github.com/Sneha-8/greenroom-starter)  
**Branch:** `new-deal-modelling-workflow`  
**Memo:** `MEMO.pdf` (local only, attach separately — not in repo)

| File | Purpose |
|------|---------|
| [MEMO.md](./MEMO.md) | Long-form product memo (in repo) |
| `generate_memo_pdf.py` | Regenerate 2-page PDF locally → `submission/MEMO.pdf` (gitignored) |
| [STRESS-TEST-AUDIT.md](./STRESS-TEST-AUDIT.md) | Corpus stress test notes |

---

## Setup (reviewers)

```bash
git clone https://github.com/Sneha-8/greenroom-starter.git
cd greenroom-starter
git checkout new-deal-modelling-workflow
npm install
npm run dev:clean
```

Open **http://127.0.0.1:3000** (or http://localhost:3000).

Optional sanity checks before demo:

```bash
npx tsc --noEmit
npm run build
```

---

## Demo path (5 minutes)

Hero show: **The Quiet Houses** — `show_0368` (standard vs: $6,583 vs 85% of gross).

| Step | URL / action |
|------|----------------|
| 1 | http://127.0.0.1:3000/shows/show_0368 |
| 2 | Scroll to **Deal terms** — structured fields (system of record) and agent prose |
| 3 | Edit guarantee or % directly → live preview updates (no re-parse) → **Save terms** |
| 4 | Or paste agent email → **Parse deal & preview settlement** → review extraction → **Apply & open settlement worksheet** |
| 5 | http://127.0.0.1:3000/shows/show_0368/settle — line sheet, **Share line sheet**, **Download worksheet** |
| 6 | Sidebar **Open demo** (`/demo`) for guided edge cases |

**Important:** Use `/shows/show_0368`, not `/shows/shows/show_0368` (double `shows` → 404).

---

## What this branch adds

- Prose/email → structured deal terms (AI parse with confirm gate)
- Editable structured terms on the show record (settlement math reads these fields)
- In-app vs settlement + auditable line sheet on the existing settle path
- Shareable read-only line sheet preview
- Honest blockers + clarification email draft for unsupported deals (% of net, etc.)

---

## Troubleshooting

### Port 3000 already in use

```bash
npm run dev:clean
```

This kills processes on 3000/3001 and starts Next on **127.0.0.1:3000**. Or manually:

```bash
lsof -ti:3000 | xargs kill -9
npm run dev
```

### Page 404 on show or settle

- Correct: `/shows/show_0368` and `/shows/show_0368/settle`
- Wrong: `/shows/shows/show_0368`

### Settle page blank or compile error

If you see JSX errors mentioning `motion` tags, pull latest `new-deal-modelling-workflow` (fixed in `persisted-deal-terms-editor.tsx`). Then:

```bash
rm -rf .next
npm run dev:clean
```

### "Can't settle here" / unsupported deal

Expected for deals the engine does not support yet (e.g. **% of net**). The UI should show a blocker and **Open in email** / clarification draft — not silent failure. Try `show_0368` for the happy path.

### Parse or preview does nothing

- Dev server must be running (`npm run dev` or `dev:clean`)
- Check terminal for API errors on `POST /api/parse-deal` or `POST /api/shows/[id]/line-sheet`
- Hard refresh: **⌘⇧R** (Mac) or **Ctrl+Shift+R** (Windows/Linux)

### Database empty or corrupted

```bash
npm run db:reset
```

Regenerates `data/greenroom.db` (~5 seconds, deterministic seed).

### Build fails after pull

```bash
rm -rf node_modules .next
npm install
npm run build
```

### Regenerate local memo PDF

```bash
cd submission
python3 -m venv .pdf-venv
.pdf-venv/bin/pip install fpdf2
.pdf-venv/bin/python generate_memo_pdf.py
```

Output: `submission/MEMO.pdf` (gitignored — submit separately).

### Stress test (optional)

From repo root:

```bash
npx tsx scripts/stress-test-settlement.ts
```

See [STRESS-TEST-AUDIT.md](./STRESS-TEST-AUDIT.md) for corpus notes.

---

## Push to your fork (candidates)

`origin` may still point at `samay-cbh/greenroom-starter` (read-only). Push to your fork:

```bash
git push https://github.com/YOUR-USERNAME/greenroom-starter.git new-deal-modelling-workflow
```

Replace `YOUR-USERNAME` with your GitHub handle.
