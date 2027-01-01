"use client";
import Link from "next/link"; import { useRouter } from "next/navigation"; import { useState } from "react";
import { AuthCard } from "@/components/auth"; import { Notice } from "@/components/ui"; import { useStore } from "@/lib/store";
export default function Login() { const { login, demoLogin } = useStore(); const router = useRouter(); const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [remember, setRemember] = useState(true); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  return <AuthCard title="Welcome back"><form className="space-y-3" onSubmit={async e => { e.preventDefault(); setBusy(true); const r = await login(email, pw, remember); setBusy(false); if (r) setErr(r); else router.push("/dashboard"); }}>
    {err && <Notice tone="red">{err}</Notice>}
    <div><label className="label" htmlFor="email">Email</label><input id="email" className="input" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
    <div><label className="label" htmlFor="pw">Password</label><input id="pw" className="input" type="password" required value={pw} onChange={e => setPw(e.target.value)} /></div>
    <div className="flex justify-between text-sm"><label className="flex gap-2"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /> Remember me</label><Link href="/forgot-password" className="text-brand font-medium">Forgot password?</Link></div>
    <button className="btn w-full" disabled={busy}>{busy ? "Signing in…" : "Log in"}</button>
    <button type="button" className="btn-ghost w-full" onClick={async () => { await demoLogin(); router.push("/dashboard"); }}>Explore with demo data</button>
    <p className="text-sm text-center">No account? <Link href="/register" className="text-brand font-semibold">Register</Link></p></form></AuthCard>; }
