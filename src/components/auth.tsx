"use client";
import Link from "next/link"; import { Logo, Notice } from "./ui"; import { supabaseConfigured } from "@/lib/store";
export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return <main className="grid min-h-screen place-items-center p-4"><div className="w-full max-w-md space-y-4"><div className="flex justify-center"><Logo /></div>
    <div className="card"><h1 className="text-xl font-bold mb-4">{title}</h1>{children}</div>
    {!supabaseConfigured && <Notice>Demo mode: accounts are stored only in this browser. Configure Supabase (README) for real email verification, password reset and multi-device login.</Notice>}
    <p className="text-center text-sm text-slate-500"><Link href="/" className="text-brand font-medium">← Back to home</Link></p></div></main>;
}
