import { notFound } from "next/navigation";
import { getShowById } from "@/lib/queries";
import { calculateSettlement } from "@/lib/dealMath";
import { verifyPreviewToken } from "@/lib/previewTokens";
import { SettlementLineSheet } from "@/components/settlement/settlement-line-sheet";
import { formatMoney, formatShowDateFull } from "@/lib/format";
import { Logomark } from "@/components/brand/logo";
import type { Recoup } from "@/db/schema";

function agreedRecoupTotal(recoups: Recoup[]): number {
  return recoups
    .filter((r) => r.status === "agreed")
    .reduce((s, r) => s + r.amount, 0);
}

export default async function SettlementPreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { id } = await params;
  const { token } = await searchParams;

  if (!token || verifyPreviewToken(token) !== id) {
    notFound();
  }

  const data = await getShowById(id);
  if (!data?.deal) notFound();

  const calc = calculateSettlement({
    deal: data.deal,
    ticketSales: data.ticketSales,
    expenses: data.expenses,
    venueCapacity: data.venue?.capacity ?? undefined,
  });

  if (!calc.supported) notFound();

  const recoupTotal = agreedRecoupTotal(data.recoups);

  return (
    <div className="min-h-screen bg-canvas px-6 py-10">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <Logomark size={32} />
          <div>
            <div className="eyebrow text-[10px] text-ink-500">
              Greenroom · read-only settlement preview
            </div>
            <h1 className="font-display text-[28px] font-medium text-ink-900 mt-1">
              {data.artist?.name}
            </h1>
            <div className="text-[13px] text-ink-500 mt-1">
              {formatShowDateFull(data.show.date)}
            </div>
          </div>
        </div>

        <div className="text-center mb-6 rounded-lg ring-1 ring-brand-200/50 bg-brand-50/30 py-5">
          <div className="eyebrow text-[10px] text-brand-800/80 mb-2">
            Total to artist
          </div>
          <div
            className="text-[48px] font-mono tabular font-bold text-ink-900 leading-none"
            style={{ letterSpacing: "-0.03em" }}
          >
            {formatMoney(calc.totalToArtist)}
          </div>
        </div>

        <SettlementLineSheet calc={calc} recoupTotal={recoupTotal} />

        <p className="text-[11px] text-ink-500 mt-8 leading-relaxed text-center max-w-md mx-auto">
          Every line is sourced to ticketing, entered expenses, or confirmed deal
          terms. This link was shared by the venue and expires in 7 days.
        </p>
      </div>
    </div>
  );
}
