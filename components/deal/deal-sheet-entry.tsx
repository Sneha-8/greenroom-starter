"use client";

import { DealTermsHub } from "@/components/deal/deal-terms-hub";
import type { Deal } from "@/db/schema";

type Props = {
  showId: string;
  deal: Deal;
  agentName?: string | null;
  worksheetReady: boolean;
};

export function DealSheetEntry({
  showId,
  deal,
  agentName,
  worksheetReady,
}: Props) {
  return (
    <DealTermsHub
      showId={showId}
      deal={deal}
      agentName={agentName}
      worksheetReady={worksheetReady}
    />
  );
}
