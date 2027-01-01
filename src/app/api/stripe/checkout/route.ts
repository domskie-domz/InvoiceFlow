import { NextResponse } from "next/server"; import Stripe from "stripe";
import { appUrl, notConfigured, rateLimited, tooMany } from "@/lib/server";
export async function POST(req: Request) {
  if (rateLimited(req)) return tooMany();
  const key = process.env.STRIPE_SECRET_KEY;
  const prices: Record<string, string | undefined> = { starter: process.env.STRIPE_PRICE_STARTER, pro: process.env.STRIPE_PRICE_PRO };
  if (!key) return notConfigured("Stripe Checkout", "STRIPE_SECRET_KEY + STRIPE_PRICE_STARTER/STRIPE_PRICE_PRO");
  const { plan, email } = await req.json().catch(() => ({}));
  if (!prices[plan]) return NextResponse.json({ error: `No Stripe price configured for plan "${plan}". Set STRIPE_PRICE_${String(plan).toUpperCase()}.` }, { status: 400 });
  const stripe = new Stripe(key);
  const session = await stripe.checkout.sessions.create({ mode: "subscription", customer_email: email || undefined,
    line_items: [{ price: prices[plan]!, quantity: 1 }], metadata: { plan },
    success_url: `${appUrl(req)}/subscription?checkout=success`, cancel_url: `${appUrl(req)}/subscription?checkout=cancelled` });
  return NextResponse.json({ url: session.url });
}
