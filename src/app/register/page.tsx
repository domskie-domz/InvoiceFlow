"use client";
import Link from "next/link"; import { useRouter } from "next/navigation"; import { useState } from "react";
import { AuthCard } from "@/components/auth"; import { Notice } from "@/components/ui"; import { useStore } from "@/lib/store";
export default function Register() { const { register } = useStore(); const router = useRouter(); const [f, setF] = useState({ name: "", business: "", email: "", pw: "", pw2: "" }); const [err, setErr] = useState("");
  const set = (k: string, v: string) => setF({ ...f, [k]: v });
  return <AuthCard title="Create your account"><form className="space-y-3" onSubmit={async e => { e.preventDefault();
    if (f.pw.length < 8) return setErr("Password must be at least 8 characters."); if (f.pw !== f.pw2) return setErr("Passwords do not match.");
    const r = await register(f.name, f.business, f.email, f.pw); if (r) setErr(r); else router.push("/onboarding"); }}>
    {err && <Notice tone="red">{err}</Notice>}
    <div><label className="label">Full name</label><input className="input" required value={f.name} onChange={e => set("name", e.target.value)} /></div>
    <div><label className="label">Business name (optional)</label><input className="input" value={f.business} onChange={e => set("business", e.target.value)} /></div>
    <div><label className="label">Email</label><input className="input" type="email" required value={f.email} onChange={e => set("email", e.target.value)} /></div>
    <div><label className="label">Password</label><input className="input" type="password" required value={f.pw} onChange={e => set("pw", e.target.value)} /></div>
    <div><label className="label">Confirm password</label><input className="input" type="password" required value={f.pw2} onChange={e => set("pw2", e.target.value)} /></div>
    <button className="btn w-full">Create account</button>
    <p className="text-sm text-center">Already registered? <Link href="/login" className="text-brand font-semibold">Log in</Link></p></form></AuthCard>; }
