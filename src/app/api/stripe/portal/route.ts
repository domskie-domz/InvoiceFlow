import { NextResponse } from "next/server"; import Stripe from "stripe";
import { appUrl, notConfigured, rateLimited, tooMany } from "@/lib/server";
export async function POST(req: Request) {
  if (rateLimited(req)) return tooMany();
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return notConfigured("Stripe Customer Portal", "STRIPE_SECRET_KEY (and a real Stripe customer from Checkout)");
  const { email, customerId } = await req.json().catch(() => ({}));
  const stripe = new Stripe(key);
  let customer = customerId as string | undefined;
  if (!customer && email) { const found = await stripe.customers.list({ email, limit: 1 }); customer = found.data[0]?.id; }
  if (!customer) return NextResponse.json({ error: "No Stripe customer found for this account yet. Subscribe via Checkout first." }, { status: 404 });
  const session = await stripe.billingPortal.sessions.create({ customer, return_url: `${appUrl(req)}/subscription` });
  return NextResponse.json({ url: session.url });
}
