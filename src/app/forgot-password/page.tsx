"use client";
import { useState } from "react"; import { AuthCard } from "@/components/auth"; import { Notice } from "@/components/ui"; import { supabaseConfigured } from "@/lib/store"; import { getSupabase } from "@/lib/supabase";
export default function Forgot() { const [email, setEmail] = useState(""); const [msg, setMsg] = useState("");
  return <AuthCard title="Reset password"><form className="space-y-3" onSubmit={async e => { e.preventDefault();
    if (!supabaseConfigured) return setMsg("Demo mode has no email service — password reset requires Supabase Auth configuration (see README). Your demo data stays in this browser.");
    const sb = getSupabase(); const { error } = await sb!.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/login` });
    setMsg(error ? error.message : "If an account exists for that email, a reset link has been sent."); }}>
    {msg && <Notice tone="blue">{msg}</Notice>}
    <div><label className="label">Email</label><input className="input" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
    <button className="btn w-full">Send reset link</button></form></AuthCard>; }
