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
  nightMode = false,
}: {
  calc: Extract<SettlementCalculation, { supported: true }>;
  nightMode?: boolean;
}) {
  return (
    <div
      className={
        nightMode
          ? "rounded-xl bg-ink-900 text-ink-50 ring-1 ring-ink-700/80 shadow-xl shadow-ink-900/20"
          : ""
      }
    >
      {calc.vsComparison && (
        <div
          className={`grid grid-cols-2 gap-3 mb-6 ${nightMode ? "px-6 pt-6" : ""}`}
        >
          <VsOptionCard
            label="Option A — Guarantee"
            amount={calc.vsComparison.optionA}
            selected={calc.vsComparison.winner === "guarantee"}
            nightMode={nightMode}
          />
          <VsOptionCard
            label="Option B — Percentage"
            amount={calc.vsComparison.optionB}
            selected={calc.vsComparison.winner === "percentage"}
            nightMode={nightMode}
            subtitle={`${calc.vsComparison.percentageBasis} basis`}
          />
        </div>
      )}

      <div
        className={`font-mono text-[13px] tabular divide-y ${
          nightMode ? "divide-ink-700/80 px-6 pb-6" : "divide-ink-100/80"
        }`}
      >
        {calc.steps.map((step, i) => (
          <LineRow
            key={i}
            label={step.label}
            value={step.value}
            note={step.note}
            source={step.source}
            nightMode={nightMode}
            emphasis={
              step.label.startsWith("Result:") || step.label.startsWith("Option")
            }
          />
        ))}
      </div>

      <div
        className={`flex items-baseline justify-between px-6 py-5 border-t ${
          nightMode
            ? "border-ink-700/80 bg-ink-800/50"
            : "border-ink-200/60 bg-brand-50/20"
        }`}
      >
        <span
          className={`text-[13px] font-semibold ${nightMode ? "text-ink-100" : "text-ink-900"}`}
        >
          Total to artist
        </span>
        <span
          className={`text-[28px] font-bold tabular leading-none ${
            nightMode ? "text-brand-300" : "text-ink-900"
          }`}
          style={{ letterSpacing: "-0.02em" }}
        >
          {formatMoney(calc.totalToArtist)}
        </span>
      </div>
    </div>
  );
}

function VsOptionCard({
  label,
  amount,
  selected,
  subtitle,
  nightMode,
}: {
  label: string;
  amount: number;
  selected: boolean;
  subtitle?: string;
  nightMode: boolean;
}) {
  return (
    <div
      className={`rounded-lg p-4 ring-2 ${
        selected
          ? nightMode
            ? "ring-brand-400 bg-brand-900/40"
            : "ring-brand-600 bg-brand-50"
          : nightMode
            ? "ring-ink-700 bg-ink-800/30 opacity-70"
            : "ring-ink-200/60 bg-white/60 opacity-80"
      }`}
    >
      <div
        className={`text-[10px] uppercase tracking-wider font-semibold mb-1 ${
          nightMode ? "text-ink-400" : "text-ink-500"
        }`}
      >
        {label}
      </div>
      {subtitle && (
        <div className={`text-[10px] mb-2 ${nightMode ? "text-ink-500" : "text-ink-400"}`}>
          {subtitle}
        </div>
      )}
      <div
        className={`text-[22px] font-mono tabular font-bold ${
          selected
            ? nightMode
              ? "text-brand-300"
              : "text-brand-800"
            : nightMode
              ? "text-ink-300"
              : "text-ink-600"
        }`}
      >
        {formatMoney(amount)}
      </div>
      {selected && (
        <div
          className={`text-[10px] font-medium mt-2 ${
            nightMode ? "text-brand-400" : "text-brand-700"
          }`}
        >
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
  nightMode,
  emphasis,
}: {
  label: string;
  value: number;
  note?: string;
  source?: string;
  nightMode: boolean;
  emphasis?: boolean;
}) {
  const formatted =
    value < 0 ? `(${formatMoney(Math.abs(value))})` : formatMoney(value);

  return (
    <div className={`flex gap-4 py-3 ${emphasis ? "font-semibold" : ""}`}>
      <div className="flex-1 min-w-0">
        <div className={nightMode ? "text-ink-200" : "text-ink-700"}>{label}</div>
        {note && (
          <div
            className={`text-[11px] mt-0.5 leading-snug ${
              nightMode ? "text-ink-500" : "text-ink-400"
            }`}
          >
            {note}
          </div>
        )}
      </div>
      {source && (
        <span
          className={`self-start text-[9px] uppercase tracking-wider px-1 py-0.5 rounded ${
            nightMode
              ? "bg-ink-800 text-ink-500"
              : "bg-ink-100 text-ink-500"
          }`}
        >
          {SOURCE_LABEL[source] ?? source}
        </span>
      )}
      <div
        className={`text-right shrink-0 ${
          nightMode ? "text-ink-50" : "text-ink-900"
        }`}
      >
        {formatted}
      </div>
    </div>
  );
}
