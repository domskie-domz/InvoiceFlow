export type Plan = "free" | "starter" | "pro";
export type InvoiceStatus = "draft" | "sent" | "unpaid" | "partially_paid" | "paid" | "overdue" | "cancelled";
export type TemplateId = "modern" | "corporate" | "elegant";
export interface User { id: string; name: string; email: string; passwordHash: string; businessName: string; plan: Plan; createdAt: string; emailVerified: boolean; }
export interface Business { name: string; address: string; email: string; phone: string; logo?: string; currency: string; taxRate: number; invoicePrefix: string; paymentTerms: string; template: TemplateId; notes: string; paymentInstructions: string; }
export interface Client { id: string; ownerId: string; name: string; company: string; email: string; phone: string; address: string; notes: string; createdAt: string; }
export interface InvoiceItem { id: string; name: string; description: string; quantity: number; unitPrice: number; discount: number; taxRate: number; }
export interface Invoice { id: string; ownerId: string; clientId: string; number: string; issueDate: string; dueDate: string; currency: string; paymentTerms: string; status: InvoiceStatus; items: InvoiceItem[]; notes: string; template: TemplateId; createdAt: string; updatedAt: string; sentAt?: string; }
export interface Payment { id: string; ownerId: string; invoiceId: string; amount: number; date: string; method: "Cash" | "Bank transfer" | "PayPal" | "Stripe" | "Other"; reference: string; notes: string; verified: boolean; createdAt: string; }
export interface ReminderRule { id: string; ownerId: string; offsetDays: number; label: string; message: string; enabled: boolean; }
export interface ReminderLog { id: string; ownerId: string; invoiceId: string; ruleId: string; scheduledFor: string; sentAt?: string; status: "scheduled" | "sent" | "failed" | "skipped" | "paused"; detail: string; }
export interface AuditLog { id: string; ownerId: string; action: string; detail: string; createdAt: string; }
export interface DB { users: User[]; businesses: Record<string, Business>; clients: Client[]; invoices: Invoice[]; payments: Payment[]; reminders: ReminderRule[]; reminderLogs: ReminderLog[]; audit: AuditLog[]; counters: Record<string, number>; notifications: Record<string, { email: boolean; reminders: boolean; subscription: boolean }>; }
export const PLANS: Record<Plan, { name: string; price: number; invoiceLimit: number | null; clientLimit: number | null; features: string[] }> = {
  free: { name: "Free", price: 0, invoiceLimit: 5, clientLimit: 5, features: ["5 invoices/month", "5 saved clients", "Basic templates", "PDF downloads", "Basic payment tracking"] },
  starter: { name: "Starter", price: 5, invoiceLimit: null, clientLimit: null, features: ["Unlimited invoices & clients", "All standard templates", "Payment tracking", "Basic reports", "Email invoice delivery"] },
  pro: { name: "Pro", price: 12, invoiceLimit: null, clientLimit: null, features: ["Everything in Starter", "Automated reminders", "Custom branding", "Advanced reports", "Priority support"] },
};
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export const today = () => new Date().toISOString().slice(0, 10);
export function money(n: number, currency = "USD") { try { return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(n); } catch { return `${currency} ${n.toFixed(2)}`; } }
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export function invoiceTotals(inv: Pick<Invoice, "items">) {
  let subtotal = 0, discount = 0, tax = 0;
  for (const i of inv.items) { const line = i.quantity * i.unitPrice; const d = line * (i.discount / 100); subtotal += line; discount += d; tax += (line - d) * (i.taxRate / 100); }
  subtotal = round2(subtotal); discount = round2(discount); tax = round2(tax);
  return { subtotal, discount, tax, total: round2(subtotal - discount + tax) };
}
export function paidFor(payments: Payment[], invoiceId: string) { return payments.filter(p => p.invoiceId === invoiceId).reduce((s, p) => round2(s + p.amount), 0); }
export function effectiveStatus(inv: Invoice, payments: Payment[]): InvoiceStatus {
  if (inv.status === "draft" || inv.status === "cancelled") return inv.status;
  const { total } = invoiceTotals(inv); const paid = paidFor(payments, inv.id);
  if (paid >= total && total > 0) return "paid";
  if (inv.dueDate < today()) return "overdue";
  if (paid > 0) return "partially_paid";
  return inv.status === "sent" ? "sent" : "unpaid";
}
export const statusLabel = (s: InvoiceStatus) => ({ draft: "Draft", sent: "Sent", unpaid: "Unpaid", partially_paid: "Partially Paid", paid: "Paid", overdue: "Overdue", cancelled: "Cancelled" }[s]);
