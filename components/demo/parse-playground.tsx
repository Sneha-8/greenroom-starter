"use client";

import { useState } from "react";
import { Sparkles, Loader2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DEMO_SCENARIOS,
  outcomeLabel,
  summarizeParse,
  type DemoScenario,
} from "@/lib/demoScenarios";
import type { ParsedDeal } from "@/lib/parseDeal";

export function ParsePlayground() {
  const [active, setActive] = useState<DemoScenario>(DEMO_SCENARIOS[0]);
  const [text, setText] = useState(DEMO_SCENARIOS[0].prose);
  const [parsed, setParsed] = useState<ParsedDeal | null>(null);
  const [loading, setLoading] = useState(false);

  const loadScenario = (s: DemoScenario) => {
    setActive(s);
    setText(s.prose);
    setParsed(null);
  };

  const runParse = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/parse-deal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = (await res.json()) as { parsed: ParsedDeal };
      setParsed(data.parsed);
    } finally {
      setLoading(false);
    }
  };

  const outcome = outcomeLabel(active.expectedOutcome);

  return (
    <div className="rounded-lg ring-1 ring-ink-200/80 bg-white overflow-hidden">
      <div className="px-5 py-4 border-b border-ink-100/80 bg-canvas-soft">
        <div className="text-[13px] font-semibold text-ink-900">
          Stress test — paste scenarios
        </div>
        <p className="text-[12px] text-ink-500 mt-1 leading-relaxed">
          Same API as show detail. Pick a scenario, extract, and see when the
          product calculates vs when it forces human review.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 p-4 border-b border-ink-100/60">
        {DEMO_SCENARIOS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => loadScenario(s)}
            className={`text-[11px] px-2.5 py-1.5 rounded-md ring-1 ring-inset transition-colors ${
              active.id === s.id
                ? "bg-brand-700 text-white ring-brand-800"
                : "bg-white text-ink-600 ring-ink-200/80 hover:bg-ink-50"
            }`}
          >
            {s.title}
          </button>
        ))}
      </div>

      <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full min-h-[120px] text-[12px] p-3 rounded-lg ring-1 ring-ink-200/80 font-mono leading-relaxed"
          />
          <Button
            type="button"
            variant="brand"
            size="sm"
            className="mt-2"
            onClick={runParse}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Run extraction
          </Button>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded ring-1 ring-inset ${outcome.className}`}
            >
              Expected: {outcome.label}
            </span>
            {parsed && (
              <span className="text-[10px] text-ink-400">
                Parser ran — compare to expected
              </span>
            )}
          </div>

          {parsed ? (
            <div className="rounded-lg bg-canvas-soft ring-1 ring-ink-200/60 p-3 space-y-2">
              {summarizeParse(parsed).map((line, i) => (
                <div key={i} className="text-[12px] font-mono text-ink-800">
                  {line}
                </div>
              ))}
              {parsed.warnings.map((w, i) => (
                <div
                  key={i}
                  className="text-[11px] text-amber-900 flex gap-1.5 leading-snug"
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {w.message}
                </div>
              ))}
              {parsed.warnings.length === 0 && parsed.dealType !== "unknown" && (
                <div className="text-[11px] text-brand-800 flex gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  No parser warnings — ready for Mariana review
                </div>
              )}
            </div>
          ) : (
            <p className="text-[12px] text-ink-400">
              Run extraction to see parser output for this scenario.
            </p>
          )}

          <div className="text-[11px] text-ink-600 leading-relaxed border-t border-ink-100/80 pt-3">
            <strong className="text-ink-800">Field strategy:</strong>{" "}
            {active.fieldStrategy}
          </div>
        </div>
      </div>
    </div>
  );
}
