"use client";

import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SettlementLineSheet } from "@/components/settlement/settlement-line-sheet";
import { formatMoney } from "@/lib/format";
import type { SettlementCalculation } from "@/lib/dealMath";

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

export function LineSheetPanel({
  calc,
  exports,
  artistName,
}: {
  calc: Extract<SettlementCalculation, { supported: true }>;
  exports: Exports;
  artistName: string;
}) {
  const printSheet = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`
      <!DOCTYPE html><html><head><title>Settlement Line Sheet</title>
      <style>
        body { font-family: ui-monospace, monospace; font-size: 12px; padding: 24px; max-width: 640px; }
        h1 { font-size: 16px; margin-bottom: 8px; }
        pre { white-space: pre-wrap; line-height: 1.5; }
      </style></head><body>
      <h1>${artistName} — Settlement Line Sheet</h1>
      <pre>${exports.plainText.replace(/</g, "&lt;")}</pre>
      </body></html>`);
    w.document.close();
    w.print();
  };

  return (
    <div className="rounded-lg overflow-hidden ring-1 ring-brand-300/50 mt-4">
      <div className="px-4 py-3 bg-brand-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-brand-200 font-semibold">
            Settlement line sheet
          </div>
          <div className="text-[22px] font-mono tabular font-bold text-white mt-1">
            {formatMoney(calc.totalToArtist)}
          </div>
          <div className="text-[11px] text-brand-200/80 mt-0.5 font-mono">
            {calc.finalFormula}
          </div>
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
            Download sheet
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={printSheet}>
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </Button>
        </div>
      </div>
      <SettlementLineSheet calc={calc} nightMode />
    </div>
  );
}
