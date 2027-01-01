"use client";
import Link from "next/link"; import { use, useState } from "react";
import Shell from "@/components/shell"; import { StatusBadge, Notice } from "@/components/ui"; import { useOwned } from "@/lib/store"; import { effectiveStatus, invoiceTotals, money, paidFor } from "@/lib/types";
export default function ClientDetail({ params }: { params: Promise<{ id: string }> }) { const { id } = use(params); const s = useOwned(); const c = s.clients.find(x => x.id === id);
  const [f, setF] = useState<null | typeof c>(null); const [msg, setMsg] = useState("");
  if (!c) return <Shell title="Client"><Notice tone="red">Client not found.</Notice></Shell>;
  const invs = s.invoices.filter(i => i.clientId === id); const pays = s.payments.filter(p => invs.some(i => i.id === p.invoiceId)); const cur = s.business?.currency || "USD";
  const outstanding = invs.filter(i => !["draft", "cancelled"].includes(i.status)).reduce((sum, i) => sum + Math.max(0, invoiceTotals(i).total - paidFor(s.payments, i.id)), 0);
  const form = f || c;
  return <Shell title={c.name} actions={<Link href="/invoices/new" className="btn">New invoice</Link>}>
    {msg && <Notice tone="green">{msg}</Notice>}
    <div className="grid gap-4 sm:grid-cols-3">{[["Outstanding balance", money(outstanding, cur)], ["Total received", money(pays.reduce((a, p) => a + p.amount, 0), cur)], ["Invoices", String(invs.length)]].map(([k, v]) => <div key={k} className="card"><p className="text-sm text-slate-500">{k}</p><p className="text-2xl font-extrabold">{v}</p></div>)}</div>
    <form className="card grid gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); s.update(d => { const i = d.clients.findIndex(x => x.id === id); if (i >= 0) d.clients[i] = form; return d; }); setMsg("Client updated."); }}>
      {(["name", "company", "email", "phone", "address", "notes"] as const).map(k => <div key={k}><label className="label capitalize">{k}</label><input className="input" value={form[k]} onChange={e => setF({ ...form, [k]: e.target.value })} /></div>)}
      <div className="sm:col-span-2 text-sm text-slate-500">Added {c.createdAt}</div><div><button className="btn">Save changes</button></div></form>
    <div className="card overflow-x-auto"><h2 className="font-semibold">Invoice history</h2><table><thead><tr><th>Invoice</th><th>Due</th><th>Total</th><th>Paid</th><th>Status</th></tr></thead><tbody>
      {invs.map(i => <tr key={i.id}><td><Link className="text-brand font-medium" href={`/invoices/${i.id}`}>{i.number}</Link></td><td>{i.dueDate}</td><td>{money(invoiceTotals(i).total, i.currency)}</td><td>{money(paidFor(s.payments, i.id), i.currency)}</td><td><StatusBadge s={effectiveStatus(i, s.payments)} /></td></tr>)}</tbody></table>
      {invs.length === 0 && <p className="text-sm text-slate-500 mt-2">No invoices for this client yet.</p>}</div>
  </Shell>; }
