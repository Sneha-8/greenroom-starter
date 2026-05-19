"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Check,
  AlertTriangle,
  Loader2,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlainBadge } from "@/components/ui/badge";
import { LineSheetPanel } from "@/components/deal/line-sheet-panel";
import type { Deal } from "@/db/schema";
import type { ParsedDeal, Confidence } from "@/lib/parseDeal";
import type { SettlementCalculation } from "@/lib/dealMath";
import Link from "next/link";

const CONFIDENCE_STYLE: Record<Confidence, string> = {
  high: "bg-brand-50 text-brand-800 ring-brand-200/60",
  review: "bg-amber-50 text-amber-800 ring-amber-200/60",
  unclear: "bg-rose-50 text-rose-800 ring-rose-200/60",
};

type LineSheetResponse = {
  parsed: ParsedDeal;
  calculation: SettlementCalculation;
  exports: {
    csv: string;
    plainText: string;
    filenameBase: string;
  } | null;
  meta: { artistName: string; showDate: string; venueName?: string };
};

type Props = {
  showId: string;
  deal: Deal;
  agentName?: string | null;
  initialText?: string;
  compact?: boolean;
};

export function DealSheetWorkflow({
  showId,
  deal,
  agentName,
  initialText,
  compact = false,
}: Props) {
  const router = useRouter();
  const [text, setText] = useState(initialText ?? deal.dealNotesFreetext ?? "");
  const [result, setResult] = useState<LineSheetResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runExtraction = useCallback(async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`/api/shows/${showId}/line-sheet`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error("Request failed");
      const data = (await res.json()) as LineSheetResponse;
      setResult(data);
    } catch {
      setError("Could not parse deal or build line sheet. Check the show has box office data.");
    } finally {
      setLoading(false);
    }
  }, [text, showId]);

  const confirmDeal = async () => {
    if (!result?.parsed) return;
    const parsed = result.parsed;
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
    } catch {
      setError("Could not save deal terms.");
    } finally {
      setSaving(false);
    }
  };

  const parsed = result?.parsed ?? null;
  const calc = result?.calculation;
  const supported =
    calc && calc.supported && result?.exports != null ? calc : null;

  return (
    <div
      className={
        compact
          ? "space-y-4"
          : "rounded-lg ring-1 ring-brand-200/50 bg-brand-50/15 p-5 space-y-4"
      }
    >
      {!compact && (
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand-700" />
            <span className="text-[13px] font-semibold text-ink-900">
              Deal Sheet — paste, extract, calculate
            </span>
          </div>
          <p className="text-[12px] text-ink-500 mt-1 max-w-xl leading-relaxed">
            Paste deal notes or an agent email. One click runs extraction, full
            settlement math, and a downloadable line sheet.
          </p>
        </div>
      )}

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
          onClick={runExtraction}
          disabled={loading || !text.trim()}
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          Run extraction & build line sheet
        </Button>
        {supported && (
          <Link href={`/shows/${showId}/settle`}>
            <Button type="button" variant="secondary" size="sm">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Open full settle page
            </Button>
          </Link>
        )}
      </div>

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
          onClear={() => setResult(null)}
        />
      )}

      {calc && !calc.supported && (
        <div className="rounded-lg bg-amber-50 ring-1 ring-amber-200/70 p-4 text-[13px] text-amber-900">
          <strong>Calculator cannot run yet:</strong> {calc.reason}
          <p className="mt-2 text-[12px] text-amber-800">
            Extraction completed — fix deal type or missing fields, then run again.
          </p>
        </div>
      )}

      {supported && result?.exports && (
        <LineSheetPanel
          calc={supported}
          exports={result.exports}
          artistName={result.meta.artistName}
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
  onClear,
}: {
  parsed: ParsedDeal;
  agentName?: string | null;
  saving: boolean;
  onConfirm: () => void;
  onClear: () => void;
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
          Extracted deal terms — review before saving to show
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
          Save deal terms to show
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onClear}>
          Clear
        </Button>
        {parsed.unsupportedFeatures.length > 0 && (
          <PlainBadge variant="amber">Complex terms flagged</PlainBadge>
        )}
      </div>
    </div>
  );
}
