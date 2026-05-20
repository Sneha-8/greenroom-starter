import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  FileSpreadsheet,
  Check,
  X,
} from "lucide-react";
import { DemoStressTest } from "@/components/demo/demo-stress-test";
import { DEMO_SCENARIOS, outcomeLabel } from "@/lib/demoScenarios";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

const TOUR_STEPS = [
  {
    n: 1,
    title: "Before — settlement dead end",
    body: "Same Greenroom show page you already use. Vs deals still hit the old empty settle state until terms are captured.",
    href: "/shows/show_0023/settle",
    cta: "Unsupported worksheet",
  },
  {
    n: 2,
    title: "Capture — deal terms on the show",
    body: "On the show, Mariana pastes the agent email in Deal terms, reviews extraction, and applies. Live estimate appears in the header.",
    href: "/shows/show_0368",
    cta: "The Quiet Houses",
  },
  {
    n: 3,
    title: "Settle — full worksheet in product",
    body: "Settle show opens the line-item worksheet: downloads, print, save draft, and vs Option A/B math — not a side demo.",
    href: "/shows/show_0368/settle",
    cta: "Open settlement worksheet",
  },
  {
    n: 4,
    title: "Trust — share with tour manager",
    body: "From the worksheet toolbar: read-only preview link for Diego. Same page Mariana uses at 2am.",
    href: "/shows/show_0368/settle",
    cta: "Share line sheet",
  },
];

