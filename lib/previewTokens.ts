import { createHmac, randomBytes } from "crypto";

const SECRET =
  process.env.SETTLEMENT_PREVIEW_SECRET ?? "greenroom-case-study-preview";

type PreviewPayload = {
  showId: string;
  createdAt: number;
};

const cache = new Map<string, PreviewPayload>();

export function createPreviewToken(showId: string): string {
  const nonce = randomBytes(8).toString("hex");
  const createdAt = Date.now();
  const payload = `${showId}.${createdAt}.${nonce}`;
  const sig = createHmac("sha256", SECRET).update(payload).digest("hex").slice(0, 16);
  const token = `${payload}.${sig}`;
  cache.set(token, { showId, createdAt });
  return token;
}

export function verifyPreviewToken(token: string): string | null {
  const parts = token.split(".");
  if (parts.length < 4) return null;
  const sig = parts.pop()!;
  const payload = parts.join(".");
  const expected = createHmac("sha256", SECRET).update(payload).digest("hex").slice(0, 16);
  if (sig !== expected) return null;

  const cached = cache.get(token);
  if (cached) return cached.showId;

  const [showId, createdAtStr] = payload.split(".");
  const createdAt = Number(createdAtStr);
  if (!showId || !Number.isFinite(createdAt)) return null;
  // 7-day expiry
  if (Date.now() - createdAt > 7 * 24 * 60 * 60 * 1000) return null;
  return showId;
}
