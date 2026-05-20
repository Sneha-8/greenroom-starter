import { calculateSettlement } from "@/lib/dealMath";
import { formatLineSheetCsv, formatLineSheetText } from "@/lib/lineSheetExport";
import type { getShowById } from "@/lib/queries";

type ShowData = NonNullable<Awaited<ReturnType<typeof getShowById>>>;

export function buildShowSettlement(data: ShowData) {
  if (!data.deal) {
    return { calc: null, exports: null, meta: null };
  }

  const calc = calculateSettlement({
    deal: data.deal,
    ticketSales: data.ticketSales,
    expenses: data.expenses,
    venueCapacity: data.venue?.capacity ?? undefined,
  });

  const meta = {
    artistName: data.artist?.name ?? "Unknown artist",
    showDate: data.show.date,
    venueName: data.venue?.name,
    dealNotes: data.deal.dealNotesFreetext ?? undefined,
  };

  if (!calc.supported) {
    return { calc, exports: null, meta };
  }

  const slug = (data.artist?.name ?? "show")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return {
    calc,
    exports: {
      csv: formatLineSheetCsv(calc, meta),
      plainText: formatLineSheetText(calc, meta),
      filenameBase: `settlement-${slug}-${data.show.date}`,
    },
    meta,
  };
}
