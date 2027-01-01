"use client";
import { useMemo, useState } from "react"; import { Download } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Shell from "@/components/shell"; import { useOwned } from "@/lib/store"; import { effectiveStatus, invoiceTotals, money, paidFor } from "@/lib/types";
export default function Reports() { const s = useOwned(); const [range, setRange] = useState("30"); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const cur = s.business?.currency || "USD";
  const { invoices, payments } = useMemo(() => { const now = Date.now();
    const inRange = (d: string) => { if (range === "custom") return (!from || d >= from) && (!to || d <= to);
      if (range === "year") return d.startsWith(String(new Date().getFullYear()));
      return new Date(d).getTime() >= now - Number(range) * 864e5; };
    return { invoices: s.invoices.filter(i => inRange(i.issueDate)), payments: s.payments.filter(p => inRange(p.date)) }; }, [s.invoices, s.payments, range, from, to]);
  const received = payments.reduce((a, p) => a + p.amount, 0);
  const invoiced = invoices.filter(i => i.status !== "cancelled").reduce((a, i) => a + invoiceTotals(i).total, 0);
  const outstanding = s.invoices.filter(i => !["draft", "cancelled"].includes(i.status)).reduce((a, i) => a + Math.max(0, invoiceTotals(i).total - paidFor(s.payments, i.id)), 0);
  const overdueBal = s.invoices.filter(i => effectiveStatus(i, s.payments) === "overdue").reduce((a, i) => a + Math.max(0, invoiceTotals(i).total - paidFor(s.payments, i.id)), 0);
  const paidCount = invoices.filter(i => effectiveStatus(i, s.payments) === "paid").length;
  const months = Array.from({ length: 12 }, (_, k) => { const d = new Date(new Date().getFullYear(), k, 1); const key = d.toISOString().slice(0, 7);
    return { month: d.toLocaleString("en", { month: "short" }), received: s.payments.filter(p => p.date.startsWith(key)).reduce((a, p) => a + p.amount, 0),
      invoiced: s.invoices.filter(i => i.issueDate.startsWith(key) && i.status !== "cancelled").reduce((a, i) => a + invoiceTotals(i).total, 0) }; });
  const byClient = s.clients.map(c => ({ name: c.name, count: invoices.filter(i => i.clientId === c.id).length, received: payments.filter(p => invoices.find(i => i.id === p.invoiceId)?.clientId === c.id).reduce((a, p) => a + p.amount, 0) })).sort((a, b) => b.count - a.count).slice(0, 5);
  const csv = () => { const rows = [["invoice", "client", "issued", "due", "status", "total", "paid", "balance"], ...invoices.map(i => [i.number, s.clients.find(c => c.id === i.clientId)?.name || "", i.issueDate, i.dueDate, effectiveStatus(i, s.payments), invoiceTotals(i).total.toFixed(2), paidFor(s.payments, i.id).toFixed(2), Math.max(0, invoiceTotals(i).total - paidFor(s.payments, i.id)).toFixed(2)])];
    const blob = new Blob([rows.map(r => r.map(x => `"${String(x).replaceAll('"', '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "invoiceflow-report.csv"; a.click(); URL.revokeObjectURL(a.href); };
  const cards: [string, string][] = [["Revenue received (range)", money(received, cur)], ["Invoiced (range)", money(invoiced, cur)], ["Outstanding (all time)", money(outstanding, cur)], ["Overdue balance", money(overdueBal, cur)],
    ["Total invoices (range)", String(invoices.length)], ["Paid / Unpaid", `${paidCount} / ${invoices.length - paidCount}`], ["Average invoice", money(invoices.length ? invoiced / invoices.length : 0, cur)], ["Annual received", money(s.payments.filter(p => p.date.startsWith(String(new Date().getFullYear()))).reduce((a, p) => a + p.amount, 0), cur)]];
  return <Shell title="Reports" actions={<button className="btn" onClick={csv}><Download size={16} /> Export CSV</button>}>
    <div className="card flex flex-wrap items-end gap-3"><div><label className="label">Range</label><select className="input" value={range} onChange={e => setRange(e.target.value)}>
      <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="year">This year</option><option value="custom">Custom</option></select></div>
      {range === "custom" && <><div><label className="label">From</label><input className="input" type="date" value={from} onChange={e => setFrom(e.target.value)} /></div>
      <div><label className="label">To</label><input className="input" type="date" value={to} onChange={e => setTo(e.target.value)} /></div></>}
      <p className="text-sm text-slate-500">“Received” = money actually recorded as paid. “Invoiced” = totals billed. They are intentionally separate.</p></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([k, v]) => <div key={k} className="card"><p className="text-sm text-slate-500">{k}</p><p className="text-2xl font-extrabold">{v}</p></div>)}</div>
    <div className="card"><h2 className="font-semibold mb-3">Monthly invoiced vs received ({new Date().getFullYear()})</h2><div className="h-72"><ResponsiveContainer><BarChart data={months}>
      <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis /><Tooltip formatter={(v: number) => money(v, cur)} />
      <Bar dataKey="invoiced" fill="#c7d2fe" radius={[6, 6, 0, 0]} /><Bar dataKey="received" fill="#4f46e5" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
    <div className="card overflow-x-auto"><h2 className="font-semibold">Most active clients (range)</h2><table><thead><tr><th>Client</th><th>Invoices</th><th>Received</th></tr></thead><tbody>
      {byClient.map(c => <tr key={c.name}><td>{c.name}</td><td>{c.count}</td><td>{money(c.received, cur)}</td></tr>)}</tbody></table>
      {byClient.length === 0 && <p className="text-sm text-slate-500 mt-2">No client activity in range.</p>}</div>
  </Shell>; }
