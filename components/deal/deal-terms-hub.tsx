"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Sparkles,
  Check,
  AlertTriangle,
  Loader2,
  FileSpreadsheet,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlainBadge } from "@/components/ui/badge";
import { StructuredDealForm } from "@/components/deal/structured-deal-form";
import type { Deal } from "@/db/schema";
import type { ParsedDeal } from "@/lib/parseDeal";
import type { SettlementCalculation } from "@/lib/dealMath";
import {
  structuredTermsFromParsed,
  termsToPatchBody,
  type StructuredDealTerms,
} from "@/lib/structuredDealTerms";

type LineSheetResponse = {
  parsed: ParsedDeal | null;
  calculation: SettlementCalculation;
};

type Props = {
  showId: string;
  deal: Deal;
  agentName?: string | null;
  worksheetReady: boolean;
};

export function DealTermsHub({
  showId,
  deal,
  agentName,
  worksheetReady,
}: Props) {
  const router = useRouter();
  const [text, setText] = useState(deal.dealNotesFreetext ?? "");
  const [parsed, setParsed] = useState<ParsedDeal | null>(null);
  const [reviewTerms, setReviewTerms] = useState<StructuredDealTerms | null>(
    null,
  );
  const [calcPreview, setCalcPreview] = useState<SettlementCalculation | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPreview = useCallback(
    async (prose: string, terms: StructuredDealTerms) => {
      setPreviewLoading(true);
      try {
        const res = await fetch(`/api/shows/${showId}/line-sheet`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: prose, terms }),
        });
        if (!res.ok) throw new Error("failed");
        const data = (await res.json()) as LineSheetResponse;
        setCalcPreview(data.calculation);
      } catch {
        setCalcPreview(null);
      } finally {
        setPreviewLoading(false);
      }
    },
    [showId],
  );

  const runBuild = useCallback(async () => {
    setLoading(true);
    setError(null);
    setParsed(null);
    setReviewTerms(null);
    setCalcPreview(null);
    try {
      const res = await fetch(`/api/shows/${showId}/line-sheet`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error("failed");
      const data = (await res.json()) as LineSheetResponse;
      if (!data.parsed) throw new Error("no parse");
      setParsed(data.parsed);
      const terms = structuredTermsFromParsed(data.parsed);
      setReviewTerms(terms);
      setCalcPreview(data.calculation);
    } catch {
      setError(
        "Could not read this deal against show data. Check the text and try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [text, showId]);

  useEffect(() => {
    if (!parsed || !reviewTerms) return;
    const t = window.setTimeout(() => fetchPreview(text, reviewTerms), 350);
    return () => window.clearTimeout(t);
  }, [reviewTerms, parsed, text, fetchPreview]);

  const applyDeal = async () => {
    if (!reviewTerms) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/shows/${showId}/deal`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(termsToPatchBody(reviewTerms, text)),
      });
      if (!res.ok) throw new Error("save failed");
      setParsed(null);
      setReviewTerms(null);
      router.refresh();
      if (calcPreview?.supported) {
        router.push(`/shows/${showId}/settle`);
      }
    } catch {
      setError("Could not save deal terms.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {worksheetReady && !parsed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-brand-50/60 ring-1 ring-brand-200/60 px-4 py-3">
          <div className="text-[12px] text-brand-900">
            <span className="font-semibold">Settlement worksheet is ready</span>
            <span className="text-brand-800/80">
              {" "}
              — edit structured terms above or re-import from email below.
            </span>
          </div>
          <Link href={`/shows/${showId}/settle`}>
            <Button variant="brand" size="sm">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Open worksheet
            </Button>
          </Link>
        </div>
      )}

      <div>
        <label
          htmlFor="deal-prose"
          className="text-[11px] font-medium text-ink-600 uppercase tracking-wide"
        >
          Import from agent email
        </label>
        <textarea
          id="deal-prose"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste the deal email — e.g. $6,583 vs 85% of GROSS, whichever greater…"
          className="mt-2 w-full min-h-[88px] rounded-lg bg-white text-[13px] text-ink-900 p-3 ring-1 ring-ink-200/80 placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-700/40 leading-relaxed"
          spellCheck={false}
        />
        <p className="text-[11px] text-ink-400 mt-1.5 leading-snug">
          Paste once to extract. After that, edit structured terms directly — no
          need to change prose for every tweak.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="brand"
          size="sm"
          onClick={runBuild}
          disabled={loading || !text.trim()}
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          Parse deal & preview settlement
        </Button>
      </div>

      {error && (
        <p className="text-[12px] text-rose-700 flex items-center gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}

      {parsed && reviewTerms && (
        <ReviewPanel
          parsed={parsed}
          reviewTerms={reviewTerms}
          onTermsChange={setReviewTerms}
          calc={calcPreview}
          previewLoading={previewLoading}
          agentName={agentName}
          saving={saving}
          onApply={applyDeal}
          onCancel={() => {
            setParsed(null);
            setReviewTerms(null);
            setCalcPreview(null);
          }}
        />
      )}
    </div>
  );
}

function ReviewPanel({
  parsed,
  reviewTerms,
  onTermsChange,
  calc,
  previewLoading,
  agentName,
  saving,
  onApply,
  onCancel,
}: {
  parsed: ParsedDeal;
  reviewTerms: StructuredDealTerms;
  onTermsChange: (t: StructuredDealTerms) => void;
  calc: SettlementCalculation | null;
  previewLoading: boolean;
  agentName?: string | null;
  saving: boolean;
  onApply: () => void;
  onCancel: () => void;
}) {
  const calcOk = calc && calc.supported;

  return (
    <div className="rounded-lg ring-1 ring-brand-300/40 overflow-hidden">
      <div className="px-4 py-3 bg-brand-800 text-white">
        <div className="text-[12px] font-semibold">Review & edit before applying</div>
        {agentName && (
          <div className="text-[11px] text-brand-200/90 mt-0.5">{agentName}</div>
        )}
        <p className="text-[11px] text-brand-200/80 mt-1">
          Adjust any field — preview updates live. Prose stays as reference.
        </p>
      </div>

      {parsed.warnings.length > 0 && (
        <ul className="px-4 py-2 space-y-1.5 bg-amber-50 border-b border-amber-100">
          {parsed.warnings.map((w, i) => (
            <li key={i} className="text-[11px] text-amber-900 flex gap-1.5">
              <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" />
              {w.message}
            </li>
          ))}
        </ul>
      )}

      <div className="px-4 py-3 bg-white border-b border-ink-100">
        <StructuredDealForm
          terms={reviewTerms}
          onChange={onTermsChange}
          fieldSources={parsed.fieldSources}
        />
        {previewLoading && (
          <p className="text-[11px] text-ink-400 mt-2 flex items-center gap-1.5">
            <Loader2 className="h-3 w-3 animate-spin" />
            Recalculating preview…
          </p>
        )}
      </div>

      {calcOk ? (
        <div className="px-4 py-3 bg-ink-900 border-t border-ink-800">
          <div className="text-[10px] uppercase tracking-wider text-ink-500">
            Preview — total to artist
          </div>
          <div className="text-[24px] font-mono tabular font-bold text-brand-300 mt-1">
            {new Intl.NumberFormat("en-US", {
              style: "currency",
              currency: "USD",
            }).format(calc.totalToArtist)}
          </div>
          <div className="text-[10px] font-mono text-ink-500 mt-1">
            {calc.finalFormula}
          </div>
        </div>
      ) : calc && !calc.supported ? (
        <div className="px-4 py-3 bg-amber-50 text-[12px] text-amber-900 border-t border-amber-100">
          Worksheet not ready: {calc.reason}
        </div>
      ) : null}

      <div className="px-4 py-3 flex flex-wrap gap-2 bg-canvas-soft border-t border-ink-100">
        <Button
          type="button"
          variant="brand"
          size="sm"
          onClick={onApply}
          disabled={saving || !calcOk}
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Check className="h-3.5 w-3.5" />
          )}
          Apply & open settlement worksheet
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        {!calcOk && (
          <PlainBadge variant="amber">Fix deal type to continue</PlainBadge>
        )}
      </div>
    </div>
  );
}
