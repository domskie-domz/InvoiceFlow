"use client";
import { useState } from "react"; import { Plus, Trash2 } from "lucide-react";
import { Notice } from "./ui"; import InvoicePreview from "./preview"; import { useOwned } from "@/lib/store";
import { Invoice, InvoiceItem, invoiceTotals, money, today, uid, TemplateId } from "@/lib/types";
export function blankInvoice(ownerId: string, number: string, currency: string, template: TemplateId, terms: string, notes: string, taxRate: number): Invoice {
  return { id: uid(), ownerId, clientId: "", number, issueDate: today(), dueDate: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10), currency, paymentTerms: terms, status: "draft",
    items: [{ id: uid(), name: "", description: "", quantity: 1, unitPrice: 0, discount: 0, taxRate }], notes, template, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
}
export default function InvoiceForm({ initial, onSave }: { initial: Invoice; onSave: (inv: Invoice, asDraft: boolean) => string | null }) {
  const s = useOwned(); const [inv, setInv] = useState<Invoice>(initial); const [err, setErr] = useState(""); const [newClient, setNewClient] = useState({ name: "", email: "" });
  const t = invoiceTotals(inv); const client = s.clients.find(c => c.id === inv.clientId);
  const setItem = (id: string, patch: Partial<InvoiceItem>) => setInv({ ...inv, items: inv.items.map(i => i.id === id ? { ...i, ...patch } : i) });
  const submit = (asDraft: boolean) => { if (!inv.clientId) return setErr("Select a client (or add one below)."); if (inv.items.some(i => !i.name.trim())) return setErr("Every line item needs a name.");
    if (inv.dueDate < inv.issueDate) return setErr("Due date cannot be before issue date."); const r = onSave({ ...inv, status: asDraft ? "draft" : inv.status === "draft" ? "unpaid" : inv.status, updatedAt: new Date().toISOString() }, asDraft); if (r) setErr(r); };
  return <div className="grid gap-5 xl:grid-cols-2 items-start">
    <div className="space-y-4">{err && <Notice tone="red">{err}</Notice>}
      <div className="card space-y-3"><h2 className="font-semibold">Client</h2>
        <select className="input" value={inv.clientId} onChange={e => setInv({ ...inv, clientId: e.target.value })} aria-label="Select client"><option value="">Select existing client…</option>{s.clients.map(c => <option key={c.id} value={c.id}>{c.name}{c.company ? ` — ${c.company}` : ""}</option>)}</select>
        <div className="grid gap-2 sm:grid-cols-3"><input className="input" placeholder="New client name" value={newClient.name} onChange={e => setNewClient({ ...newClient, name: e.target.value })} />
          <input className="input" placeholder="New client email" type="email" value={newClient.email} onChange={e => setNewClient({ ...newClient, email: e.target.value })} />
          <button type="button" className="btn-ghost" onClick={() => { if (!newClient.name || !newClient.email) return setErr("New client needs name + email."); const lim = s.checkLimit("client"); if (lim) return setErr(lim);
            const id = uid(); s.update(d => { d.clients.push({ id, ownerId: s.user!.id, name: newClient.name, company: "", email: newClient.email, phone: "", address: "", notes: "", createdAt: today() }); return d; }); setInv({ ...inv, clientId: id }); setNewClient({ name: "", email: "" }); setErr(""); }}>Add client</button></div></div>
      <div className="card grid gap-3 sm:grid-cols-2"><h2 className="font-semibold sm:col-span-2">Invoice details</h2>
        <div><label className="label">Invoice number</label><input className="input" value={inv.number} onChange={e => setInv({ ...inv, number: e.target.value })} /></div>
        <div><label className="label">Currency</label><select className="input" value={inv.currency} onChange={e => setInv({ ...inv, currency: e.target.value })}>{["USD", "PHP", "EUR", "GBP", "AUD", "SGD", "JPY"].map(c => <option key={c}>{c}</option>)}</select></div>
        <div><label className="label">Issue date</label><input className="input" type="date" value={inv.issueDate} onChange={e => setInv({ ...inv, issueDate: e.target.value })} /></div>
        <div><label className="label">Due date</label><input className="input" type="date" value={inv.dueDate} onChange={e => setInv({ ...inv, dueDate: e.target.value })} /></div>
        <div><label className="label">Payment terms</label><input className="input" value={inv.paymentTerms} onChange={e => setInv({ ...inv, paymentTerms: e.target.value })} /></div>
        <div><label className="label">Template</label><select className="input" value={inv.template} onChange={e => setInv({ ...inv, template: e.target.value as TemplateId })}><option value="modern">Modern Minimal</option><option value="corporate">Professional Corporate</option><option value="elegant">Elegant Business</option></select></div>
        <div className="sm:col-span-2"><label className="label">Notes</label><textarea className="input" rows={2} value={inv.notes} onChange={e => setInv({ ...inv, notes: e.target.value })} /></div></div>
      <div className="card space-y-3"><h2 className="font-semibold">Line items</h2>
        {inv.items.map(i => <div key={i.id} className="grid gap-2 sm:grid-cols-6 border-b pb-3">
          <input className="input sm:col-span-2" placeholder="Service / product *" value={i.name} onChange={e => setItem(i.id, { name: e.target.value })} aria-label="Item name" />
          <input className="input sm:col-span-2" placeholder="Description" value={i.description} onChange={e => setItem(i.id, { description: e.target.value })} aria-label="Description" />
          <input className="input" type="number" min="0" step="any" value={i.quantity} onChange={e => setItem(i.id, { quantity: Number(e.target.value) })} aria-label="Quantity" />
          <input className="input" type="number" min="0" step="any" value={i.unitPrice} onChange={e => setItem(i.id, { unitPrice: Number(e.target.value) })} aria-label="Unit price" />
          <label className="text-xs text-slate-500">Discount %<input className="input" type="number" min="0" max="100" step="any" value={i.discount} onChange={e => setItem(i.id, { discount: Number(e.target.value) })} /></label>
          <label className="text-xs text-slate-500">Tax %<input className="input" type="number" min="0" step="any" value={i.taxRate} onChange={e => setItem(i.id, { taxRate: Number(e.target.value) })} /></label>
          <p className="sm:col-span-3 text-sm font-medium self-center">{money(i.quantity * i.unitPrice * (1 - i.discount / 100) * (1 + i.taxRate / 100), inv.currency)}</p>
          <button type="button" className="text-red-600 justify-self-end" aria-label="Remove item" onClick={() => inv.items.length > 1 && setInv({ ...inv, items: inv.items.filter(x => x.id !== i.id) })}><Trash2 size={18} /></button></div>)}
        <button type="button" className="btn-ghost" onClick={() => setInv({ ...inv, items: [...inv.items, { id: uid(), name: "", description: "", quantity: 1, unitPrice: 0, discount: 0, taxRate: s.business?.taxRate || 0 }] })}><Plus size={16} /> Add item</button>
        <div className="ml-auto max-w-xs space-y-1 text-sm"><p className="flex justify-between"><span>Subtotal</span><span>{money(t.subtotal, inv.currency)}</span></p>
          <p className="flex justify-between"><span>Discount</span><span>-{money(t.discount, inv.currency)}</span></p><p className="flex justify-between"><span>Tax</span><span>{money(t.tax, inv.currency)}</span></p>
          <p className="flex justify-between border-t pt-2 font-bold text-base"><span>Total</span><span>{money(t.total, inv.currency)}</span></p></div></div>
      <div className="flex gap-2"><button className="btn-ghost" onClick={() => submit(true)}>Save draft</button><button className="btn" onClick={() => submit(false)}>Save invoice</button></div>
    </div>
    <div className="xl:sticky xl:top-24"><p className="text-sm font-medium text-slate-500 mb-2">Live preview</p>{s.business && <InvoicePreview invoice={inv} client={client} business={s.business} payments={s.payments} />}</div>
  </div>;
}
