import { NextResponse } from "next/server"; import { createClient } from "@supabase/supabase-js"; import { Resend } from "resend";
export const runtime = "nodejs";
/**
 * Scheduled reminder sender. Call from Vercel Cron / external scheduler with
 * Authorization: Bearer $CRON_SECRET. Requires Supabase service role + Resend.
 * Duplicate prevention: unique (invoice_id, rule_id) in reminder_logs.
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`)
    return NextResponse.json({ error: "Unauthorized: set CRON_SECRET and send it as a Bearer token." }, { status: 401 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const rkey = process.env.RESEND_API_KEY, from = process.env.RESEND_FROM_EMAIL;
  if (!url || !service || !rkey || !from)
    return NextResponse.json({ error: "Reminders cron not configured: needs Supabase service role + Resend keys (see README)." }, { status: 503 });
  const sb = createClient(url, service); const resend = new Resend(rkey);
  const today = new Date().toISOString().slice(0, 10);
  const { data: invoices, error } = await sb.from("invoices")
    .select("id, owner_id, number, due_date, currency, status, clients(name,email), payments(amount), invoice_items(quantity,unit_price,discount,tax_rate)")
    .in("status", ["sent", "unpaid", "partially_paid", "overdue"]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const { data: rules } = await sb.from("reminders").select("*").eq("enabled", true);
  let sent = 0, skipped = 0, failed = 0;
  for (const inv of invoices || []) {
    const items = (inv.invoice_items || []) as { quantity: number; unit_price: number; discount: number; tax_rate: number }[];
    const total = items.reduce((s, i) => s + i.quantity * i.unit_price * (1 - i.discount / 100) * (1 + i.tax_rate / 100), 0);
    const paid = ((inv.payments || []) as { amount: number }[]).reduce((s, p) => s + Number(p.amount), 0);
    const balance = total - paid; if (balance <= 0) { skipped++; continue; }
    const client = Array.isArray(inv.clients) ? inv.clients[0] : inv.clients;
    for (const rule of (rules || []).filter(r => r.owner_id === inv.owner_id)) {
      const fire = new Date(inv.due_date); fire.setDate(fire.getDate() + rule.offset_days);
      if (fire.toISOString().slice(0, 10) !== today) continue;
      const { data: existing } = await sb.from("reminder_logs").select("id").eq("invoice_id", inv.id).eq("rule_id", rule.id).maybeSingle();
      if (existing) { skipped++; continue; }
      const message = String(rule.message).replaceAll("{number}", inv.number)
        .replaceAll("{balance}", `${inv.currency} ${balance.toFixed(2)}`).replaceAll("{dueDate}", inv.due_date).replaceAll("{client}", client?.name || "");
      const { error: sendErr } = client?.email
        ? await resend.emails.send({ from, to: client.email, subject: `Invoice ${inv.number} reminder`, text: message })
        : { error: { message: "No client email" } };
      await sb.from("reminder_logs").insert({ owner_id: inv.owner_id, invoice_id: inv.id, rule_id: rule.id, scheduled_for: today,
        sent_at: sendErr ? null : new Date().toISOString(), status: sendErr ? "failed" : "sent", detail: sendErr ? sendErr.message : message });
      if (sendErr) failed++; else sent++;
    }
  }
  return NextResponse.json({ date: today, sent, skipped, failed });
}
