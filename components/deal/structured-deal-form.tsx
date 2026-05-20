"use client";

import type { ReactNode } from "react";
import type { StructuredDealTerms } from "@/lib/structuredDealTerms";
import { DEAL_TYPE_OPTIONS } from "@/lib/structuredDealTerms";
import type { ParsedDeal } from "@/lib/parseDeal";
import type { Confidence } from "@/lib/parseDeal";

const CONFIDENCE_STYLE: Record<Confidence, string> = {
  high: "bg-brand-50 text-brand-800 ring-brand-200/60",
  review: "bg-amber-50 text-amber-800 ring-amber-200/60",
  unclear: "bg-rose-50 text-rose-800 ring-rose-200/60",
};

const inputClass =
  "w-full rounded-md bg-white text-[13px] font-mono text-ink-900 px-2.5 py-1.5 ring-1 ring-ink-200/80 focus:outline-none focus:ring-2 focus:ring-brand-700/40";

type Props = {
  terms: StructuredDealTerms;
  onChange: (terms: StructuredDealTerms) => void;
  fieldSources?: ParsedDeal["fieldSources"];
  compact?: boolean;
};

export function StructuredDealForm({
  terms,
  onChange,
  fieldSources,
  compact = false,
}: Props) {
  const set = <K extends keyof StructuredDealTerms>(
    key: K,
    value: StructuredDealTerms[K],
  ) => onChange({ ...terms, [key]: value });

  const showPctFields =
    terms.dealType === "vs" ||
    terms.dealType === "percentage_of_net" ||
    terms.dealType === "percentage_of_gross";

  return (
    <div className={compact ? "space-y-2" : "grid grid-cols-1 sm:grid-cols-2 gap-3"}>
      <FieldWrap
        label="Deal type"
        sourceKey="dealType"
        fieldSources={fieldSources}
        className={compact ? "" : "sm:col-span-2"}
      >
        <select
          value={terms.dealType}
          onChange={(e) =>
            set("dealType", e.target.value as StructuredDealTerms["dealType"])
          }
          className={inputClass}
        >
          {DEAL_TYPE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </FieldWrap>

      {(terms.dealType === "vs" || terms.dealType === "flat") && (
        <FieldWrap
          label="Guarantee ($)"
          sourceKey="guaranteeAmount"
          fieldSources={fieldSources}
        >
          <input
            type="text"
            inputMode="decimal"
            className={inputClass}
            value={terms.guaranteeAmount ?? ""}
            onChange={(e) => {
              const v = e.target.value.replace(/[^0-9.]/g, "");
              set("guaranteeAmount", v === "" ? null : parseFloat(v) || null);
            }}
            placeholder="6583"
          />
        </FieldWrap>
      )}

      {showPctFields && (
        <>
          <FieldWrap
            label="Artist %"
            sourceKey="percentage"
            fieldSources={fieldSources}
          >
            <input
              type="text"
              inputMode="decimal"
              className={inputClass}
              value={
                terms.percentage != null
                  ? String(
                      terms.percentage <= 1
                        ? terms.percentage * 100
                        : terms.percentage,
                    )
                  : ""
              }
              onChange={(e) => {
                const raw = e.target.value.replace(/[^0-9.]/g, "");
                if (raw === "") {
                  set("percentage", null);
                  return;
                }
                const n = parseFloat(raw);
                set("percentage", Number.isFinite(n) ? n / 100 : null);
              }}
              placeholder="85"
            />
          </FieldWrap>

          <FieldWrap
            label="% basis"
            sourceKey="percentageBasis"
            fieldSources={fieldSources}
          >
            <select
              value={terms.percentageBasis ?? ""}
              onChange={(e) =>
                set(
                  "percentageBasis",
                  e.target.value === ""
                    ? null
                    : (e.target.value as "gross" | "net"),
                )
              }
              className={inputClass}
            >
              <option value="">—</option>
              <option value="gross">Gross</option>
              <option value="net">Net (after expenses)</option>
            </select>
          </FieldWrap>
        </>
      )}

      <FieldWrap
        label="Expense cap ($)"
        sourceKey="expenseCap"
        fieldSources={fieldSources}
      >
        <input
          type="text"
          inputMode="decimal"
          className={inputClass}
          value={terms.expenseCap ?? ""}
          onChange={(e) => {
            const v = e.target.value.replace(/[^0-9.]/g, "");
            set("expenseCap", v === "" ? null : parseFloat(v) || null);
          }}
          placeholder="3950"
        />
      </FieldWrap>

      <FieldWrap
        label="Hospitality cap ($)"
        sourceKey="hospitalityCap"
        fieldSources={fieldSources}
      >
        <input
          type="text"
          inputMode="decimal"
          className={inputClass}
          value={terms.hospitalityCap ?? ""}
          onChange={(e) => {
            const v = e.target.value.replace(/[^0-9.]/g, "");
            set("hospitalityCap", v === "" ? null : parseFloat(v) || null);
          }}
          placeholder="500"
        />
      </FieldWrap>
    </div>
  );
}

function FieldWrap({
  label,
  sourceKey,
  fieldSources,
  children,
  className = "",
}: {
  label: string;
  sourceKey: string;
  fieldSources?: ParsedDeal["fieldSources"];
  children: ReactNode;
  className?: string;
}) {
  const src = fieldSources?.[sourceKey];
  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-2 mb-1">
        <label className="text-[11px] font-medium text-ink-600 uppercase tracking-wide">
          {label}
        </label>
        {src && (
          <span
            className={`text-[9px] px-1 py-px rounded ring-1 ring-inset shrink-0 ${CONFIDENCE_STYLE[src.confidence]}`}
            title={src.sourceText}
          >
            {src.confidence}
          </span>
        )}
      </div>
      {children}
      {src?.sourceText && (
        <p className="text-[10px] text-ink-400 mt-1 truncate" title={src.sourceText}>
          From: “{src.sourceText.slice(0, 48)}
          {src.sourceText.length > 48 ? "…" : ""}”
        </p>
      )}
    </div>
  );
}
