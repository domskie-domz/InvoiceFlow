"use client";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { DB, User, Business, Plan, PLANS, uid, today } from "./types";
const KEY = "invoiceflow-db-v1"; const SESSION = "invoiceflow-session-v1";
export const supabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const emptyDB = (): DB => ({ users: [], businesses: {}, clients: [], invoices: [], payments: [], reminders: [], reminderLogs: [], audit: [], counters: {}, notifications: {} });
export const defaultBusiness = (name = "", email = ""): Business => ({ name, address: "", email, phone: "", currency: "USD", taxRate: 0, invoicePrefix: "INV", paymentTerms: "Net 14", template: "modern", notes: "Thank you for your business.", paymentInstructions: "Please pay by bank transfer using the invoice number as reference." });
async function hash(pw: string) { const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("invoiceflow-demo:" + pw)); return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join(""); }
interface Ctx { db: DB; user: User | null; business: Business | null; ready: boolean; mode: "supabase" | "demo";
  register: (name: string, businessName: string, email: string, pw: string) => Promise<string | null>;
  login: (email: string, pw: string, remember: boolean) => Promise<string | null>;
  demoLogin: () => Promise<void>; logout: () => void; update: (fn: (db: DB) => DB) => void;
  audit: (action: string, detail: string) => void; checkLimit: (kind: "invoice" | "client") => string | null;
  nextInvoiceNumber: () => string; setPlan: (p: Plan) => void; deleteAccount: () => void; }
