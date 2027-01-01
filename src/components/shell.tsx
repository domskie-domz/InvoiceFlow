"use client";
import Link from "next/link"; import { usePathname, useRouter } from "next/navigation"; import { useEffect, useState } from "react";
import { LayoutDashboard, FileText, Users, CreditCard, BarChart3, BellRing, Settings, Crown, LogOut, Search, HelpCircle, Menu, X } from "lucide-react";
import { useStore } from "@/lib/store"; import { Logo, Notice } from "./ui";
const NAV = [["/dashboard", "Dashboard", LayoutDashboard], ["/invoices", "Invoices", FileText], ["/clients", "Clients", Users], ["/payments", "Payments", CreditCard], ["/reports", "Reports", BarChart3], ["/reminders", "Reminders", BellRing], ["/subscription", "Subscription", Crown], ["/settings", "Settings", Settings]] as const;
export default function Shell({ title, children, actions }: { title: string; children: React.ReactNode; actions?: React.ReactNode }) {
  const { user, ready, logout, mode } = useStore(); const router = useRouter(); const path = usePathname(); const [open, setOpen] = useState(false); const [q, setQ] = useState("");
  useEffect(() => { if (ready && !user) router.replace("/login"); }, [ready, user, router]);
  if (!ready || !user) return <div className="grid min-h-screen place-items-center text-slate-500">Loading InvoiceFlow…</div>;
  const nav = <nav className="space-y-1">{NAV.map(([href, label, Icon]) => <Link key={href} href={href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${path.startsWith(href) ? "bg-brand-light text-brand-dark" : "text-slate-600 hover:bg-slate-100"}`}><Icon size={18} />{label}</Link>)}</nav>;
  return <div className="min-h-screen lg:flex">
    <aside className="no-print hidden lg:flex w-64 shrink-0 flex-col gap-6 border-r border-slate-200 bg-white p-5 sticky top-0 h-screen"><Logo />{nav}
      <div className="mt-auto space-y-3"><div className="rounded-xl bg-slate-50 p-3 text-sm"><p className="font-semibold">{user.name}</p><p className="text-slate-500 truncate">{user.email}</p><p className="mt-1 capitalize badge bg-brand-light text-brand-dark">{user.plan} plan</p></div>
      <button className="btn-ghost w-full" onClick={() => { logout(); router.push("/"); }}><LogOut size={16} /> Log out</button></div></aside>
    <div className="flex-1 min-w-0">
      <header className="no-print sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white/90 backdrop-blur px-4 sm:px-6 py-3">
        <button className="lg:hidden" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button><div className="lg:hidden"><Logo /></div>
        <form className="hidden md:flex flex-1 max-w-md items-center gap-2 rounded-xl border border-slate-200 px-3 py-2" onSubmit={e => { e.preventDefault(); router.push(`/invoices?q=${encodeURIComponent(q)}`); }}><Search size={16} className="text-slate-400" /><input aria-label="Search invoices" className="w-full outline-none text-sm" placeholder="Search invoices…" value={q} onChange={e => setQ(e.target.value)} /></form>
        <div className="ml-auto flex items-center gap-3"><Link href="/reminders" aria-label="Notifications" className="text-slate-500 hover:text-brand"><BellRing size={20} /></Link><Link href="/help" aria-label="Help" className="text-slate-500 hover:text-brand"><HelpCircle size={20} /></Link><Link href="/settings" className="grid h-9 w-9 place-items-center rounded-full bg-brand text-white font-bold">{user.name.slice(0, 1).toUpperCase()}</Link></div>
      </header>
      {open && <div className="no-print lg:hidden bg-white border-b p-4">{nav}<button className="btn-ghost w-full mt-3" onClick={() => { logout(); router.push("/"); }}>Log out</button></div>}
      <main className="mx-auto max-w-7xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-bold">{title}</h1><div className="ml-auto flex gap-2">{actions}</div></div>
        {mode === "demo" && <div className="no-print"><Notice><strong>Demo mode:</strong> Supabase env vars are not configured, so data persists in this browser&apos;s local storage only. Add Supabase credentials (see README) for real multi-device accounts. Stripe/Resend actions stay disabled until their keys are set.</Notice></div>}
        {children}
      </main>
    </div>
  </div>;
}
