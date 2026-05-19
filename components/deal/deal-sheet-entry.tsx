"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Check, AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlainBadge } from "@/components/ui/badge";
import type { Deal } from "@/db/schema";
import type { ParsedDeal, Confidence } from "@/lib/parseDeal";

type Props = {
  showId: string;
  deal: Deal;
  agentName?: string | null;
};

const CONFIDENCE_STYLE: Record<Confidence, string> = {
  high: "bg-brand-50 text-brand-800 ring-brand-200/60",
  review: "bg-amber-50 text-amber-800 ring-amber-200/60",
  unclear: "bg-rose-50 text-rose-800 ring-rose-200/60",
};

export function DealSheetEntry({ showId, deal, agentName }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<"structured" | "paste">("structured");
  const [text, setText] = useState(deal.dealNotesFreetext ?? "");
  const [parsed, setParsed] = useState<ParsedDeal | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runParse = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/parse-deal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, showId }),
      });
      if (!res.ok) throw new Error("Parse failed");
      const data = (await res.json()) as { parsed: ParsedDeal };
      setParsed(data.parsed);
      setMode("paste");
    } catch {
      setError("Could not parse deal text. Try again or edit fields manually.");
    } finally {
      setLoading(false);
    }
  }, [text, showId]);

  const confirmDeal = async () => {
    if (!parsed) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/shows/${showId}/deal`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dealType:
            parsed.dealType === "unknown" ? deal.dealType : parsed.dealType,
          guaranteeAmount: parsed.guaranteeAmount,
          percentage: parsed.percentage,
          percentageBasis: parsed.percentageBasis,
          expenseCap: parsed.expenseCap,
          hospitalityCap: parsed.hospitalityCap,
          dealNotesFreetext: text,
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      router.refresh();
      setParsed(null);
    } catch {
      setError("Could not save deal terms.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-lg ring-1 ring-brand-200/50 bg-brand-50/15 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand-700" />
            <span className="text-[13px] font-semibold text-ink-900">
              Deal Sheet — parse from email
            </span>
          </div>
          <p className="text-[12px] text-ink-500 mt-1 max-w-xl leading-relaxed">
            Paste the agent email or contract language. Greenroom extracts structured
            fields — you review every line before anything calculates.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant={mode === "structured" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => {
              setMode("structured");
              setParsed(null);
            }}
          >
            Structured fields
          </Button>
          <Button
            type="button"
            variant={mode === "paste" ? "brand" : "ghost"}
            size="sm"
            onClick={() => setMode("paste")}
          >
            Paste deal
          </Button>
        </div>
      </div>

      {mode === "paste" && (
        <>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste deal email, contract excerpt, or your notes…"
            className="w-full min-h-[100px] rounded-lg bg-white text-[13px] text-ink-900 p-4 ring-1 ring-ink-200/80 placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-700/40 leading-relaxed"
            spellCheck={false}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="brand"
              size="sm"
              onClick={runParse}
              disabled={loading || !text.trim()}
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Extract deal terms
            </Button>
          </div>
        </>
      )}

      {error && (
        <p className="text-[12px] text-rose-700 flex items-center gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}

      {parsed && (
        <ExtractionReview
          parsed={parsed}
          agentName={agentName}
          saving={saving}
          onConfirm={confirmDeal}
          onCancel={() => setParsed(null)}
        />
      )}
    </div>
  );
}

function ExtractionReview({
  parsed,
  agentName,
  saving,
  onConfirm,
  onCancel,
}: {
  parsed: ParsedDeal;
  agentName?: string | null;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const fields = [
    { key: "dealType", label: "Deal type", display: parsed.dealType.replace(/_/g, " ") },
    {
      key: "guaranteeAmount",
      label: "Guarantee",
      display:
        parsed.guaranteeAmount != null
          ? `$${parsed.guaranteeAmount.toLocaleString()}`
          : "—",
    },
    {
      key: "percentage",
      label: "Percentage",
      display:
        parsed.percentage != null
          ? `${(parsed.percentage * 100).toFixed(0)}% of ${parsed.percentageBasis ?? "?"}`
          : "—",
    },
    {
      key: "expenseCap",
      label: "Expense cap",
      display:
        parsed.expenseCap != null ? `$${parsed.expenseCap.toLocaleString()}` : "—",
    },
    {
      key: "hospitalityCap",
      label: "Hospitality cap",
      display:
        parsed.hospitalityCap != null
          ? `$${parsed.hospitalityCap.toLocaleString()}`
          : "—",
    },
  ];

  return (
    <div className="rounded-lg bg-white ring-1 ring-ink-200/70 overflow-hidden">
      <div className="px-4 py-3 border-b border-ink-100/80 bg-canvas-soft">
        <div className="text-[12px] font-semibold text-ink-900">
          Review extraction — nothing saves until you confirm
        </div>
        {agentName && (
          <div className="text-[11px] text-ink-400 mt-0.5">Agent: {agentName}</div>
        )}
      </div>

      {parsed.warnings.length > 0 && (
        <ul className="px-4 py-3 space-y-2 border-b border-ink-100/60 bg-amber-50/30">
          {parsed.warnings.map((w, i) => (
            <li key={i} className="text-[12px] text-amber-900 flex gap-2 leading-snug">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              {w.message}
            </li>
          ))}
        </ul>
      )}

      <div className="divide-y divide-ink-100/70">
        {fields.map((f) => {
          const src = parsed.fieldSources[f.key];
          return (
            <div
              key={f.key}
              className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-2 px-4 py-3"
            >
              <div className="text-[11px] font-medium text-ink-500 uppercase tracking-wide">
                {f.label}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[14px] font-mono tabular text-ink-900">
                    {f.display}
                  </span>
                  {src && (
                    <span
                      className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium ring-1 ring-inset ${CONFIDENCE_STYLE[src.confidence]}`}
                    >
                      {src.confidence}
                    </span>
                  )}
                </div>
                {src?.sourceText && (
                  <div className="text-[11px] text-ink-400 mt-1 font-mono leading-snug">
                    &ldquo;{src.sourceText.slice(0, 80)}
                    {src.sourceText.length > 80 ? "…" : ""}&rdquo;
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-4 py-3 flex flex-wrap gap-2 border-t border-ink-100/80 bg-canvas-soft">
        <Button type="button" variant="brand" size="sm" onClick={onConfirm} disabled={saving}>
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Check className="h-3.5 w-3.5" />
          )}
          Confirm deal terms
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        {parsed.unsupportedFeatures.length > 0 && (
          <PlainBadge variant="amber">Complex terms flagged</PlainBadge>
        )}
      </div>
    </div>
  );
}