const C = createContext<Ctx | null>(null);
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DB>(emptyDB); const [userId, setUserId] = useState<string | null>(null); const [ready, setReady] = useState(false);
  useEffect(() => { try { const raw = localStorage.getItem(KEY); if (raw) setDb({ ...emptyDB(), ...JSON.parse(raw) }); setUserId(localStorage.getItem(SESSION) || sessionStorage.getItem(SESSION)); } catch {} setReady(true); }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(db)); }, [db, ready]);
  const user = db.users.find(u => u.id === userId) || null;
  const business = user ? db.businesses[user.id] || defaultBusiness(user.businessName, user.email) : null;
  const update = (fn: (db: DB) => DB) => setDb(prev => fn(structuredClone(prev)));
  const audit = (action: string, detail: string) => { if (user) update(d => { d.audit.unshift({ id: uid(), ownerId: user.id, action, detail, createdAt: new Date().toISOString() }); return d; }); };
  const seedReminders = (d: DB, ownerId: string) => { const defs: [number, string, string][] = [[-3, "3 days before due", "Your invoice {number} is due in 3 days. Amount due: {balance}."], [0, "On due date", "Your invoice {number} is due today. Amount due: {balance}."], [3, "3 days overdue", "Our records indicate invoice {number} remains unpaid. Balance: {balance}."], [7, "7 days overdue", "Friendly follow-up regarding outstanding invoice {number}. Balance: {balance}."]];
    defs.forEach(([offsetDays, label, message]) => d.reminders.push({ id: uid(), ownerId, offsetDays, label, message, enabled: true })); };
  const register: Ctx["register"] = async (name, businessName, email, pw) => {
    if (db.users.some(u => u.email.toLowerCase() === email.toLowerCase())) return "An account with this email already exists.";
    const u: User = { id: uid(), name, email, passwordHash: await hash(pw), businessName, plan: "free", createdAt: new Date().toISOString(), emailVerified: !supabaseConfigured };
    update(d => { d.users.push(u); d.businesses[u.id] = defaultBusiness(businessName, email); d.notifications[u.id] = { email: true, reminders: true, subscription: true }; seedReminders(d, u.id); d.audit.unshift({ id: uid(), ownerId: u.id, action: "register", detail: email, createdAt: new Date().toISOString() }); return d; });
    localStorage.setItem(SESSION, u.id); setUserId(u.id); return null;
  };
  const login: Ctx["login"] = async (email, pw, remember) => {
    const u = db.users.find(x => x.email.toLowerCase() === email.toLowerCase());
    if (!u || u.passwordHash !== await hash(pw)) return "Invalid email or password.";
    (remember ? localStorage : sessionStorage).setItem(SESSION, u.id); setUserId(u.id); return null;
  };
  const demoLogin = async () => {
    let u = db.users.find(x => x.email === "demo@invoiceflow.local");
    if (!u) { const err = await register("Demo Freelancer", "Demo Studio", "demo@invoiceflow.local", "demo-password"); if (err) return; u = { id: "", name: "", email: "", passwordHash: "", businessName: "", plan: "pro", createdAt: "", emailVerified: true }; 
      // seed after register via functional update reading latest from localStorage next tick
      setTimeout(() => { const raw = localStorage.getItem(KEY); if (!raw) return; const d: DB = JSON.parse(raw); const du = d.users.find(x => x.email === "demo@invoiceflow.local"); if (!du || d.invoices.some(i => i.ownerId === du.id)) return; du.plan = "pro";
        const c1 = uid(), c2 = uid(); d.clients.push({ id: c1, ownerId: du.id, name: "Alex Rivera", company: "Rivera Media", email: "alex@example.com", phone: "", address: "Austin, TX", notes: "Demo client", createdAt: today() }, { id: c2, ownerId: du.id, name: "Jamie Chen", company: "Chen Consulting", email: "jamie@example.com", phone: "", address: "Seattle, WA", notes: "Demo client", createdAt: today() });
        const mk = (n: number, clientId: string, due: string, status: "paid" | "unpaid" | "overdue", price: number) => ({ id: uid(), ownerId: du.id, clientId, number: `INV-${new Date().getFullYear()}-${String(n).padStart(4, "0")}`, issueDate: today(), dueDate: due, currency: "USD", paymentTerms: "Net 14", status, items: [{ id: uid(), name: "Design services", description: "Demo line item", quantity: 1, unitPrice: price, discount: 0, taxRate: 0 }], notes: "Demo data — clearly sample records.", template: "modern" as const, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
        const i1 = mk(1, c1, today(), "paid", 1200), i2 = mk(2, c2, new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10), "unpaid", 850), i3 = mk(3, c1, new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 10), "overdue", 640);
        d.invoices.push(i1, i2, i3); d.payments.push({ id: uid(), ownerId: du.id, invoiceId: i1.id, amount: 1200, date: today(), method: "Bank transfer", reference: "DEMO-001", notes: "Demo payment", verified: false, createdAt: new Date().toISOString() });
        d.counters[du.id] = 3; localStorage.setItem(KEY, JSON.stringify(d)); setDb(d); }, 50); return; }
    localStorage.setItem(SESSION, u.id); setUserId(u.id);
  };
  const value = useMemo<Ctx>(() => ({ db, user, business, ready, mode: supabaseConfigured ? "supabase" : "demo", register, login, demoLogin,
    logout: () => { localStorage.removeItem(SESSION); sessionStorage.removeItem(SESSION); setUserId(null); }, update, audit,
    checkLimit: (kind) => { if (!user) return "Not signed in."; const plan = PLANS[user.plan];
      if (kind === "client" && plan.clientLimit !== null && db.clients.filter(c => c.ownerId === user.id).length >= plan.clientLimit) return `Free plan allows ${plan.clientLimit} clients. Upgrade to Starter for unlimited clients.`;
      if (kind === "invoice" && plan.invoiceLimit !== null) { const m = today().slice(0, 7); if (db.invoices.filter(i => i.ownerId === user.id && i.createdAt.startsWith(m)).length >= plan.invoiceLimit) return `Free plan allows ${plan.invoiceLimit} invoices/month. Upgrade to Starter for unlimited invoices.`; }
      return null; },
    nextInvoiceNumber: () => { if (!user || !business) return "INV-0001"; const n = (db.counters[user.id] || 0) + 1; return `${business.invoicePrefix}-${new Date().getFullYear()}-${String(n).padStart(4, "0")}`; },
    setPlan: (p) => { if (user) update(d => { const u = d.users.find(x => x.id === user.id); if (u) u.plan = p; return d; }); },
    deleteAccount: () => { if (!user) return; update(d => { d.users = d.users.filter(u => u.id !== user.id); delete d.businesses[user.id]; d.clients = d.clients.filter(c => c.ownerId !== user.id); d.invoices = d.invoices.filter(i => i.ownerId !== user.id); d.payments = d.payments.filter(p => p.ownerId !== user.id); return d; }); localStorage.removeItem(SESSION); setUserId(null); },
  }), [db, user, business, ready]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
export function useStore() { const c = useContext(C); if (!c) throw new Error("useStore outside provider"); return c; }
export function useOwned() { const s = useStore(); const id = s.user?.id || "";
  return { ...s, clients: s.db.clients.filter(c => c.ownerId === id), invoices: s.db.invoices.filter(i => i.ownerId === id), payments: s.db.payments.filter(p => p.ownerId === id), reminders: s.db.reminders.filter(r => r.ownerId === id), reminderLogs: s.db.reminderLogs.filter(r => r.ownerId === id), auditLogs: s.db.audit.filter(a => a.ownerId === id) }; }
