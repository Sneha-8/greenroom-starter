import { NextResponse } from "next/server";
import { getShowById } from "@/lib/queries";
import { parseDealFromText } from "@/lib/parseDeal";
import { mergeParsedDeal } from "@/lib/mergeParsedDeal";
import { calculateSettlement } from "@/lib/dealMath";
import { formatLineSheetCsv, formatLineSheetText } from "@/lib/lineSheetExport";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id: showId } = await params;
    const body = (await request.json()) as { text?: string };

    const text = body.text?.trim();
    if (!text) {
      return NextResponse.json({ error: "text is required" }, { status: 400 });
    }

    const data = await getShowById(showId);
    if (!data?.deal) {
      return NextResponse.json({ error: "Show or deal not found" }, { status: 404 });
    }

    const parsed = parseDealFromText(text);
    const mergedDeal = mergeParsedDeal(data.deal, parsed, text);

    const calc = calculateSettlement({
      deal: mergedDeal,
      ticketSales: data.ticketSales,
      expenses: data.expenses,
      venueCapacity: data.venue?.capacity ?? undefined,
    });

    const meta = {
      artistName: data.artist?.name ?? "Unknown artist",
      showDate: data.show.date,
      venueName: data.venue?.name,
      dealNotes: text,
    };

    if (!calc.supported) {
      return NextResponse.json({
        parsed,
        calculation: calc,
        exports: null,
        meta,
      });
    }

    const csv = formatLineSheetCsv(calc, meta);
    const plainText = formatLineSheetText(calc, meta);
    const slug = (data.artist?.name ?? "show")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    return NextResponse.json({
      parsed,
      calculation: calc,
      exports: {
        csv,
        plainText,
        filenameBase: `deal-sheet-${slug}-${data.show.date}`,
      },
      meta,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to build line sheet" },
      { status: 500 },
    );
  }
}
