/**
 * Deal prose → structured fields.
 *
 * Prototype uses deterministic pattern matching so the demo works without an API key.
 * Production would swap the extractor for an LLM call with the same ParsedDeal schema.
 */

export type Confidence = "high" | "review" | "unclear";

export type ParsedDealType =
  | "flat"
  | "vs"
  | "percentage_of_gross"
  | "percentage_of_net"
  | "door"
  | "unknown";

export type FieldSource = {
  sourceText: string;
  confidence: Confidence;
};

export type ParsedDeal = {
  dealType: ParsedDealType;
  guaranteeAmount: number | null;
  percentage: number | null; // decimal 0–1
  percentageBasis: "gross" | "net" | null;
  expenseCap: number | null;
  hospitalityCap: number | null;
  /** When false, expenses are shown on the sheet but do not reduce the % option. */
  expensesDeductFromArtistShare: boolean;
  fieldSources: Record<string, FieldSource>;
  warnings: { field: string; message: string; severity: "info" | "warn" | "error" }[];
  unsupportedFeatures: string[];
};

function moneyFromText(text: string): number | null {
  const m = text.match(/\$?\s*([\d,]+(?:\.\d{2})?)\s*(?:k|K)?/);
  if (!m) return null;
  let n = parseFloat(m[1].replace(/,/g, ""));
  if (/k/i.test(m[0])) n *= 1000;
  return Number.isFinite(n) ? n : null;
}

function pctFromText(text: string): number | null {
  const m = text.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
  if (!m) return null;
  const p = parseFloat(m[1]);
  return p > 1 ? p / 100 : p;
}

function findSpan(text: string, needle: RegExp): string {
  const m = text.match(needle);
  return m?.[0]?.trim() ?? "";
}

