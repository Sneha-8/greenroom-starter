"use client";

import { useState } from "react";
import { Download, Printer, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SettlementLineSheet } from "@/components/settlement/settlement-line-sheet";
import { SharePreviewButton } from "@/components/settlement/share-preview-button";
import { formatMoney } from "@/lib/format";
import type { SettlementCalculation } from "@/lib/dealMath";
import type { Recoup } from "@/db/schema";

type Exports = {
  csv: string;
  plainText: string;
  filenameBase: string;
};

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function agreedRecoupTotal(recoups: Recoup[]): number {
  return recoups
    .filter((r) => r.status === "agreed")
    .reduce((s, r) => s + r.amount, 0);
}

export function SettleWorksheet({
  showId,
  calc,
  exports,
  artistName,
  existingTotal,
  recoups = [],
}: {
  showId: string;
  calc: Extract<SettlementCalculation, { supported: true }>;
  exports: Exports;
  artistName: string;
  existingTotal?: number | null;
  recoups?: Recoup[];
}) {
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const recoupTotal = agreedRecoupTotal(recoups);

  const printSheet = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`
      <!DOCTYPE html><html><head><title>Settlement — ${artistName}</title>
      <style>
        body { font-family: ui-monospace, monospace; font-size: 12px; padding: 24px; max-width: 720px; }
        h1 { font-size: 16px; margin-bottom: 8px; }
        pre { white-space: pre-wrap; line-height: 1.5; }
      </style></head><body>
      <h1>${artistName} — Settlement worksheet</h1>
      <pre>${exports.plainText.replace(/</g, "&lt;")}</pre>
      </body></html>`);
    w.document.close();
    w.print();
  };

  const recordDraft = async () => {
    setRecording(true);
    try {
      const res = await fetch(`/api/shows/${showId}/settlement`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          totalToArtist: calc.totalToArtist,
          calculation: calc,
          grossBoxOffice: calc.steps.find((s) =>
            s.label.toLowerCase().includes("gross box"),
          )?.value,
        }),
      });
      if (res.ok) setRecorded(true);
    } finally {
      setRecording(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg ring-1 ring-brand-200/60 bg-brand-50/30 px-5 py-4">
        <div>
          <div className="eyebrow text-[10px] text-brand-800/80">
            Total to artist
          </div>
          <div className="text-[32px] font-mono tabular font-bold text-ink-900 leading-none mt-1">
            {formatMoney(calc.totalToArtist)}
          </div>
          <div className="text-[11px] font-mono text-ink-500 mt-1">
            {calc.finalFormula}
          </div>
          {existingTotal != null && existingTotal !== calc.totalToArtist && (
            <div className="text-[11px] text-amber-800 mt-2">
              Logged in Greenroom (may be off-platform):{" "}
              {formatMoney(existingTotal)}
            </div>
          )}
        </div>
        <SharePreviewButton showId={showId} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() =>
            downloadBlob(
              exports.csv,
              `${exports.filenameBase}.csv`,
              "text/csv;charset=utf-8",
            )
          }
        >
          <Download className="h-3.5 w-3.5" />
          Download CSV
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() =>
            downloadBlob(
              exports.plainText,
              `${exports.filenameBase}.txt`,
              "text/plain;charset=utf-8",
            )
          }
        >
          <Download className="h-3.5 w-3.5" />
          Download worksheet
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={printSheet}>
          <Printer className="h-3.5 w-3.5" />
          Print / PDF
        </Button>
        <Button
          type="button"
          variant="brand"
          size="sm"
          onClick={recordDraft}
          disabled={recording || recorded}
        >
          {recording ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          {recorded ? "Saved to show" : "Save draft settlement"}
        </Button>
      </div>

      <SettlementLineSheet calc={calc} recoupTotal={recoupTotal} />
    </div>
  );
}
