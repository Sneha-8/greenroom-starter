import type { Deal, Expense } from "@/db/schema";
import type { ParsedDeal } from "@/lib/parseDeal";

export type DealHealthWarning = {
  id: string;
  severity: "info" | "warn" | "error";
  title: string;
  detail: string;
  action?: "email_agent" | "review_expenses";
};

export function getDealHealthWarnings(input: {
  deal: Deal;
  expenses: Expense[];
  parsed?: ParsedDeal | null;
}): DealHealthWarning[] {
  const { deal, expenses, parsed } = input;
  const warnings: DealHealthWarning[] = [];

  const hospSpend = expenses
    .filter((e) => e.category === "hospitality" && !e.absorbedByVenue)
    .reduce((s, e) => s + e.amount, 0);
  const hospCap = deal.hospitalityCap ?? parsed?.hospitalityCap ?? null;

  if (hospCap != null && hospSpend > hospCap * 0.85) {
    warnings.push({
      id: "hosp_cap_tight",
      severity: hospSpend > hospCap ? "error" : "warn",
      title:
        hospSpend > hospCap
          ? "Hospitality over cap"
          : "Hospitality approaching cap",
      detail: `${hospSpend.toLocaleString("en-US", { style: "currency", currency: "USD" })} spent vs ${hospCap.toLocaleString("en-US", { style: "currency", currency: "USD" })} cap.`,
      action: "review_expenses",
    });
  }

  const expenseTotal = expenses
    .filter((e) => !e.absorbedByVenue)
    .reduce((s, e) => s + e.amount, 0);
  const expenseCap = deal.expenseCap ?? parsed?.expenseCap ?? null;
  if (expenseCap != null && expenseTotal > expenseCap * 0.9) {
    warnings.push({
      id: "expense_cap",
      severity: expenseTotal > expenseCap ? "error" : "warn",
      title: "Expense cap watch",
      detail: `Passed-through expenses are ${expenseTotal.toLocaleString("en-US", { style: "currency", currency: "USD" })} against a ${expenseCap.toLocaleString("en-US", { style: "currency", currency: "USD" })} cap.`,
      action: "review_expenses",
    });
  }

  if (deal.dealType === "vs" && !deal.guaranteeAmount) {
    warnings.push({
      id: "vs_missing_guarantee",
      severity: "error",
      title: "Vs deal missing guarantee",
      detail: "Confirm the guarantee amount before settlement night.",
    });
  }

  if (deal.dealType === "vs" && deal.percentage == null) {
    warnings.push({
      id: "vs_missing_pct",
      severity: "error",
      title: "Vs deal missing percentage",
      detail: "Confirm the percentage side of the vs before settlement night.",
    });
  }

  if (parsed?.unsupportedFeatures.includes("tier_ratchet_or_walkout")) {
    warnings.push({
      id: "complex_vs",
      severity: "warn",
      title: "Complex vs structure",
      detail:
        "Tier ratchet or walkout language detected. Calculator will use standard vs math and flag uncertainty.",
    });
  }

  for (const w of parsed?.warnings ?? []) {
    if (w.severity === "error" || w.severity === "warn") {
      warnings.push({
        id: `parsed_${w.field}`,
        severity: w.severity,
        title: w.field.replace(/_/g, " "),
        detail: w.message,
        action: w.field.includes("recoup") ? "email_agent" : undefined,
      });
    }
  }

  const notes = deal.dealNotesFreetext?.toLowerCase() ?? "";
  if (
    notes.includes("recoup") &&
    !notes.includes("outside") &&
    !notes.includes("inside")
  ) {
    warnings.push({
      id: "recoup_ambiguous",
      severity: "warn",
      title: "Recoup language unclear",
      detail:
        "Deal notes mention a recoup without stating inside/outside the expense cap. Clarify with the agent on Wednesday, not at 2am.",
      action: "email_agent",
    });
  }

  return warnings;
}
