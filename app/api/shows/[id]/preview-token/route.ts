import { NextResponse } from "next/server";
import { createPreviewToken } from "@/lib/previewTokens";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: showId } = await params;
  const token = createPreviewToken(showId);
  return NextResponse.json({
    token,
    path: `/settle/${showId}/preview?token=${encodeURIComponent(token)}`,
  });
}
