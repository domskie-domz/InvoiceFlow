"use client";
import Link from "next/link"; import { Plus, UserPlus, CreditCard, BarChart3 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Shell from "@/components/shell"; import { StatusBadge, Empty } from "@/components/ui"; import { useOwned } from "@/lib/store";
import { effectiveStatus, invoiceTotals, money, paidFor } from "@/lib/types";
export default function Dashboard() { const { invoices, payments, clients, business } = useOwned(); const cur = business?.currency || "USD";
  const revenue = payments.reduce((s, p) => s + p.amount, 0);
  const outstanding = invoices.filter(i => !["draft", "cancelled"].includes(i.status)).reduce((s, i) => s + Math.max(0, invoiceTotals(i).total - paidFor(payments, i.id)), 0);
  const overdue = invoices.filter(i => effectiveStatus(i, payments) === "overdue");
  const months = Array.from({ length: 6 }, (_, k) => { const d = new Date(); d.setMonth(d.getMonth() - (5 - k)); const key = d.toISOString().slice(0, 7);
    return { month: d.toLocaleString("en", { month: "short" }), received: payments.filter(p => p.date.startsWith(key)).reduce((s, p) => s + p.amount, 0) }; });
  const cards = [["Total Revenue (received)", money(revenue, cur)], ["Outstanding Payments", money(outstanding, cur)], ["Overdue Invoices", String(overdue.length)], ["Total Invoices", String(invoices.length)]];
  const clientName = (id: string) => clients.find(c => c.id === id)?.name || "—";
  return <Shell title="Dashboard" actions={<Link href="/invoices/new" className="btn"><Plus size={16} /> Create Invoice</Link>}>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([k, v]) => <div key={k} className="card"><p className="text-sm text-slate-500">{k}</p><p className="mt-1 text-2xl font-extrabold">{v}</p></div>)}</div>
    <div className="flex flex-wrap gap-2"><Link href="/clients" className="btn-ghost"><UserPlus size={16} /> Add Client</Link><Link href="/payments" className="btn-ghost"><CreditCard size={16} /> Record Payment</Link><Link href="/reports" className="btn-ghost"><BarChart3 size={16} /> View Reports</Link></div>
    <div className="grid gap-4 xl:grid-cols-2">
      <div className="card"><h2 className="font-semibold mb-3">Monthly revenue received</h2><div className="h-64"><ResponsiveContainer><BarChart data={months}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis /><Tooltip formatter={(v: number) => money(v, cur)} /><Bar dataKey="received" fill="#4f46e5" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
      <div className="card"><h2 className="font-semibold mb-2">Upcoming deadlines</h2>{invoices.filter(i => ["sent", "unpaid", "partially_paid"].includes(effectiveStatus(i, payments))).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 6).map(i => <p key={i.id} className="flex justify-between border-t py-2 text-sm"><Link className="text-brand font-medium" href={`/invoices/${i.id}`}>{i.number} · {clientName(i.clientId)}</Link><span>{i.dueDate} · {money(invoiceTotals(i).total - paidFor(payments, i.id), i.currency)}</span></p>) || null}
        {invoices.length === 0 && <p className="text-slate-500 text-sm">No deadlines yet.</p>}</div>
    </div>
    {invoices.length === 0 ? <Empty title="No invoices yet" text="Create your first invoice — it takes about a minute." action={<Link href="/invoices/new" className="btn">Create Invoice</Link>} /> :
    <div className="grid gap-4 xl:grid-cols-2">
      <div className="card overflow-x-auto"><h2 className="font-semibold">Recent invoices</h2><table><thead><tr><th>Invoice</th><th>Client</th><th>Total</th><th>Status</th></tr></thead><tbody>
        {[...invoices].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map(i => <tr key={i.id}><td><Link className="text-brand font-medium" href={`/invoices/${i.id}`}>{i.number}</Link></td><td>{clientName(i.clientId)}</td><td>{money(invoiceTotals(i).total, i.currency)}</td><td><StatusBadge s={effectiveStatus(i, payments)} /></td></tr>)}</tbody></table></div>
      <div className="card overflow-x-auto"><h2 className="font-semibold">Recent payments</h2>{payments.length === 0 ? <p className="text-sm text-slate-500 mt-2">No payments recorded yet.</p> :
        <table><thead><tr><th>Date</th><th>Invoice</th><th>Method</th><th>Amount</th></tr></thead><tbody>{[...payments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6).map(p => <tr key={p.id}><td>{p.date}</td><td>{invoices.find(i => i.id === p.invoiceId)?.number || "—"}</td><td>{p.method}{p.verified ? " ✓ verified" : " (manual)"}</td><td>{money(p.amount, cur)}</td></tr>)}</tbody></table>}</div>
    </div>}
  </Shell>; }
