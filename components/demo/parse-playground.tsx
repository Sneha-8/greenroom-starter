"use client";

import { useState } from "react";
import { DealSheetWorkflow } from "@/components/deal/deal-sheet-workflow";
import { DEMO_SCENARIOS } from "@/lib/demoScenarios";
import type { Deal } from "@/db/schema";

/** Minimal deal stub — workflow loads real show data from API by showId. */
const STUB_DEAL: Deal = {
  id: "stub",
  showId: "stub",
  dealType: "vs",
  guaranteeAmount: null,
  percentage: null,
  percentageBasis: null,
  expenseCap: null,
  hospitalityCap: null,
  bonusesJson: null,
  dealNotesFreetext: null,
  createdAt: new Date(),
};

export function ParsePlayground() {
  const [activeId, setActiveId] = useState(DEMO_SCENARIOS[0].id);
  const scenario =
    DEMO_SCENARIOS.find((s) => s.id === activeId) ?? DEMO_SCENARIOS[0];

  if (!scenario.showId) {
    return (
      <div className="rounded-lg ring-1 ring-amber-200/80 bg-amber-50/40 p-6 text-[13px] text-amber-900">
        This scenario has no linked show — pick a scenario with box office data
        (e.g. Clean vs deal) to generate a downloadable line sheet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {DEMO_SCENARIOS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActiveId(s.id)}
            className={`text-[11px] px-2.5 py-1.5 rounded-md ring-1 ring-inset transition-colors ${
              activeId === s.id
                ? "bg-brand-700 text-white ring-brand-800"
                : "bg-white text-ink-600 ring-ink-200/80 hover:bg-ink-50"
            }`}
          >
            {s.title}
          </button>
        ))}
      </div>
      <p className="text-[12px] text-ink-500">
        Using show <span className="font-mono text-ink-700">{scenario.showId}</span>{" "}
        for live ticket + expense math.
      </p>
      <DealSheetWorkflow
        key={scenario.id}
        showId={scenario.showId}
        deal={{ ...STUB_DEAL, showId: scenario.showId }}
        initialText={scenario.prose}
        compact
      />
    </div>
  );
}
