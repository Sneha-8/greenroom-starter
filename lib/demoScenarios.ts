import type { ParsedDeal } from "@/lib/parseDeal";

export type DemoScenario = {
  id: string;
  title: string;
  subtitle: string;
  prose: string;
  showId?: string;
  settleHref?: string;
  /** What the starter product did */
  before: string;
  /** What Deal Sheet does */
  after: string;
  expectedOutcome: "full" | "review" | "blocked";
  fieldStrategy: string;
};

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: "clean_vs",
    title: "Clean vs deal",
    subtitle: "The Quiet Houses — canonical case",
    prose:
      "$6,583 vs 85% of GROSS (no expense deductions), whichever greater. Hospitality cap $500.",
    showId: "show_0368",
    settleHref: "/shows/show_0368/settle",
    before: "Empty state: “can't settle a vs deal yet.” Mariana uses Google Sheet.",
    after: "Extract → confirm → Option A/B line sheet → share link for Diego.",
    expectedOutcome: "full",
    fieldStrategy:
      "Maps to existing fields: deal_type, guarantee_amount, percentage, percentage_basis, hospitality_cap. No new columns.",
  },
  {
    id: "net_vs",
    title: "Vs % of net (standard)",
    subtitle: "Typical Crescent deal",
    prose:
      "$5,000 guarantee vs 80% of net after expenses, whichever greater. Expenses capped at $3,950. Hospitality $400.",
    showId: "show_0023",
    settleHref: "/shows/show_0023/settle",
    before: "Inputs visible; math does not run in-app.",
    after: "Parser fills net basis; expenses deducted before %; caps checked on deal health.",
    expectedOutcome: "full",
    fieldStrategy: "percentage_basis = net; expense_cap from prose. Still no new fields.",
  },
  {
    id: "ambiguous_basis",
    title: "Ambiguous gross vs net",
    subtitle: "Stress test — conflicting language",
    prose:
      "Artist receives 85% of gross or net after expenses, whichever calculation is greater per standard practice. Marketing recoup applies.",
    before: "Ambiguity surfaces at 2am with tour manager on hospitality line.",
    after: "Error-level warning on percentage_basis + recoup; Mariana must confirm before calculate.",
    expectedOutcome: "review",
    fieldStrategy:
      "Do NOT guess. Flag fields as review/unclear. Optional note in deal_notes_freetext after confirm.",
  },
  {
    id: "tier_ratchet",
    title: "Tier ratchet / escalator",
    subtitle: "Complex vs — estimate only",
    prose:
      "7,138 g'tee with escalator: 70% net at base, ratchets to 80% over 80% capacity. Expenses to cap.",
    showId: "show_0014",
    before: "Spreadsheet or mental math for tier breakpoints.",
    after: "Standard vs estimate + “complex terms flagged” badge. Sheet shows disclaimer on ratchet.",
    expectedOutcome: "review",
    fieldStrategy:
      "Use bonuses_json tier_ratchet in v1.5 — not a new deal column. v1: warn + manual override.",
  },
  {
    id: "coastal_recoup",
    title: "Coastal Spell recoup",
    subtitle: "Dispute class — marketing recoup",
    prose:
      "Guarantee $4,200 vs 75% of net. Marketing spend recouped against gross per agent email. Expense cap $4,800.",
    showId: "show_coastal_spell_dispute",
    before: "$720 concession; ambiguous whether recoup inside expense cap.",
    after: "Wednesday warning: recoup inside/outside cap — email agent before show night.",
    expectedOutcome: "review",
    fieldStrategy:
      "Recoups stay in settlement recoups_json at settle time — not invented deal fields. Parser flags prose only.",
  },
  {
    id: "sparse_prose",
    title: "Sparse / unstructured notes",
    subtitle: "No guarantee, no % in text",
    prose: "Back-end deal. Talk to agent. Standard room deal.",
    before: "Structured fields empty; freetext useless to engine.",
    after: "deal_type unknown + error warnings; Mariana picks type manually or pastes fuller email.",
    expectedOutcome: "blocked",
    fieldStrategy:
      "Never auto-create fields from nothing. Force structured path or better source document.",
  },
];

export function outcomeLabel(
  outcome: DemoScenario["expectedOutcome"],
): { label: string; className: string } {
  switch (outcome) {
    case "full":
      return { label: "Full calculate", className: "bg-brand-50 text-brand-800 ring-brand-200/60" };
    case "review":
      return { label: "Review required", className: "bg-amber-50 text-amber-800 ring-amber-200/60" };
    case "blocked":
      return { label: "Cannot auto-fill", className: "bg-rose-50 text-rose-800 ring-rose-200/60" };
  }
}

export function summarizeParse(parsed: ParsedDeal): string[] {
  const lines: string[] = [];
  lines.push(`Deal type: ${parsed.dealType}`);
  if (parsed.guaranteeAmount != null) {
    lines.push(`Guarantee: $${parsed.guaranteeAmount.toLocaleString()}`);
  }
  if (parsed.percentage != null) {
    lines.push(
      `Percentage: ${(parsed.percentage * 100).toFixed(0)}% of ${parsed.percentageBasis ?? "?"}`,
    );
  }
  if (parsed.warnings.length > 0) {
    lines.push(`${parsed.warnings.length} warning(s)`);
  }
  if (parsed.unsupportedFeatures.length > 0) {
    lines.push("Complex structure flagged");
  }
  return lines;
}
