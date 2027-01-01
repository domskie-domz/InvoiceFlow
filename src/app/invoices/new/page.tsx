"use client";
import { useRouter } from "next/navigation"; import Shell from "@/components/shell"; import InvoiceForm, { blankInvoice } from "@/components/invoice-form"; import { useOwned } from "@/lib/store"; import { Notice } from "@/components/ui"; import Link from "next/link";
export default function NewInvoice() { const s = useOwned(); const router = useRouter(); const lim = s.checkLimit("invoice");
  if (!s.user || !s.business) return <Shell title="Create Invoice"><p>Loading…</p></Shell>;
  if (lim) return <Shell title="Create Invoice"><Notice>{lim}</Notice><Link href="/subscription" className="btn mt-3">View plans</Link></Shell>;
  const initial = blankInvoice(s.user.id, s.nextInvoiceNumber(), s.business.currency, s.business.template, s.business.paymentTerms, s.business.notes, s.business.taxRate);
  return <Shell title="Create Invoice"><InvoiceForm initial={initial} onSave={(inv) => {
    if (s.invoices.some(i => i.number === inv.number)) return "Invoice number already used in this account — numbers are never reused.";
    s.update(d => { d.invoices.push(inv); d.counters[s.user!.id] = (d.counters[s.user!.id] || 0) + 1; return d; }); s.audit("invoice.create", inv.number); router.push(`/invoices/${inv.id}`); return null; }} /></Shell>; }
