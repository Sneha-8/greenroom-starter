"use client";

import { DealSheetWorkflow } from "@/components/deal/deal-sheet-workflow";
import type { Deal } from "@/db/schema";

type Props = {
  showId: string;
  deal: Deal;
  agentName?: string | null;
};

export function DealSheetEntry({ showId, deal, agentName }: Props) {
  return (
    <DealSheetWorkflow showId={showId} deal={deal} agentName={agentName} />
  );
}
