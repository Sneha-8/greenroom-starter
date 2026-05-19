import { notFound } from "next/navigation";
import { getShowById } from "@/lib/queries";
import { calculateSettlement } from "@/lib/dealMath";
import { verifyPreviewToken } from "@/lib/previewTokens";
import { SettlementLineSheet } from "@/components/settlement/settlement-line-sheet";
import { formatMoney, formatShowDateFull } from "@/lib/format";
import { Logomark } from "@/components/brand/logo";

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

  return (
    <div className="min-h-screen bg-ink-900 text-ink-50 px-6 py-10">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <Logomark size={32} className="opacity-90" />
          <div>
            <div className="text-[11px] uppercase tracking-wider text-ink-500">
              Greenroom · read-only settlement preview
            </div>
            <h1 className="font-display text-[28px] font-medium text-ink-50 mt-1">
              {data.artist?.name}
            </h1>
            <div className="text-[13px] text-ink-400 mt-1">
              {formatShowDateFull(data.show.date)}
            </div>
          </div>
        </div>

        <div className="text-center mb-6">
          <div className="text-[10px] uppercase tracking-wider text-ink-500 mb-2">
            Total to artist
          </div>
          <div
            className="text-[48px] font-mono tabular font-bold text-brand-300 leading-none"
            style={{ letterSpacing: "-0.03em" }}
          >
            {formatMoney(calc.totalToArtist)}
          </div>
        </div>

        <SettlementLineSheet calc={calc} nightMode />

        <p className="text-[11px] text-ink-500 mt-8 leading-relaxed text-center max-w-md mx-auto">
          Every line is sourced to ticketing, entered expenses, or confirmed deal
          terms. This link was shared by the venue and expires in 7 days.
        </p>
      </div>
    </div>
  );
}
