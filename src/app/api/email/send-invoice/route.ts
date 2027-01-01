import { NextResponse } from "next/server"; import { Resend } from "resend";
import { notConfigured, rateLimited, tooMany } from "@/lib/server";
export async function POST(req: Request) {
  if (rateLimited(req, 20)) return tooMany();
  const key = process.env.RESEND_API_KEY, from = process.env.RESEND_FROM_EMAIL;
  if (!key || !from) return notConfigured("Email delivery (Resend)", "RESEND_API_KEY + RESEND_FROM_EMAIL (verified domain)");
  const b = await req.json().catch(() => ({}));
  if (!b.to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.to)) return NextResponse.json({ error: "Valid recipient email required." }, { status: 400 });
  const subject = b.reminder ? `Reminder: invoice ${b.invoiceNumber} — balance ${b.balance}` : `Invoice ${b.invoiceNumber} from ${b.businessName || "InvoiceFlow"}`;
  const html = `<p>Hello,</p><p>${b.reminder ? "A friendly reminder about" : "Please find details for"} invoice <strong>${b.invoiceNumber}</strong>.</p>
    <p>Total: ${b.total}<br/>Balance due: <strong>${b.balance}</strong><br/>Due date: ${b.dueDate}</p><p>Thank you.</p>`;
  const resend = new Resend(key);
  const { data, error } = await resend.emails.send({ from, to: b.to, subject, html });
  if (error) return NextResponse.json({ error: `Resend reported failure: ${error.message}` }, { status: 502 });
  return NextResponse.json({ id: data?.id, delivered: "accepted-by-provider" });
}
