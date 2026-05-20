import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settlements } from "@/db/schema";
import type { SettlementCalculation } from "@/lib/dealMath";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: showId } = await params;
  const body = (await request.json()) as {
    totalToArtist: number;
    calculation: SettlementCalculation;
    grossBoxOffice?: number;
    netBoxOffice?: number;
    totalExpenses?: number;
  };

  const existing = await db
    .select()
    .from(settlements)
    .where(eq(settlements.showId, showId))
    .limit(1);

  if (existing.length === 0) {
    return NextResponse.json({ error: "Settlement not found" }, { status: 404 });
  }

  const row = existing[0];
  const now = new Date();

  await db
    .update(settlements)
    .set({
      status: row.status === "voided" ? row.status : "draft",
      totalToArtist: body.totalToArtist,
      calculationJson: JSON.stringify(body.calculation),
      grossBoxOffice: body.grossBoxOffice ?? row.grossBoxOffice,
      netBoxOffice: body.netBoxOffice ?? row.netBoxOffice,
      totalExpenses: body.totalExpenses ?? row.totalExpenses,
      draftedAt: row.draftedAt ?? now,
    })
    .where(eq(settlements.showId, showId));

  const updated = await db
    .select()
    .from(settlements)
    .where(eq(settlements.showId, showId))
    .limit(1);

  return NextResponse.json({ settlement: updated[0] });
}
