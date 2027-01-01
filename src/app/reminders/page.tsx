"use client";
import Link from "next/link"; import { useState } from "react"; import { Plus, Send } from "lucide-react";
import Shell from "@/components/shell"; import { Notice } from "@/components/ui"; import { useOwned } from "@/lib/store";
import { effectiveStatus, invoiceTotals, money, paidFor, uid } from "@/lib/types";
export default function Reminders() { const s = useOwned(); const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  const [custom, setCustom] = useState({ offset: "14", label: "", message: "Friendly follow-up regarding outstanding invoice {number}. Balance: {balance}." });
  const isPro = s.user?.plan === "pro";
  const eligible = s.invoices.filter(i => ["sent", "unpaid", "partially_paid", "overdue"].includes(effectiveStatus(i, s.payments)));
  const sendManual = async (invId: string) => { const inv = s.invoices.find(i => i.id === invId)!; const client = s.clients.find(c => c.id === inv.clientId);
    const balance = money(Math.max(0, invoiceTotals(inv).total - paidFor(s.payments, inv.id)), inv.currency);
    try { const r = await fetch("/api/email/send-invoice", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: client?.email, invoiceNumber: inv.number, businessName: s.business?.name, total: money(invoiceTotals(inv).total, inv.currency), balance, dueDate: inv.dueDate, reminder: true }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || "Send failed");
      s.update(d => { d.reminderLogs.unshift({ id: uid(), ownerId: s.user!.id, invoiceId: inv.id, ruleId: "manual", scheduledFor: new Date().toISOString().slice(0, 10), sentAt: new Date().toISOString(), status: "sent", detail: `Manual reminder to ${client?.email}` }); return d; });
      setMsg(`Reminder sent for ${inv.number}.`); setErr(""); }
    catch (e) { const detail = e instanceof Error ? e.message : "Send failed";
      s.update(d => { d.reminderLogs.unshift({ id: uid(), ownerId: s.user!.id, invoiceId: inv.id, ruleId: "manual", scheduledFor: new Date().toISOString().slice(0, 10), status: "failed", detail }); return d; });
      setErr(detail); } };
  return <Shell title="Reminders">{msg && <Notice tone="green">{msg}</Notice>} {err && <Notice tone="red">{err}</Notice>}
    {!isPro && <Notice>Automated reminders are a <strong>Pro</strong> feature. You can configure rules and send manual reminders now; <Link href="/subscription" className="underline font-semibold">upgrade to Pro</Link> to enable the scheduled sender (requires Resend + cron secret, see README).</Notice>}
    <div className="card space-y-3"><h2 className="font-semibold">Reminder schedule</h2>
      <p className="text-sm text-slate-500">Placeholders: {"{number}"}, {"{balance}"}, {"{dueDate}"}, {"{client}"}. Paid/cancelled/draft invoices are never reminded. Each rule fires once per invoice (duplicate prevention via reminder logs).</p>
      {s.reminders.sort((a, b) => a.offsetDays - b.offsetDays).map(r => <div key={r.id} className="grid gap-2 sm:grid-cols-[180px_1fr_auto] items-center border-t pt-3">
        <label className="flex items-center gap-2 font-medium text-sm"><input type="checkbox" checked={r.enabled} onChange={e => s.update(d => { const x = d.reminders.find(y => y.id === r.id); if (x) x.enabled = e.target.checked; return d; })} /> {r.label}</label>
        <input className="input" value={r.message} aria-label={`Message for ${r.label}`} onChange={e => s.update(d => { const x = d.reminders.find(y => y.id === r.id); if (x) x.message = e.target.value; return d; })} />
        <span className="text-sm text-slate-500">{r.offsetDays < 0 ? `${-r.offsetDays}d before` : r.offsetDays === 0 ? "due date" : `${r.offsetDays}d after`}</span></div>)}
      <form className="grid gap-2 sm:grid-cols-4 border-t pt-3" onSubmit={e => { e.preventDefault();
        s.update(d => { d.reminders.push({ id: uid(), ownerId: s.user!.id, offsetDays: Number(custom.offset), label: custom.label || `${custom.offset} days after due`, message: custom.message, enabled: true }); return d; }); setMsg("Custom reminder added."); }}>
        <input className="input" type="number" value={custom.offset} onChange={e => setCustom({ ...custom, offset: e.target.value })} aria-label="Offset days (negative = before due)" />
        <input className="input" placeholder="Label" value={custom.label} onChange={e => setCustom({ ...custom, label: e.target.value })} />
        <input className="input" value={custom.message} onChange={e => setCustom({ ...custom, message: e.target.value })} aria-label="Custom message" />
        <button className="btn-ghost"><Plus size={16} /> Add custom</button></form></div>
    <div className="card overflow-x-auto"><h2 className="font-semibold mb-2">Eligible unpaid invoices</h2><table><thead><tr><th>Invoice</th><th>Client</th><th>Due</th><th>Balance</th><th></th></tr></thead><tbody>
      {eligible.map(i => <tr key={i.id}><td><Link className="text-brand font-medium" href={`/invoices/${i.id}`}>{i.number}</Link></td><td>{s.clients.find(c => c.id === i.clientId)?.name}</td><td>{i.dueDate}</td>
        <td>{money(Math.max(0, invoiceTotals(i).total - paidFor(s.payments, i.id)), i.currency)}</td>
        <td className="text-right"><button className="btn-ghost" onClick={() => sendManual(i.id)}><Send size={14} /> Send reminder</button></td></tr>)}</tbody></table>
      {eligible.length === 0 && <p className="text-sm text-slate-500">No unpaid invoices eligible for reminders.</p>}</div>
    <div className="card overflow-x-auto"><h2 className="font-semibold mb-2">Reminder history</h2><table><thead><tr><th>When</th><th>Invoice</th><th>Status</th><th>Detail</th></tr></thead><tbody>
      {s.reminderLogs.slice(0, 20).map(l => <tr key={l.id}><td>{(l.sentAt || l.scheduledFor).slice(0, 10)}</td><td>{s.invoices.find(i => i.id === l.invoiceId)?.number || "—"}</td><td className="capitalize">{l.status}</td><td>{l.detail}</td></tr>)}</tbody></table>
      {s.reminderLogs.length === 0 && <p className="text-sm text-slate-500">No reminders sent yet.</p>}</div>
  </Shell>; }
