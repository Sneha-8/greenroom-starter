import Link from "next/link";
import { FileSpreadsheet, ChevronRight } from "lucide-react";
import { formatMoney } from "@/lib/format";
import type { SettlementCalculation } from "@/lib/dealMath";

export function SettlementPreviewStrip({
  showId,
  calc,
}: {
  showId: string;
  calc: Extract<SettlementCalculation, { supported: true }>;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mt-2 pt-4 border-t border-brand-200/40">
      <div>
        <div className="eyebrow text-[9px] text-brand-700/80">
          Settlement estimate (live)
        </div>
        <div className="text-[22px] font-mono tabular font-semibold text-brand-800 leading-none mt-1">
          {formatMoney(calc.totalToArtist)}
        </div>
        <div className="text-[10px] font-mono text-ink-500 mt-1 max-w-md truncate">
          {calc.finalFormula}
        </div>
      </div>
      <Link
        href={`/shows/${showId}/settle`}
        className="inline-flex items-center gap-1 text-[12px] font-medium text-brand-800 hover:text-brand-900"
      >
        <FileSpreadsheet className="h-3.5 w-3.5" />
        Open worksheet
        <ChevronRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
