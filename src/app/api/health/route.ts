import { NextResponse } from "next/server";
export async function GET() {
  return NextResponse.json({ ok: true, mode: process.env.NEXT_PUBLIC_SUPABASE_URL ? "supabase" : "demo",
    integrations: { supabase: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
      stripe: Boolean(process.env.STRIPE_SECRET_KEY), resend: Boolean(process.env.RESEND_API_KEY) } });
}
