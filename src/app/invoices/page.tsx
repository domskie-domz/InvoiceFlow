"use client";
import Link from "next/link"; import { Suspense, useState } from "react"; import { useSearchParams } from "next/navigation"; import { Plus } from "lucide-react";
import Shell from "@/components/shell"; import { Empty, StatusBadge } from "@/components/ui"; import { useOwned } from "@/lib/store";
import { effectiveStatus, invoiceTotals, money, paidFor, statusLabel, InvoiceStatus } from "@/lib/types";
function Inner() { const s = useOwned(); const params = useSearchParams(); const [q, setQ] = useState(params.get("q") || ""); const [filter, setFilter] = useState("all"); const [page, setPage] = useState(1);
  const all = s.invoices.filter(i => { const st = effectiveStatus(i, s.payments); const client = s.clients.find(c => c.id === i.clientId)?.name || "";
    return (filter === "all" || st === filter) && (i.number + client).toLowerCase().includes(q.toLowerCase()); }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const per = 10, pages = Math.max(1, Math.ceil(all.length / per)); const list = all.slice((page - 1) * per, page * per);
  return <Shell title="Invoices" actions={<Link href="/invoices/new" className="btn"><Plus size={16} /> Create Invoice</Link>}>
    <div className="card flex flex-wrap gap-3"><input className="input max-w-xs" placeholder="Search number or client…" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} aria-label="Search invoices" />
      <select className="input max-w-[200px]" value={filter} onChange={e => { setFilter(e.target.value); setPage(1); }} aria-label="Filter by status"><option value="all">All statuses</option>
      {(["draft", "sent", "unpaid", "partially_paid", "paid", "overdue", "cancelled"] as InvoiceStatus[]).map(st => <option key={st} value={st}>{statusLabel(st)}</option>)}</select></div>
    {list.length === 0 ? <Empty title="No invoices found" text="Create an invoice or adjust your search." action={<Link href="/invoices/new" className="btn">Create Invoice</Link>} /> :
    <div className="card overflow-x-auto"><table><thead><tr><th>Invoice</th><th>Client</th><th>Issued</th><th>Due</th><th>Total</th><th>Balance</th><th>Status</th></tr></thead><tbody>
      {list.map(i => <tr key={i.id}><td><Link className="text-brand font-medium" href={`/invoices/${i.id}`}>{i.number}</Link></td><td>{s.clients.find(c => c.id === i.clientId)?.name || "—"}</td><td>{i.issueDate}</td><td>{i.dueDate}</td>
        <td>{money(invoiceTotals(i).total, i.currency)}</td><td>{money(Math.max(0, invoiceTotals(i).total - paidFor(s.payments, i.id)), i.currency)}</td><td><StatusBadge s={effectiveStatus(i, s.payments)} /></td></tr>)}</tbody></table>
      <div className="flex items-center gap-3 mt-4 text-sm"><button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {pages}</span><button className="btn-ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></div></div>}
  </Shell>; }
export default function Invoices() { return <Suspense fallback={<div className="p-8">Loading…</div>}><Inner /></Suspense>; }
