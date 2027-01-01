"use client";
import { useRouter } from "next/navigation"; import { useState } from "react";
import Shell from "@/components/shell"; import { Notice } from "@/components/ui"; import { useOwned } from "@/lib/store"; import { Business, TemplateId } from "@/lib/types";
export default function Settings() { const s = useOwned(); const router = useRouter(); const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  const [biz, setBiz] = useState<Business | null>(null); const [name, setName] = useState<string | null>(null); const [pw, setPw] = useState("");
  if (!s.user || !s.business) return <Shell title="Settings"><p>Loading…</p></Shell>;
  const b = biz || s.business; const notif = s.db.notifications[s.user.id] || { email: true, reminders: true, subscription: true };
  const setB = (patch: Partial<Business>) => setBiz({ ...b, ...patch });
  const logo = (file?: File) => { if (!file) return; if (!file.type.startsWith("image/")) return setErr("Logo must be an image file.");
    if (file.size > 512 * 1024) return setErr("Logo must be under 512 KB in demo mode (Supabase Storage in production).");
    const r = new FileReader(); r.onload = () => setB({ logo: String(r.result) }); r.readAsDataURL(file); };
  return <Shell title="Settings">{msg && <Notice tone="green">{msg}</Notice>} {err && <Notice tone="red">{err}</Notice>}
    <form className="card grid gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault();
      s.update(d => { d.businesses[s.user!.id] = b; const u = d.users.find(x => x.id === s.user!.id); if (u && name !== null) u.name = name; return d; }); s.audit("settings.update", "business/profile"); setMsg("Settings saved."); }}>
      <h2 className="font-semibold sm:col-span-2">Profile & business</h2>
      <div><label className="label">Full name</label><input className="input" value={name ?? s.user.name} onChange={e => setName(e.target.value)} /></div>
      <div><label className="label">Email</label><input className="input" value={s.user.email} disabled /></div>
      <div><label className="label">Business name</label><input className="input" value={b.name} onChange={e => setB({ name: e.target.value })} /></div>
      <div><label className="label">Business email</label><input className="input" type="email" value={b.email} onChange={e => setB({ email: e.target.value })} /></div>
      <div><label className="label">Phone</label><input className="input" value={b.phone} onChange={e => setB({ phone: e.target.value })} /></div>
      <div><label className="label">Logo (image, ≤512 KB demo)</label><input className="input" type="file" accept="image/*" onChange={e => logo(e.target.files?.[0])} /></div>
      <div className="sm:col-span-2"><label className="label">Business address</label><textarea className="input" rows={2} value={b.address} onChange={e => setB({ address: e.target.value })} /></div>
      <h2 className="font-semibold sm:col-span-2 mt-2">Invoice defaults</h2>
      <div><label className="label">Default currency</label><select className="input" value={b.currency} onChange={e => setB({ currency: e.target.value })}>{["USD", "PHP", "EUR", "GBP", "AUD", "SGD", "JPY"].map(c => <option key={c}>{c}</option>)}</select></div>
      <div><label className="label">Default tax %</label><input className="input" type="number" step="any" min="0" value={b.taxRate} onChange={e => setB({ taxRate: Number(e.target.value) })} /></div>
      <div><label className="label">Invoice prefix</label><input className="input" value={b.invoicePrefix} onChange={e => setB({ invoicePrefix: e.target.value.replace(/[^A-Za-z0-9-]/g, "") })} /></div>
      <div><label className="label">Payment terms</label><input className="input" value={b.paymentTerms} onChange={e => setB({ paymentTerms: e.target.value })} /></div>
      <div><label className="label">Default template</label><select className="input" value={b.template} onChange={e => setB({ template: e.target.value as TemplateId })}><option value="modern">Modern Minimal</option><option value="corporate">Professional Corporate</option><option value="elegant">Elegant Business</option></select></div>
      <div><label className="label">Default notes</label><input className="input" value={b.notes} onChange={e => setB({ notes: e.target.value })} /></div>
      <div className="sm:col-span-2"><label className="label">Payment instructions</label><textarea className="input" rows={2} value={b.paymentInstructions} onChange={e => setB({ paymentInstructions: e.target.value })} /></div>
      <div><button className="btn">Save settings</button></div></form>
    <div className="card space-y-3"><h2 className="font-semibold">Notifications</h2>
      {(["email", "reminders", "subscription"] as const).map(k => <label key={k} className="flex items-center gap-2 capitalize text-sm">
        <input type="checkbox" checked={notif[k]} onChange={e => s.update(d => { d.notifications[s.user!.id] = { ...notif, [k]: e.target.checked }; return d; })} /> {k} notifications</label>)}</div>
    <div className="card space-y-3"><h2 className="font-semibold">Security</h2>
      <p className="text-sm text-slate-500">Password changes and active-session management are handled by Supabase Auth in production. In demo mode, register a new local account if you forget a demo password.</p>
      <div className="flex gap-2"><input className="input max-w-xs" type="password" placeholder="New password (production)" value={pw} onChange={e => setPw(e.target.value)} />
      <button className="btn-ghost" onClick={() => setErr(s.mode === "demo" ? "Demo mode: password change requires Supabase Auth configuration." : "Use the Supabase password update flow.")}>Change password</button></div>
      <div className="border-t pt-3"><h3 className="font-semibold text-red-600">Delete account</h3><p className="text-sm text-slate-500">Permanently removes your local account and business data in demo mode.</p>
      <button className="btn-ghost text-red-600 mt-2" onClick={() => { if (confirm("Delete account and all data? This cannot be undone.")) { s.deleteAccount(); router.push("/"); } }}>Delete account</button></div></div>
    <div className="card overflow-x-auto"><h2 className="font-semibold mb-2">Audit log</h2><table><thead><tr><th>When</th><th>Action</th><th>Detail</th></tr></thead><tbody>
      {s.auditLogs.slice(0, 15).map(a => <tr key={a.id}><td>{a.createdAt.slice(0, 16).replace("T", " ")}</td><td>{a.action}</td><td>{a.detail}</td></tr>)}</tbody></table></div>
  </Shell>; }
