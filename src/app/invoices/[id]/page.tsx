"use client";
import Link from "next/link"; import { use, useState } from "react"; import { useRouter } from "next/navigation";
import { Copy, Download, Mail, Printer, Trash2, XCircle, CheckCircle2 } from "lucide-react";
import Shell from "@/components/shell"; import InvoiceForm from "@/components/invoice-form"; import InvoicePreview from "@/components/preview"; import { Notice, StatusBadge } from "@/components/ui";
import { useOwned } from "@/lib/store"; import { effectiveStatus, invoiceTotals, money, paidFor, today, uid, Payment } from "@/lib/types";
export default function InvoiceDetail({ params }: { params: Promise<{ id: string }> }) { const { id } = use(params); const s = useOwned(); const router = useRouter();
  const inv = s.invoices.find(i => i.id === id); const [editing, setEditing] = useState(false); const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  const [pay, setPay] = useState({ amount: "", date: today(), method: "Bank transfer" as Payment["method"], reference: "", notes: "" });
  if (!inv || !s.business) return <Shell title="Invoice"><Notice tone="red">Invoice not found.</Notice></Shell>;
  const client = s.clients.find(c => c.id === inv.clientId); const t = invoiceTotals(inv); const paid = paidFor(s.payments, inv.id); const balance = t.total - paid; const st = effectiveStatus(inv, s.payments);
  const patch = (p: Partial<typeof inv>) => s.update(d => { const i = d.invoices.findIndex(x => x.id === id); if (i >= 0) d.invoices[i] = { ...d.invoices[i], ...p, updatedAt: new Date().toISOString() }; return d; });
  const sendEmail = async () => { setErr(""); setMsg("");
    try { const r = await fetch("/api/email/send-invoice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: client?.email, invoiceNumber: inv.number, businessName: s.business!.name, total: money(t.total, inv.currency), balance: money(balance, inv.currency), dueDate: inv.dueDate }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || "Email failed"); patch({ status: "sent", sentAt: new Date().toISOString() }); s.audit("invoice.send", inv.number); setMsg(`Invoice emailed to ${client?.email}.`); }
    catch (e) { setErr(e instanceof Error ? e.message : "Email failed"); } };
  if (editing) return <Shell title={`Edit ${inv.number}`}><InvoiceForm initial={inv} onSave={(next) => { if (s.invoices.some(i => i.id !== id && i.number === next.number)) return "Invoice number already used.";
    s.update(d => { const i = d.invoices.findIndex(x => x.id === id); if (i >= 0) d.invoices[i] = next; return d; }); s.audit("invoice.edit", inv.number); setEditing(false); setMsg("Invoice saved."); return null; }} /></Shell>;
  return <Shell title={inv.number} actions={<><StatusBadge s={st} /><button className="btn-ghost no-print" onClick={() => setEditing(true)}>Edit</button></>}>
    {msg && <Notice tone="green">{msg}</Notice>} {err && <Notice tone="red">{err}</Notice>}
    <div className="no-print flex flex-wrap gap-2">
      <button className="btn" onClick={() => window.print()}><Download size={16} /> Download PDF (print)</button>
      <button className="btn-ghost" onClick={() => window.print()}><Printer size={16} /> Print</button>
      <button className="btn-ghost" onClick={sendEmail}><Mail size={16} /> Send via email</button>
      <button className="btn-ghost" onClick={() => { const lim = s.checkLimit("invoice"); if (lim) return setErr(lim);
        const copy = { ...structuredClone(inv), id: uid(), number: s.nextInvoiceNumber(), status: "draft" as const, issueDate: today(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), sentAt: undefined };
        s.update(d => { d.invoices.push(copy); d.counters[s.user!.id] = (d.counters[s.user!.id] || 0) + 1; return d; }); router.push(`/invoices/${copy.id}`); }}><Copy size={16} /> Duplicate</button>
      {balance > 0 && st !== "cancelled" && <button className="btn-ghost" onClick={() => { if (confirm("Record full balance as a manual payment? This does not verify an external transaction.")) {
        s.update(d => { d.payments.push({ id: uid(), ownerId: s.user!.id, invoiceId: id, amount: balance, date: today(), method: "Other", reference: "", notes: "Marked paid manually", verified: false, createdAt: new Date().toISOString() }); return d; }); setMsg("Marked paid (manual record)."); } }}><CheckCircle2 size={16} /> Mark paid</button>}
      {st !== "cancelled" && st !== "paid" && <button className="btn-ghost" onClick={() => { if (confirm("Cancel this invoice?")) { patch({ status: "cancelled" }); setMsg("Invoice cancelled."); } }}><XCircle size={16} /> Cancel</button>}
      <button className="btn-ghost text-red-600" onClick={() => { if (s.payments.some(p => p.invoiceId === id)) return setErr("Invoices with payments cannot be deleted (audit trail). Cancel instead.");
        if (confirm("Delete this invoice permanently?")) { s.update(d => { d.invoices = d.invoices.filter(i => i.id !== id); return d; }); router.push("/invoices"); } }}><Trash2 size={16} /> Delete</button>
    </div>
    <InvoicePreview invoice={inv} client={client} business={s.business} payments={s.payments} />
    <div className="no-print grid gap-4 xl:grid-cols-2">
      <form className="card space-y-3" onSubmit={e => { e.preventDefault(); const amt = Number(pay.amount);
        if (!(amt > 0)) return setErr("Payment amount must be positive."); if (amt > balance + 0.001) return setErr(`Amount exceeds balance due (${money(balance, inv.currency)}).`);
        s.update(d => { d.payments.push({ id: uid(), ownerId: s.user!.id, invoiceId: id, amount: amt, date: pay.date, method: pay.method, reference: pay.reference, notes: pay.notes, verified: false, createdAt: new Date().toISOString() }); return d; });
        s.audit("payment.record", `${inv.number} ${amt}`); setPay({ ...pay, amount: "", reference: "", notes: "" }); setErr(""); setMsg("Manual payment recorded (not externally verified)."); }}>
        <h2 className="font-semibold">Record payment</h2><p className="text-sm text-slate-500">Balance due: <strong>{money(balance, inv.currency)}</strong>. Manual records do not verify external transactions.</p>
        <div className="grid gap-3 sm:grid-cols-2"><div><label className="label">Amount</label><input className="input" type="number" step="any" min="0" required value={pay.amount} onChange={e => setPay({ ...pay, amount: e.target.value })} /></div>
        <div><label className="label">Date</label><input className="input" type="date" value={pay.date} onChange={e => setPay({ ...pay, date: e.target.value })} /></div>
        <div><label className="label">Method</label><select className="input" value={pay.method} onChange={e => setPay({ ...pay, method: e.target.value as Payment["method"] })}>{["Cash", "Bank transfer", "PayPal", "Stripe", "Other"].map(m => <option key={m}>{m}</option>)}</select></div>
        <div><label className="label">Transaction reference</label><input className="input" value={pay.reference} onChange={e => setPay({ ...pay, reference: e.target.value })} /></div>
        <div className="sm:col-span-2"><label className="label">Notes</label><input className="input" value={pay.notes} onChange={e => setPay({ ...pay, notes: e.target.value })} /></div></div>
        <button className="btn" disabled={balance <= 0}>Record payment</button></form>
      <div className="card overflow-x-auto"><h2 className="font-semibold">Payment history</h2><table><thead><tr><th>Date</th><th>Method</th><th>Ref</th><th>Amount</th></tr></thead><tbody>
        {s.payments.filter(p => p.invoiceId === id).map(p => <tr key={p.id}><td>{p.date}</td><td>{p.method}{p.verified ? " ✓" : " (manual)"}</td><td>{p.reference || "—"}</td><td>{money(p.amount, inv.currency)}</td></tr>)}</tbody></table>
        {paid === 0 && <p className="text-sm text-slate-500 mt-2">No payments yet.</p>}<p className="mt-3 text-sm"><Link href="/payments" className="text-brand font-medium">All payments →</Link></p></div>
    </div>
  </Shell>; }
