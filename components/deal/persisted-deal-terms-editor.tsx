"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Deal } from "@/db/schema";
import { StructuredDealForm } from "@/components/deal/structured-deal-form";
import {
  structuredTermsFromDeal,
  termsToPatchBody,
  type StructuredDealTerms,
} from "@/lib/structuredDealTerms";
import type { SettlementCalculation } from "@/lib/dealMath";

type Props = {
  showId: string;
  deal: Deal;
};

export function PersistedDealTermsEditor({ showId, deal }: Props) {
  const router = useRouter();
  const [terms, setTerms] = useState<StructuredDealTerms>(() =>
    structuredTermsFromDeal(deal),
  );
  const [preview, setPreview] = useState<SettlementCalculation | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTerms(structuredTermsFromDeal(deal));
  }, [deal]);

  const fetchPreview = useCallback(
    async (next: StructuredDealTerms) => {
      setPreviewLoading(true);
      try {
        const res = await fetch(`/api/shows/${showId}/line-sheet`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ terms: next }),
        });
        if (!res.ok) throw new Error("preview failed");
        const data = (await res.json()) as { calculation: SettlementCalculation };
        setPreview(data.calculation);
      } catch {
        setPreview(null);
      } finally {
        setPreviewLoading(false);
      }
    },
    [showId],
  );

  useEffect(() => {
    const t = window.setTimeout(() => fetchPreview(terms), 400);
    return () => window.clearTimeout(t);
  }, [terms, fetchPreview]);

  const save = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch(`/api/shows/${showId}/deal`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(termsToPatchBody(terms)),
      });
      if (!res.ok) throw new Error("save failed");
      setSaved(true);
      router.refresh();
      window.setTimeout(() => setSaved(false), 2500);
    } catch {
      setError("Could not save deal terms.");
    } finally {
      setSaving(false);
    }
  };

  const previewOk = preview && preview.supported;

  return (
    <div className="rounded-lg ring-1 ring-ink-200/70 bg-canvas-soft/50 p-4 space-y-4">
      <div>
        <div className="text-[12px] font-semibold text-ink-900">
          Structured terms (system of record)
        </div>
        <p className="text-[11.5px] text-ink-500 mt-0.5 leading-relaxed">
          Settlement math reads these fields — not the prose below. Change guarantee,
          %, or caps here without re-pasting the agent email.
        </p>
      </div>

      <StructuredDealForm terms={terms} onChange={setTerms} />

      {previewLoading && (
        <p className="text-[11px] text-ink-400 flex items-center gap-1.5">
          <Loader2 className="h-3 w-3 animate-spin" />
          Updating preview…
        </p>
      )}

      {previewOk && (
        <div className="rounded-md bg-ink-900 px-3 py-2.5">
          <div className="text-[10px] uppercase tracking-wider text-ink-500">
            Live preview — total to artist
          </div>
          <div className="text-[18px] font-mono tabular font-bold text-brand-300 mt-0.5">
            {new Intl.NumberFormat("en-US", {
              style: "currency",
              currency: "USD",
            }).format(preview.totalToArtist)}
          </div>
        </div>
      )}

      {preview && !preview.supported && (
        <p className="text-[11px] text-amber-800 bg-amber-50 rounded-md px-3 py-2 ring-1 ring-amber-200/60">
          {preview.reason}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="brand"
          size="sm"
          onClick={save}
          disabled={saving}
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : saved ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          {saved ? "Saved" : "Save terms"}
        </Button>
        {error && (
          <span className="text-[11px] text-rose-700">{error}</span>
        )}
      </div>
    </div>
  );
}
