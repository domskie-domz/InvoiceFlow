import { NextResponse } from "next/server";
export const notConfigured = (what: string, vars: string) =>
  NextResponse.json({ error: `${what} is not configured. Set ${vars} in .env.local (see README/.env.example). No fake success was recorded.` }, { status: 503 });
export function appUrl(req: Request) { return process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin; }
const hits = new Map<string, { n: number; t: number }>();
export function rateLimited(req: Request, limit = 30, windowMs = 60000) {
  const key = req.headers.get("x-forwarded-for") || "local"; const now = Date.now(); const h = hits.get(key);
  if (!h || now - h.t > windowMs) { hits.set(key, { n: 1, t: now }); return false; }
  h.n++; return h.n > limit;
}
export const tooMany = () => NextResponse.json({ error: "Too many requests. Try again shortly." }, { status: 429 });
