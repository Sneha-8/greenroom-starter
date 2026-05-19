import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { deals } from "@/db/schema";
import type { Deal } from "@/db/schema";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: showId } = await params;
  const body = (await request.json()) as {
    dealType?: Deal["dealType"];
    guaranteeAmount?: number | null;
    percentage?: number | null;
    percentageBasis?: "gross" | "net" | null;
    expenseCap?: number | null;
    hospitalityCap?: number | null;
    dealNotesFreetext?: string;
  };

  const existing = await db
    .select()
    .from(deals)
    .where(eq(deals.showId, showId))
    .limit(1);

  if (existing.length === 0) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }

  const row = existing[0];
  await db
    .update(deals)
    .set({
      dealType: body.dealType ?? row.dealType,
      guaranteeAmount:
        body.guaranteeAmount !== undefined
          ? body.guaranteeAmount
          : row.guaranteeAmount,
      percentage:
        body.percentage !== undefined ? body.percentage : row.percentage,
      percentageBasis:
        body.percentageBasis !== undefined
          ? body.percentageBasis
          : row.percentageBasis,
      expenseCap:
        body.expenseCap !== undefined ? body.expenseCap : row.expenseCap,
      hospitalityCap:
        body.hospitalityCap !== undefined
          ? body.hospitalityCap
          : row.hospitalityCap,
      dealNotesFreetext:
        body.dealNotesFreetext !== undefined
          ? body.dealNotesFreetext
          : row.dealNotesFreetext,
    })
    .where(eq(deals.showId, showId));

  const updated = await db
    .select()
    .from(deals)
    .where(eq(deals.showId, showId))
    .limit(1);

  return NextResponse.json({ deal: updated[0] });
}