export function parseDealFromText(raw: string): ParsedDeal {
  const text = raw.trim();
  const lower = text.toLowerCase();
  const warnings: ParsedDeal["warnings"] = [];
  const fieldSources: Record<string, FieldSource> = {};
  const unsupportedFeatures: string[] = [];

  if (/tier\s*ratchet|ratchet|walkout\s*pot|walk\s*out/i.test(text)) {
    unsupportedFeatures.push("tier_ratchet_or_walkout");
    warnings.push({
      field: "dealType",
      message:
        "This deal mentions tier ratchets or a walkout pot. We can estimate a standard vs deal but will flag the complex terms.",
      severity: "warn",
    });
  }

  if (/marketing\s+recoup|recoup/i.test(lower)) {
    warnings.push({
      field: "recoups",
      message:
        "Marketing recoup language detected — confirm whether recoup is inside or outside the expense cap before show night.",
      severity: "warn",
    });
  }

  const hasVs =
    /\bvs\.?\b|\bversus\b|\bv\.\s*/i.test(text) ||
    (lower.includes("guarantee") && lower.includes("%") && /whichever\s+greater/i.test(lower));

  const hasFlatOnly =
    !hasVs &&
    /flat\s+guarantee|guaranteed?\s+\$|guarantee\s+of\s+\$/i.test(text) &&
    !/%/.test(text);

  const pct = pctFromText(text);
  const guaranteeMatch =
    text.match(/\$\s*([\d,]+(?:\.\d{2})?)\s*(?:k|K)?\s*(?:guarantee|g'tee|gtree|guar)/i) ??
    text.match(/(?:guarantee|g'tee|gtree)\s*(?:of\s*)?\$?\s*([\d,]+(?:\.\d{2})?)/i) ??
    text.match(/\$\s*([\d,]+(?:\.\d{2})?)\s*(?:\s+vs\b)/i) ??
    text.match(/^([\d,]+)\s*(?:k|K)?\s+vs\b/im);

  let guaranteeAmount: number | null = null;
  if (guaranteeMatch) {
    guaranteeAmount = parseFloat(guaranteeMatch[1].replace(/,/g, ""));
    if (/k/i.test(guaranteeMatch[0])) guaranteeAmount *= 1000;
    fieldSources.guaranteeAmount = {
      sourceText: findSpan(text, /\$?[\d,]+(?:\.\d{2})?\s*(?:k|K)?[^.\n]{0,30}/i),
      confidence: "high",
    };
  } else {
    const firstMoney = moneyFromText(text);
    if (hasVs && firstMoney != null) {
      guaranteeAmount = firstMoney;
      fieldSources.guaranteeAmount = {
        sourceText: findSpan(text, /\$?[\d,]+/),
        confidence: "review",
      };
    }
  }

  if (pct != null) {
    fieldSources.percentage = {
      sourceText: findSpan(text, /\d{1,3}(?:\.\d+)?\s*%[^.\n]{0,40}/i),
      confidence: "high",
    };
  }

  let percentageBasis: "gross" | "net" | null = null;
  if (/\bof\s+gross\b|\bgross\b/i.test(lower) && !/\bof\s+net\b/i.test(lower)) {
    percentageBasis = "gross";
    fieldSources.percentageBasis = {
      sourceText: findSpan(text, /of\s+GROSS|of\s+gross|%\s+of\s+gross/i),
      confidence: "high",
    };
  } else if (/\bof\s+net\b|\bnet\s+after\s+expenses\b|\b%+\s+of\s+net\b/i.test(lower)) {
    percentageBasis = "net";
    fieldSources.percentageBasis = {
      sourceText: findSpan(text, /of\s+net|net\s+after/i),
      confidence: "high",
    };
  } else if (pct != null) {
    percentageBasis = "net";
    fieldSources.percentageBasis = {
      sourceText: "(inferred — no basis stated)",
      confidence: "unclear",
    };
    warnings.push({
      field: "percentageBasis",
      message: "Percentage basis not explicit — defaulting to net. Confirm with agent.",
      severity: "warn",
    });
  }

  const expensesDeductFromArtistShare = !/no\s+expense\s+deduction|expenses\s+do\s+not\s+reduce|without\s+expense\s+deduction/i.test(
    lower,
  );

  if (!expensesDeductFromArtistShare) {
    fieldSources.expensesDeductFromArtistShare = {
      sourceText: findSpan(text, /no\s+expense\s+deduction[^.\n]*/i),
      confidence: "high",
    };
  }

  let expenseCap: number | null = null;
  const capMatch =
    text.match(/expenses?\s+(?:capped?|cap|to)\s+\$?\s*([\d,]+)/i) ??
    text.match(/expenses?\s+to\s+([\d,]+)/i);
  if (capMatch) {
    expenseCap = parseFloat(capMatch[1].replace(/,/g, ""));
    fieldSources.expenseCap = { sourceText: capMatch[0], confidence: "high" };
  }

  let hospitalityCap: number | null = null;
  const hospMatch = text.match(/hospitality\s+(?:cap\s+)?\$?\s*([\d,]+)/i);
  if (hospMatch) {
    hospitalityCap = parseFloat(hospMatch[1].replace(/,/g, ""));
    fieldSources.hospitalityCap = { sourceText: hospMatch[0], confidence: "high" };
  }

  if (/\bgross\b/.test(lower) && /\bnet\b/.test(lower) && percentageBasis) {
    warnings.push({
      field: "percentageBasis",
      message: "Deal text mentions both gross and net — confirm which applies to the artist percentage.",
      severity: "error",
    });
  }

  let dealType: ParsedDealType = "unknown";
  if (hasVs) dealType = "vs";
  else if (hasFlatOnly) dealType = "flat";
  else if (pct != null && percentageBasis === "gross") dealType = "percentage_of_gross";
  else if (pct != null && percentageBasis === "net") dealType = "percentage_of_net";
  else if (/door\s+split|door\s+deal/i.test(lower)) dealType = "door";

  if (dealType === "unknown" && hasVs) dealType = "vs";
  if (dealType === "unknown" && guaranteeAmount != null && pct != null) dealType = "vs";

  if (dealType === "vs") {
    fieldSources.dealType = {
      sourceText: findSpan(text, /\bvs\.?\b|\bversus\b|whichever\s+greater/i),
      confidence: "high",
    };
  }

  if (dealType === "unknown") {
    warnings.push({
      field: "dealType",
      message: "Could not determine deal type — pick one manually before confirming.",
      severity: "error",
    });
  }

  return {
    dealType,
    guaranteeAmount,
    percentage: pct,
    percentageBasis,
    expenseCap,
    hospitalityCap,
    expensesDeductFromArtistShare,
    fieldSources,
    warnings,
    unsupportedFeatures,
  };
}
