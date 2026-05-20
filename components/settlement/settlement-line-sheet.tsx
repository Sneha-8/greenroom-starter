import { formatMoney } from "@/lib/format";
import type { SettlementCalculation } from "@/lib/dealMath";

const SOURCE_LABEL: Record<string, string> = {
  ticketing: "ticketing",
  expense: "expense",
  deal_term: "deal",
  calculation: "calc",
};

export function SettlementLineSheet({
  calc,
  recoupTotal = 0,
}: {
  calc: Extract<SettlementCalculation, { supported: true }>;
  /** Agreed recoups (not disputed) — shown for transparency; v1 does not auto-deduct from deal math */
  recoupTotal?: number;
}) {
  const netAfterRecoups =
    recoupTotal > 0 ? calc.totalToArtist - recoupTotal : null;

  return (
    <div className="rounded-lg ring-1 ring-ink-200/70 bg-white overflow-hidden">
      {calc.vsComparison && (
        <div className="grid grid-cols-2 gap-3 p-5 pb-0">
          <VsOptionCard
            label="Option A — Guarantee"
            amount={calc.vsComparison.optionA}
            selected={calc.vsComparison.winner === "guarantee"}
          />
          <VsOptionCard
            label="Option B — Percentage"
            amount={calc.vsComparison.optionB}
            selected={calc.vsComparison.winner === "percentage"}
            subtitle={`${calc.vsComparison.percentageBasis} basis`}
          />
        </div>
      )}

      <div className="font-mono text-[13px] tabular divide-y divide-ink-100/80 px-5">
        {calc.steps.map((step, i) => (
          <LineRow
            key={i}
            label={step.label}
            value={step.value}
            note={step.note}
            source={step.source}
            emphasis={
              step.label.startsWith("Result:") || step.label.startsWith("Option")
            }
          />
        ))}
      </div>

      <div className="flex items-baseline justify-between px-5 py-4 border-t border-ink-200/60 bg-brand-50/25">
        <span className="text-[13px] font-semibold text-ink-900">
          Total to artist (deal terms)
        </span>
        <span
          className="text-[28px] font-bold tabular leading-none text-ink-900"
          style={{ letterSpacing: "-0.02em" }}
        >
          {formatMoney(calc.totalToArtist)}
        </span>
      </div>

      {recoupTotal > 0 && netAfterRecoups != null && (
        <div className="px-5 py-3 border-t border-amber-200/60 bg-amber-50/40 text-[12px]">
          <div className="flex justify-between gap-4 text-ink-700">
            <span>Less: agreed recoups (settlement record)</span>
            <span className="font-mono tabular shrink-0">
              ({formatMoney(recoupTotal)})
            </span>
          </div>
          <div className="flex justify-between gap-4 font-semibold text-ink-900 mt-2">
            <span>Net after recoups</span>
            <span className="font-mono tabular shrink-0">
              {formatMoney(netAfterRecoups)}
            </span>
          </div>
          <p className="text-[11px] text-ink-500 mt-2 leading-snug">
            Recoups are tracked separately in Greenroom. Disputed recoups are
            excluded until resolved.
          </p>
        </div>
      )}
    </div>
  );
}

function VsOptionCard({
  label,
  amount,
  selected,
  subtitle,
}: {
  label: string;
  amount: number;
  selected: boolean;
  subtitle?: string;
}) {
  return (
    <div
      className={`rounded-lg p-4 ring-2 ${
        selected
          ? "ring-brand-600 bg-brand-50"
          : "ring-ink-200/60 bg-canvas-soft opacity-80"
      }`}
    >
      <div className="text-[10px] uppercase tracking-wider font-semibold mb-1 text-ink-500">
        {label}
      </div>
      {subtitle && (
        <div className="text-[10px] mb-2 text-ink-400">{subtitle}</div>
      )}
      <div
        className={`text-[22px] font-mono tabular font-bold ${
          selected ? "text-brand-800" : "text-ink-600"
        }`}
      >
        {formatMoney(amount)}
      </div>
      {selected && (
        <div className="text-[10px] font-medium mt-2 text-brand-700">
          Greater — applies
        </div>
      )}
    </div>
  );
}

function LineRow({
  label,
  value,
  note,
  source,
  emphasis,
}: {
  label: string;
  value: number;
  note?: string;
  source?: string;
  emphasis?: boolean;
}) {
  const formatted =
    value < 0 ? `(${formatMoney(Math.abs(value))})` : formatMoney(value);

  return (
    <div className={`flex gap-4 py-3 ${emphasis ? "font-semibold" : ""}`}>
      <div className="flex-1 min-w-0">
        <div className="text-ink-700">{label}</div>
        {note && (
          <div className="text-[11px] mt-0.5 leading-snug text-ink-400">
            {note}
          </div>
        )}
      </div>
      {source && (
        <span className="self-start text-[9px] uppercase tracking-wider px-1 py-0.5 rounded bg-ink-100 text-ink-500">
          {SOURCE_LABEL[source] ?? source}
        </span>
      )}
      <div className="text-right shrink-0 text-ink-900">{formatted}</div>
    </div>
  );
}
