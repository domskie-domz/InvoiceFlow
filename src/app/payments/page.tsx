"use client";
import Link from "next/link"; import { useState } from "react";
import Shell from "@/components/shell"; import { Empty, Notice, StatusBadge } from "@/components/ui"; import { useOwned } from "@/lib/store";
import { effectiveStatus, invoiceTotals, money, paidFor, today, uid, Payment } from "@/lib/types";
export default function Payments() { const s = useOwned(); const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  const [f, setF] = useState({ invoiceId: "", amount: "", date: today(), method: "Bank transfer" as Payment["method"], reference: "", notes: "" });
  const open = s.invoices.filter(i => !["draft", "cancelled"].includes(i.status) && invoiceTotals(i).total - paidFor(s.payments, i.id) > 0);
  return <Shell title="Payments">{msg && <Notice tone="green">{msg}</Notice>} {err && <Notice tone="red">{err}</Notice>}
    <form className="card grid gap-3 sm:grid-cols-3" onSubmit={e => { e.preventDefault(); const inv = s.invoices.find(i => i.id === f.invoiceId); const amt = Number(f.amount);
      if (!inv) return setErr("Select an invoice."); const bal = invoiceTotals(inv).total - paidFor(s.payments, inv.id);
      if (!(amt > 0) || amt > bal + 0.001) return setErr(`Enter an amount up to the balance due (${money(bal, inv.currency)}).`);
      s.update(d => { d.payments.push({ id: uid(), ownerId: s.user!.id, invoiceId: inv.id, amount: amt, date: f.date, method: f.method, reference: f.reference, notes: f.notes, verified: false, createdAt: new Date().toISOString() }); return d; });
      setMsg("Manual payment recorded — not externally verified. Stripe payments are only marked verified after webhook events."); setErr(""); }}>
      <h2 className="font-semibold sm:col-span-3">Record manual payment</h2>
      <div><label className="label">Invoice</label><select className="input" required value={f.invoiceId} onChange={e => setF({ ...f, invoiceId: e.target.value })}><option value="">Select open invoice…</option>
        {open.map(i => <option key={i.id} value={i.id}>{i.number} — balance {money(invoiceTotals(i).total - paidFor(s.payments, i.id), i.currency)}</option>)}</select></div>
      <div><label className="label">Amount</label><input className="input" type="number" step="any" min="0" required value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></div>
      <div><label className="label">Date</label><input className="input" type="date" value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></div>
      <div><label className="label">Method</label><select className="input" value={f.method} onChange={e => setF({ ...f, method: e.target.value as Payment["method"] })}>{["Cash", "Bank transfer", "PayPal", "Stripe", "Other"].map(m => <option key={m}>{m}</option>)}</select></div>
      <div><label className="label">Reference</label><input className="input" value={f.reference} onChange={e => setF({ ...f, reference: e.target.value })} /></div>
      <div><label className="label">Notes</label><input className="input" value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} /></div>
      <div><button className="btn">Record payment</button></div></form>
    <div className="card overflow-x-auto"><h2 className="font-semibold mb-2">Open balances</h2><table><thead><tr><th>Invoice</th><th>Client</th><th>Due</th><th>Balance</th><th>Status</th></tr></thead><tbody>
      {open.map(i => <tr key={i.id}><td><Link className="text-brand font-medium" href={`/invoices/${i.id}`}>{i.number}</Link></td><td>{s.clients.find(c => c.id === i.clientId)?.name}</td><td>{i.dueDate}</td><td>{money(invoiceTotals(i).total - paidFor(s.payments, i.id), i.currency)}</td><td><StatusBadge s={effectiveStatus(i, s.payments)} /></td></tr>)}</tbody></table>
      {open.length === 0 && <p className="text-sm text-slate-500">Nothing outstanding. 🎉</p>}</div>
    {s.payments.length === 0 ? <Empty title="No payments yet" text="Recorded payments and their audit trail will appear here." /> :
    <div className="card overflow-x-auto"><h2 className="font-semibold mb-2">Payment history</h2><table><thead><tr><th>Date</th><th>Invoice</th><th>Client</th><th>Method</th><th>Reference</th><th>Amount</th></tr></thead><tbody>
      {[...s.payments].sort((a, b) => b.date.localeCompare(a.date)).map(p => { const inv = s.invoices.find(i => i.id === p.invoiceId); return <tr key={p.id}><td>{p.date}</td>
        <td>{inv ? <Link className="text-brand font-medium" href={`/invoices/${inv.id}`}>{inv.number}</Link> : "—"}</td><td>{s.clients.find(c => c.id === inv?.clientId)?.name || "—"}</td>
        <td>{p.method}{p.verified ? " ✓ verified" : " (manual)"}</td><td>{p.reference || "—"}</td><td>{money(p.amount, inv?.currency || "USD")}</td></tr>; })}</tbody></table></div>}
  </Shell>; }
