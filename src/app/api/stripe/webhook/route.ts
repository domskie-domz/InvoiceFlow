import { NextResponse } from "next/server"; import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
export const runtime = "nodejs";
/** Verified Stripe events only. Updates subscriptions table when Supabase service role is configured. */
export async function POST(req: Request) {
  const key = process.env.STRIPE_SECRET_KEY, secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!key || !secret) return NextResponse.json({ error: "Stripe webhook not configured (STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET)." }, { status: 503 });
  const stripe = new Stripe(key); const body = await req.text(); const sig = req.headers.get("stripe-signature") || "";
  let event: Stripe.Event;
  try { event = stripe.webhooks.constructEvent(body, sig, secret); }
  catch { return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 }); }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && service) {
    const sb = createClient(url, service);
    const sub = event.data.object as Stripe.Subscription;
    if (event.type.startsWith("customer.subscription.") || event.type === "invoice.payment_failed") {
      const plan = (sub.metadata?.plan as string) || "starter";
      await sb.from("subscriptions").upsert({ stripe_customer_id: String(sub.customer), stripe_subscription_id: sub.id,
        plan, status: event.type === "invoice.payment_failed" ? "past_due" : sub.status,
        current_period_end: sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null, updated_at: new Date().toISOString() },
        { onConflict: "stripe_subscription_id" });
    }
    await sb.from("audit_logs").insert({ action: `stripe.${event.type}`, detail: event.id });
  }
  return NextResponse.json({ received: true, type: event.type, persisted: Boolean(url && service) });
}
