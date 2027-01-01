"use client";
import { useState } from "react"; import { Check } from "lucide-react";
import Shell from "@/components/shell"; import { Notice } from "@/components/ui"; import { useOwned } from "@/lib/store"; import { PLANS, Plan, today } from "@/lib/types";
export default function Subscription() { const s = useOwned(); const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  const month = today().slice(0, 7); const usedInvoices = s.invoices.filter(i => i.createdAt.startsWith(month)).length;
  const checkout = async (plan: Plan) => { setErr(""); setMsg("");
    try { const r = await fetch("/api/stripe/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan, email: s.user?.email }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || "Checkout unavailable"); if (j.url) location.href = j.url; }
    catch (e) { setErr((e instanceof Error ? e.message : "Checkout unavailable") + " Demo mode: use “Simulate plan (demo only)” to test limits locally — no real billing occurs."); } };
  const portal = async () => { try { const r = await fetch("/api/stripe/portal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: s.user?.email }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || "Portal unavailable"); if (j.url) location.href = j.url; }
    catch (e) { setErr(e instanceof Error ? e.message : "Portal unavailable"); } };
  return <Shell title="Subscription">{msg && <Notice tone="green">{msg}</Notice>} {err && <Notice tone="red">{err}</Notice>}
    <div className="card"><p>Current plan: <strong className="capitalize">{s.user?.plan}</strong> · Invoices this month: {usedInvoices}{s.user?.plan === "free" ? " / 5" : " (unlimited)"} · Clients: {s.clients.length}{s.user?.plan === "free" ? " / 5" : " (unlimited)"}</p>
      <p className="text-sm text-slate-500 mt-1">Limits are enforced in app logic and, in production, by database triggers + server checks (see migration). Failed payments, upgrades/downgrades and cancellation are handled by Stripe webhooks + Customer Portal once keys are configured.</p>
      <button className="btn-ghost mt-3" onClick={portal}>Manage billing (Stripe Customer Portal)</button></div>
    <div className="grid gap-4 md:grid-cols-3">{(Object.keys(PLANS) as Plan[]).map(k => { const p = PLANS[k]; const current = s.user?.plan === k;
      return <div key={k} className={`card ${current ? "ring-2 ring-brand" : ""}`}><h2 className="font-bold">{p.name}{current && <span className="badge bg-brand-light text-brand-dark ml-2">Current</span>}</h2>
        <p className="text-4xl font-extrabold mt-2">${p.price}<span className="text-base text-slate-500 font-medium">/month</span></p>
        <ul className="mt-4 space-y-2 text-sm">{p.features.map(f => <li key={f}><Check className="inline text-emerald-600" size={16} /> {f}</li>)}</ul>
        {!current && k !== "free" && <button className="btn w-full mt-5" onClick={() => checkout(k)}>Upgrade to {p.name}</button>}
        {!current && k === "free" && <button className="btn-ghost w-full mt-5" onClick={portal}>Downgrade via billing portal</button>}
        {s.mode === "demo" && !current && <button className="btn-ghost w-full mt-2" onClick={() => { s.setPlan(k); setMsg(`Demo plan set to ${p.name} locally. No payment taken.`); }}>Simulate plan (demo only)</button>}
      </div>; })}</div>
    <div className="card"><h2 className="font-semibold">Billing history</h2><p className="text-sm text-slate-500 mt-1">Invoices/receipts from Stripe appear in the Customer Portal after a real subscription exists. No billing events are fabricated in demo mode.</p></div>
  </Shell>; }
