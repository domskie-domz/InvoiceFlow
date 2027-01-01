"use client";
import Link from "next/link"; import { useState } from "react"; import { Plus, Search } from "lucide-react";
import Shell from "@/components/shell"; import { Empty, Notice } from "@/components/ui"; import { useOwned } from "@/lib/store"; import { invoiceTotals, money, paidFor, today, uid } from "@/lib/types";
export default function Clients() { const s = useOwned(); const [q, setQ] = useState(""); const [show, setShow] = useState(false); const [err, setErr] = useState(""); const [msg, setMsg] = useState("");
  const [f, setF] = useState({ name: "", company: "", email: "", phone: "", address: "", notes: "" }); const cur = s.business?.currency || "USD";
  const list = s.clients.filter(c => (c.name + c.company + c.email).toLowerCase().includes(q.toLowerCase()));
  const balance = (cid: string) => s.invoices.filter(i => i.clientId === cid && !["draft", "cancelled"].includes(i.status)).reduce((sum, i) => sum + Math.max(0, invoiceTotals(i).total - paidFor(s.payments, i.id)), 0);
  return <Shell title="Clients" actions={<button className="btn" onClick={() => setShow(!show)}><Plus size={16} /> Add Client</button>}>
    {err && <Notice tone="red">{err}</Notice>} {msg && <Notice tone="green">{msg}</Notice>}
    {show && <form className="card grid gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); const lim = s.checkLimit("client"); if (lim) return setErr(lim);
      s.update(d => { d.clients.push({ id: uid(), ownerId: s.user!.id, ...f, createdAt: today() }); return d; }); s.audit("client.create", f.name); setF({ name: "", company: "", email: "", phone: "", address: "", notes: "" }); setShow(false); setErr(""); setMsg("Client added."); }}>
      {(["name", "company", "email", "phone", "address", "notes"] as const).map(k => <div key={k}><label className="label capitalize">{k}{k === "name" || k === "email" ? " *" : ""}</label>
        <input className="input" type={k === "email" ? "email" : "text"} required={k === "name" || k === "email"} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} /></div>)}
      <div className="sm:col-span-2"><button className="btn">Save client</button></div></form>}
    <div className="card flex items-center gap-2"><Search size={16} className="text-slate-400" /><input className="w-full outline-none" placeholder="Search clients…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search clients" /></div>
    {list.length === 0 ? <Empty title="No clients yet" text="Add your first client to start invoicing." /> :
    <div className="card overflow-x-auto"><table><thead><tr><th>Client</th><th>Email</th><th>Added</th><th>Outstanding</th><th></th></tr></thead><tbody>
      {list.map(c => <tr key={c.id}><td><Link className="text-brand font-medium" href={`/clients/${c.id}`}>{c.name}</Link>{c.company && <span className="block text-slate-500">{c.company}</span>}</td><td>{c.email}</td><td>{c.createdAt}</td><td>{money(balance(c.id), cur)}</td>
        <td className="text-right"><button className="text-red-600 text-sm font-medium" onClick={() => { if (s.invoices.some(i => i.clientId === c.id)) return setErr("Cannot delete a client with linked invoices — financial records are protected."); if (confirm(`Delete ${c.name}?`)) { s.update(d => { d.clients = d.clients.filter(x => x.id !== c.id); return d; }); setMsg("Client deleted."); } }}>Delete</button></td></tr>)}
    </tbody></table></div>}
  </Shell>; }
