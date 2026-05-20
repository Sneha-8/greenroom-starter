import type { Deal } from "@/db/schema";
import type { ParsedDeal, ParsedDealType } from "@/lib/parseDeal";

export type DealTypeValue = Deal["dealType"];

export type StructuredDealTerms = {
  dealType: DealTypeValue;
  guaranteeAmount: number | null;
  percentage: number | null; // decimal 0–1
  percentageBasis: "gross" | "net" | null;
  expenseCap: number | null;
  hospitalityCap: number | null;
};

export const DEAL_TYPE_OPTIONS: { value: DealTypeValue; label: string }[] = [
  { value: "vs", label: "Vs (guarantee or %)" },
  { value: "flat", label: "Flat guarantee" },
  { value: "percentage_of_gross", label: "% of gross" },
  { value: "percentage_of_net", label: "% of net" },
  { value: "door", label: "Door" },
];

export function structuredTermsFromDeal(deal: Deal): StructuredDealTerms {
  return {
    dealType: deal.dealType,
    guaranteeAmount: deal.guaranteeAmount,
    percentage: deal.percentage,
    percentageBasis: deal.percentageBasis ?? null,
    expenseCap: deal.expenseCap,
    hospitalityCap: deal.hospitalityCap,
  };
}

export function structuredTermsFromParsed(parsed: ParsedDeal): StructuredDealTerms {
  const dealType =
    parsed.dealType === "unknown" ? "vs" : (parsed.dealType as DealTypeValue);
  return {
    dealType,
    guaranteeAmount: parsed.guaranteeAmount,
    percentage: parsed.percentage,
    percentageBasis: parsed.percentageBasis,
    expenseCap: parsed.expenseCap,
    hospitalityCap: parsed.hospitalityCap,
  };
}

export function applyStructuredTerms(deal: Deal, terms: StructuredDealTerms): Deal {
  return {
    ...deal,
    dealType: terms.dealType,
    guaranteeAmount: terms.guaranteeAmount,
    percentage: terms.percentage,
    percentageBasis: terms.percentageBasis,
    expenseCap: terms.expenseCap,
    hospitalityCap: terms.hospitalityCap,
  };
}

export function termsToPatchBody(
  terms: StructuredDealTerms,
  dealNotesFreetext?: string,
): {
  dealType: DealTypeValue;
  guaranteeAmount: number | null;
  percentage: number | null;
  percentageBasis: "gross" | "net" | null;
  expenseCap: number | null;
  hospitalityCap: number | null;
  dealNotesFreetext?: string;
} {
  return {
    dealType: terms.dealType,
    guaranteeAmount: terms.guaranteeAmount,
    percentage: terms.percentage,
    percentageBasis: terms.percentageBasis,
    expenseCap: terms.expenseCap,
    hospitalityCap: terms.hospitalityCap,
    ...(dealNotesFreetext !== undefined ? { dealNotesFreetext } : {}),
  };
}

export function parseMoneyInput(raw: string): number | null {
  const cleaned = raw.replace(/[$,\s]/g, "");
  if (!cleaned) return null;
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function parsePercentInput(raw: string): number | null {
  const cleaned = raw.replace(/%/g, "").trim();
  if (!cleaned) return null;
  const n = parseFloat(cleaned);
  if (!Number.isFinite(n)) return null;
  return n > 1 ? n / 100 : n;
}
