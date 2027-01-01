"use client";
import { Business, Client, Invoice, invoiceTotals, money, paidFor, Payment, effectiveStatus, statusLabel } from "@/lib/types";
export default function InvoicePreview({ invoice, client, business, payments }: { invoice: Invoice; client?: Client; business: Business; payments: Payment[] }) {
  const t = invoiceTotals(invoice); const paid = paidFor(payments, invoice.id); const balance = t.total - paid; const st = effectiveStatus(invoice, payments);
  const themes = { modern: "border-t-8 border-brand", corporate: "border-t-8 border-ink", elegant: "border-t-8 border-amber-600 font-serif" } as const;
  const accent = { modern: "text-brand", corporate: "text-ink", elegant: "text-amber-700" } as const;
  return <div className={`print-area card ${themes[invoice.template]} max-w-3xl mx-auto`}>
    <div className="flex flex-wrap justify-between gap-4">
      <div>{business.logo ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={business.logo} alt="Business logo" className="h-14 mb-2 object-contain" /> : <p className={`text-2xl font-bold ${accent[invoice.template]}`}>{business.name || "Your Business"}</p>}
        <p className="text-sm text-slate-500 whitespace-pre-line">{[business.name, business.address, business.email, business.phone].filter(Boolean).join("\n")}</p></div>
      <div className="text-right"><h2 className="text-3xl font-bold tracking-tight">INVOICE</h2><p className="font-semibold">{invoice.number}</p><p className="text-sm text-slate-500">Issued {invoice.issueDate}<br />Due {invoice.dueDate}<br />Terms: {invoice.paymentTerms}</p><p className="badge bg-brand-light text-brand-dark mt-2">{statusLabel(st)}</p></div>
    </div>
    <div className="mt-8"><p className="text-xs uppercase tracking-wide text-slate-400">Bill to</p><p className="font-semibold">{client?.name || "Client"}</p><p className="text-sm text-slate-500 whitespace-pre-line">{[client?.company, client?.address, client?.email, client?.phone].filter(Boolean).join("\n")}</p></div>
    <div className="overflow-x-auto mt-6"><table><thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Disc.</th><th>Tax</th><th className="text-right">Amount</th></tr></thead>
      <tbody>{invoice.items.map(i => <tr key={i.id}><td><span className="font-medium">{i.name}</span>{i.description && <span className="block text-slate-500">{i.description}</span>}</td><td>{i.quantity}</td><td>{money(i.unitPrice, invoice.currency)}</td><td>{i.discount}%</td><td>{i.taxRate}%</td><td className="text-right">{money(i.quantity * i.unitPrice * (1 - i.discount / 100) * (1 + i.taxRate / 100), invoice.currency)}</td></tr>)}</tbody></table></div>
    <div className="ml-auto mt-6 w-full max-w-xs space-y-1 text-sm">
      <p className="flex justify-between"><span>Subtotal</span><span>{money(t.subtotal, invoice.currency)}</span></p>
      <p className="flex justify-between"><span>Discount</span><span>-{money(t.discount, invoice.currency)}</span></p>
      <p className="flex justify-between"><span>Tax</span><span>{money(t.tax, invoice.currency)}</span></p>
      <p className="flex justify-between border-t pt-2 text-base font-bold"><span>Total</span><span>{money(t.total, invoice.currency)}</span></p>
      <p className="flex justify-between"><span>Amount paid</span><span>{money(paid, invoice.currency)}</span></p>
      <p className="flex justify-between font-semibold"><span>Balance due</span><span>{money(balance, invoice.currency)}</span></p>
    </div>
    {business.paymentInstructions && <div className="mt-8 rounded-xl bg-slate-50 p-4 text-sm"><p className="font-semibold">Payment instructions</p><p className="text-slate-600 whitespace-pre-line">{business.paymentInstructions}</p></div>}
    {invoice.notes && <p className="mt-4 text-sm text-slate-500 whitespace-pre-line">{invoice.notes}</p>}
  </div>;
}
