"use client";
import Link from "next/link"; import { useRouter } from "next/navigation"; import { useState } from "react";
import Shell from "@/components/shell"; import { useOwned } from "@/lib/store"; import { today, uid } from "@/lib/types";
export default function Onboarding() { const s = useOwned(); const router = useRouter(); const [step, setStep] = useState(0);
  const [bizName, setBizName] = useState(""); const [currency, setCurrency] = useState("USD"); const [client, setClient] = useState({ name: "", email: "" });
  const steps = ["Welcome", "Business name", "Currency", "Logo", "First client", "First invoice"];
  const saveBiz = () => { if (!s.user || !s.business) return; s.update(d => { d.businesses[s.user!.id] = { ...s.business!, name: bizName || s.business!.name, currency }; return d; }); };
  return <Shell title="Getting started">
    <div className="card max-w-2xl mx-auto space-y-5">
      <div><div className="flex justify-between text-sm text-slate-500"><span>Step {step + 1} of {steps.length}: {steps[step]}</span><span>{Math.round(((step + 1) / steps.length) * 100)}%</span></div>
      <div className="mt-2 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand transition-all" style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div></div>
      {step === 0 && <div><h2 className="text-xl font-bold">Welcome to InvoiceFlow, {s.user?.name} 👋</h2><p className="text-slate-600 mt-2">Let&apos;s set up your business so your first invoice looks professional. Optional steps can be skipped.</p></div>}
      {step === 1 && <div><label className="label">Business name</label><input className="input" value={bizName} placeholder={s.business?.name || "e.g. Rivera Design Studio"} onChange={e => setBizName(e.target.value)} /></div>}
      {step === 2 && <div><label className="label">Default currency</label><select className="input" value={currency} onChange={e => setCurrency(e.target.value)}>{["USD", "PHP", "EUR", "GBP", "AUD", "SGD", "JPY"].map(c => <option key={c}>{c}</option>)}</select></div>}
      {step === 3 && <div><p className="text-slate-600">Upload your logo anytime in <Link href="/settings" className="text-brand font-medium">Settings</Link> — it appears on all three invoice templates. You can skip this for now.</p></div>}
      {step === 4 && <div className="grid gap-3 sm:grid-cols-2"><div><label className="label">First client name</label><input className="input" value={client.name} onChange={e => setClient({ ...client, name: e.target.value })} /></div>
        <div><label className="label">Client email</label><input className="input" type="email" value={client.email} onChange={e => setClient({ ...client, email: e.target.value })} /></div></div>}
      {step === 5 && <div><h2 className="text-xl font-bold">You&apos;re ready 🎉</h2><p className="text-slate-600 mt-2">Create your first invoice — totals, numbering and PDF export are handled for you.</p>
        <Link href="/invoices/new" className="btn mt-4">Create first invoice</Link></div>}
      <div className="flex gap-2">{step > 0 && <button className="btn-ghost" onClick={() => setStep(step - 1)}>Back</button>}
        {step < 5 && <button className="btn ml-auto" onClick={() => { if (step === 1 || step === 2) saveBiz();
          if (step === 4 && client.name && client.email && s.user) s.update(d => { d.clients.push({ id: uid(), ownerId: s.user!.id, name: client.name, company: "", email: client.email, phone: "", address: "", notes: "", createdAt: today() }); return d; });
          setStep(step + 1); }}>{step === 3 || (step === 4 && !client.name) ? "Skip" : "Continue"}</button>}
        {step === 5 && <button className="btn-ghost ml-auto" onClick={() => router.push("/dashboard")}>Go to dashboard</button>}</div>
    </div></Shell>; }
