import type { Deal } from "@/db/schema";
import type { ParsedDeal, ParsedDealType } from "@/lib/parseDeal";

const DEAL_TYPES: Deal["dealType"][] = [
  "flat",
  "vs",
  "percentage_of_gross",
  "percentage_of_net",
  "door",
];

function toDealType(parsed: ParsedDealType): Deal["dealType"] | null {
  if (parsed === "unknown") return null;
  return DEAL_TYPES.includes(parsed as Deal["dealType"])
    ? (parsed as Deal["dealType"])
    : null;
}

/** Apply parsed extraction onto an existing deal row for calculation (no DB write). */
export function mergeParsedDeal(
  existing: Deal,
  parsed: ParsedDeal,
  dealNotesFreetext: string,
): Deal {
  const dealType = toDealType(parsed.dealType) ?? existing.dealType;

  return {
    ...existing,
    dealType,
    guaranteeAmount:
      parsed.guaranteeAmount ?? existing.guaranteeAmount,
    percentage: parsed.percentage ?? existing.percentage,
    percentageBasis: parsed.percentageBasis ?? existing.percentageBasis,
    expenseCap: parsed.expenseCap ?? existing.expenseCap,
    hospitalityCap: parsed.hospitalityCap ?? existing.hospitalityCap,
    dealNotesFreetext,
  };
}
