import { NextResponse } from "next/server";
import { getShowById } from "@/lib/queries";
import { parseDealFromText } from "@/lib/parseDeal";
import { mergeParsedDeal } from "@/lib/mergeParsedDeal";
import { calculateSettlement } from "@/lib/dealMath";
import { formatLineSheetCsv, formatLineSheetText } from "@/lib/lineSheetExport";
import {
  applyStructuredTerms,
  type StructuredDealTerms,
} from "@/lib/structuredDealTerms";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id: showId } = await params;
    const body = (await request.json()) as {
      text?: string;
      terms?: StructuredDealTerms;
    };

    const data = await getShowById(showId);
    if (!data?.deal) {
      return NextResponse.json({ error: "Show or deal not found" }, { status: 404 });
    }

    const text =
      body.text?.trim() ?? data.deal.dealNotesFreetext?.trim() ?? "";

    if (!text && !body.terms) {
      return NextResponse.json(
        { error: "text or terms is required" },
        { status: 400 },
      );
    }

    const parsed = text ? parseDealFromText(text) : null;
    let mergedDeal = data.deal;

    if (parsed && text) {
      mergedDeal = mergeParsedDeal(data.deal, parsed, text);
    }
    if (body.terms) {
      mergedDeal = applyStructuredTerms(mergedDeal, body.terms);
    }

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
      dealNotes: text || data.deal.dealNotesFreetext || undefined,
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
