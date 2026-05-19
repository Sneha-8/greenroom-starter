import { NextResponse } from "next/server";
import { parseDealFromText } from "@/lib/parseDeal";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { text?: string; showId?: string };
    const text = body.text?.trim();
    if (!text) {
      return NextResponse.json({ error: "text is required" }, { status: 400 });
    }

    const parsed = parseDealFromText(text);
    return NextResponse.json({
      showId: body.showId ?? null,
      parsed,
    });
  } catch {
    return NextResponse.json({ error: "Failed to parse deal text" }, { status: 500 });
  }
}