export default function DemoPage() {
  return (
    <div className="px-12 py-10 max-w-4xl">
      <Link
        href="/shows"
        className="inline-flex items-center gap-1 text-[12px] text-ink-400 hover:text-ink-900 mb-8 transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to shows
      </Link>

      <div className="rounded-lg border border-brand-300/50 bg-gradient-to-br from-brand-50/80 to-canvas-soft p-6 mb-10">
        <div className="flex items-start gap-3">
          <Sparkles className="h-5 w-5 text-brand-700 mt-0.5 shrink-0" />
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-800 mb-1">
              Submission demo — Deal Sheet
            </div>
            <h1
              className="font-display text-[36px] font-medium text-ink-900 leading-tight"
              style={{ letterSpacing: "-0.02em" }}
            >
              See what changed — and what we deliberately did not guess
            </h1>
            <p className="text-[14px] text-ink-600 mt-3 leading-relaxed max-w-2xl">
              Deal Sheet is embedded in the real show and settlement flows — not a
              bolt-on playground. This page is a reviewer map into{" "}
              <strong className="font-medium text-ink-900">deal modelling</strong>:
              prose to structured terms to auditable math. Stress tests use the
              same parser as production.
            </p>
          </div>
        </div>
      </div>

      {/* Before / After */}
      <h2
        className="font-display text-[22px] font-medium text-ink-900 mb-4"
        style={{ letterSpacing: "-0.02em" }}
      >
        Before vs after (one glance)
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-12">
        <CompareCard
          variant="before"
          title="Starter product (case study)"
          items={[
            "Flat + simple % of gross only",
            "Vs deal → empty state at settle",
            "deal_notes_freetext ignored by engine",
            "Mariana → Google Sheet at 2am",
            "Diego gets a number, not the proof",
          ]}
        />
        <CompareCard
          variant="after"
          title="Deal Sheet (this submission)"
          items={[
            "Paste agent email → extract → confirm",
            "Standard vs math + line-item sheet",
            "Wednesday deal-health warnings",
            "Shareable read-only preview link",
            "AI proposes — Mariana always confirms",
          ]}
        />
      </div>

      {/* Guided tour */}
      <h2
        className="font-display text-[22px] font-medium text-ink-900 mb-4"
        style={{ letterSpacing: "-0.02em" }}
      >
        4-stop guided tour
      </h2>
      <ol className="space-y-4 mb-12">
        {TOUR_STEPS.map((step) => (
          <li
            key={step.n}
            className="flex gap-4 rounded-lg ring-1 ring-ink-200/70 bg-white p-4"
          >
            <span className="shrink-0 w-8 h-8 rounded-full bg-brand-700 text-white text-[12px] font-semibold flex items-center justify-center">
              {step.n}
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-[14px] font-semibold text-ink-900">
                {step.title}
              </div>
              <p className="text-[12.5px] text-ink-600 mt-1 leading-relaxed">
                {step.body}
              </p>
              <Link
                href={step.href}
                className="inline-flex items-center gap-1 mt-2 text-[12px] font-medium text-brand-700 hover:underline"
              >
                {step.cta} <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </li>
        ))}
      </ol>

      {/* Edge cases matrix */}
      <h2
        className="font-display text-[22px] font-medium text-ink-900 mb-2"
        style={{ letterSpacing: "-0.02em" }}
      >
        Edge cases — when we calculate vs when we stop
      </h2>
      <p className="text-[13px] text-ink-600 mb-4 leading-relaxed">
        Not every deal email should auto-run. The product earns trust by knowing
        when to refuse silent guesses.
      </p>
      <div className="overflow-x-auto mb-12 rounded-lg ring-1 ring-ink-200/80">
        <table className="w-full text-[12px]">
          <thead>
            <tr className="bg-canvas-soft text-left border-b border-ink-200/60">
              <th className="py-3 px-4 font-semibold text-ink-700">Scenario</th>
              <th className="py-3 px-4 font-semibold text-ink-700">Outcome</th>
              <th className="py-3 px-4 font-semibold text-ink-700 hidden sm:table-cell">
                New fields?
              </th>
              <th className="py-3 px-4 font-semibold text-ink-700">Try it</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100/80 bg-white">
            {DEMO_SCENARIOS.map((s) => {
              const o = outcomeLabel(s.expectedOutcome);
              return (
                <tr key={s.id}>
                  <td className="py-3 px-4">
                    <div className="font-medium text-ink-900">{s.title}</div>
                    <div className="text-ink-500 mt-0.5">{s.subtitle}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide ring-1 ring-inset ${o.className}`}
                    >
                      {o.label}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-ink-600 hidden sm:table-cell max-w-xs">
                    {s.fieldStrategy}
                  </td>
                  <td className="py-3 px-4">
                    {s.showId ? (
                      <Link
                        href={`/shows/${s.showId}`}
                        className="text-brand-700 font-medium hover:underline"
                      >
                        Open show
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Field philosophy */}
      <Card className="mb-12">
        <CardHeader>
          <CardTitle>Do we create new structured fields?</CardTitle>
          <CardDescription>
            Decision framework for ambiguous or incomplete deals
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-[13px] text-ink-700 leading-relaxed">
          <Rule n={1} ok>
            <strong>Use existing schema first.</strong>{" "}
            <code className="text-[11px] bg-ink-50 px-1 rounded">deal_type</code>,{" "}
            <code className="text-[11px] bg-ink-50 px-1 rounded">guarantee_amount</code>,{" "}
            <code className="text-[11px] bg-ink-50 px-1 rounded">percentage</code>,{" "}
            <code className="text-[11px] bg-ink-50 px-1 rounded">percentage_basis</code>, caps — plus{" "}
            <code className="text-[11px] bg-ink-50 px-1 rounded">deal_notes_freetext</code> as
            canonical prose.
          </Rule>
          <Rule n={2} ok>
            <strong>Warnings, not silent columns.</strong> Gross vs net conflict, recoup
            ambiguity, tier ratchet → surface in UI; Mariana resolves on Wednesday.
          </Rule>
          <Rule n={3} ok>
            <strong>Recoups at settlement, not deal.</strong> Marketing / hospitality overage
            uses existing{" "}
            <code className="text-[11px] bg-ink-50 px-1 rounded">recoups_json</code> on the
            settlement record — where disputes already live.
          </Rule>
          <Rule n={4} ok>
            <strong>Complex escalators → bonuses_json.</strong> Tier ratchets map to existing
            bonus schema in v1.5; v1 flags and estimates standard vs only.
          </Rule>
          <Rule n={5} warn>
            <strong>New fields only when:</strong> recurring across many shows, machine-actionable,
            and cannot fit existing types. Example: walkout pot threshold — v2, not v1.
          </Rule>
          <Rule n={6} warn>
            <strong>Sparse prose → blocked.</strong> If extraction cannot populate type +
            guarantee or %, force manual entry or request cleaner agent email — never invent
            numbers.
          </Rule>
        </CardContent>
      </Card>

      {/* Interactive stress test */}
      <h2
        className="font-display text-[22px] font-medium text-ink-900 mb-2"
        style={{ letterSpacing: "-0.02em" }}
      >
        Live workflow — extract, calculate, download
      </h2>
      <p className="text-[13px] text-ink-600 mb-4 leading-relaxed">
        Paste notes, click <strong className="font-medium text-ink-900">Run extraction &amp; build line sheet</strong> — full vs math runs against real box office data, then download CSV or print.
      </p>
      <DemoStressTest />

      <div className="mt-12 pt-8 border-t border-ink-200/60 flex flex-wrap items-center justify-between gap-4">
        <span className="text-[12px] text-ink-400">
          Full memo: <code className="font-mono">submission/MEMO.md</code>
        </span>
        <Link
          href="/shows/show_0368/settle"
          className="inline-flex items-center gap-2 text-[13px] font-medium text-brand-700 hover:underline"
        >
          <FileSpreadsheet className="h-4 w-4" />
          Jump to hero demo <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

function CompareCard({
  variant,
  title,
  items,
}: {
  variant: "before" | "after";
  title: string;
  items: string[];
}) {
  const isAfter = variant === "after";
  return (
    <div
      className={`rounded-lg p-5 ring-1 ring-inset ${
        isAfter
          ? "bg-brand-50/50 ring-brand-200/70"
          : "bg-ink-50/50 ring-ink-200/60"
      }`}
    >
      <div className="flex items-center gap-2 mb-3">
        {isAfter ? (
          <Check className="h-4 w-4 text-brand-700" />
        ) : (
          <X className="h-4 w-4 text-ink-400" />
        )}
        <span className="text-[13px] font-semibold text-ink-900">{title}</span>
      </div>
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="text-[12.5px] text-ink-600 flex gap-2 leading-snug">
            <span className="text-ink-300">·</span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Rule({
  n,
  ok,
  warn,
  children,
}: {
  n: number;
  ok?: boolean;
  warn?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span
        className={`shrink-0 w-6 h-6 rounded-full text-[11px] font-semibold flex items-center justify-center ${
          warn ? "bg-amber-100 text-amber-800" : "bg-brand-100 text-brand-800"
        }`}
      >
        {n}
      </span>
      <div>{children}</div>
    </div>
  );
}
