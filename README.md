# InvoiceFlow

**Create invoices. Track payments. Get paid faster.**
Invoice creation, client management, payment tracking and automated payment reminders for freelancers, contractors, agencies and small businesses — a focused, affordable alternative to bloated invoicing subscriptions.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-15-black.svg)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue.svg)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-green.svg)](https://supabase.com)
[![Stripe](https://img.shields.io/badge/Stripe-Checkout%20%2B%20Portal-purple.svg)](https://stripe.com)
[![CI](https://github.com/domskie-domz/InvoiceFlow/actions/workflows/ci.yml/badge.svg)](https://github.com/domskie-domz/InvoiceFlow/actions)

## Why InvoiceFlow?

Freelancers don't need a $30/month accounting suite to send an invoice and get reminded to chase payment. InvoiceFlow does the core loop well:

**Invoice → track → remind → get paid** — with honest demo mode, real Stripe/Supabase/Resend wiring, and pricing plans (Free / Starter $5 / Pro $12) that don't punish small earners.

## Highlights

- 🧾 Invoices with line items, discount/tax math, 3 PDF templates, unique numbering
- 👥 Client management with history, outstanding and received totals
- 💸 Full + partial payment tracking (manual payments labelled unverified; Stripe verified via webhook)
- ⏰ Automated payment reminders (−3d / due / +3d / +7d + custom) via Resend + cron
- 📊 Reports: received vs invoiced, outstanding/overdue, CSV export
- 🔐 Supabase schema with row-level security, plan-limit triggers, server-side totals
- 🧪 Unit tests, typecheck, lint and CI on every push

> **Status:** working app in clearly-labelled demo mode (localStorage) with production routes ready. Wiring every screen to Supabase tables is the remaining step before multi-device launch — see the honesty note below. No fake metrics, no pretend integrations.

## Related project

- [ClipProof](https://github.com/domskie-domz/ClipProof) — proof & payout tracking for clippers/creators, by the same author.
- [ShadePath](https://github.com/domskie-domz/ShadePath) — shaded walking routes with Gemini heat-safety explanations.

## Run locally (demo mode — no credentials needed)

```bash
cd InvoiceFlow
npm install
npm run dev        # http://localhost:3000
```

Without env vars the app runs in **clearly-labelled demo mode**: accounts/data persist in browser `localStorage`, plan simulation is local-only, and Stripe/Resend endpoints return `503 not configured` instead of pretending to work. Use **“Try demo data”** on the landing/login page for sample records (labelled demo).

Other scripts: `npm run build`, `npm run start`, `npm run lint`, `npm run typecheck`, `npm test`.

## What's implemented

- **Landing**: nav, hero + illustrative dashboard preview, problem/solution, features, how-it-works, pricing (Free / Starter $5 / Pro $12), clearly-marked demo testimonials, FAQ, footer.
- **Auth UI**: register (name/business/email/password+confirm, duplicate-email check, min-8 password), login (remember-me), forgot-password, protected app routes, logout. Demo auth is local; production path is Supabase Auth (email verification + reset via `getSupabase()`).
- **Dashboard**: revenue received / outstanding / overdue / total cards from real records, monthly revenue chart (Recharts), recent invoices/payments, upcoming deadlines, quick actions.
- **Invoices**: create/edit/duplicate/cancel/delete (delete blocked when payments exist), drafts, unique `INV-YYYY-0001` numbering (never reused per account), multi line-items with qty/price/discount%/tax%, automatic subtotal/discount/tax/total/balance, search/filter/pagination.
- **Templates/PDF**: Modern Minimal, Professional Corporate, Elegant Business; live preview; **Download PDF** uses print stylesheet (Save as PDF) — print-friendly, currency-formatted.
- **Clients**: CRUD, search, delete protection when invoices linked, profile with history/outstanding/received.
- **Payments**: full + partial, methods (Cash/Bank/PayPal/Stripe/Other), reference/notes, balance recalculation, history/audit. Manual payments are labelled **not externally verified**; Stripe payments only count as verified via webhook events.
- **Reminders**: rules −3d / due date / +3d / +7d + custom offsets, editable messages with placeholders, pause per rule, manual send, history log, duplicate prevention, paid invoices excluded. Automated sending = Pro + Resend + cron endpoint.
- **Reports**: 7/30/90d, this-year, custom range; received vs invoiced kept separate; outstanding/overdue; paid/unpaid; average; most-active clients; monthly chart; CSV export.
- **Subscription**: plan cards, usage vs limits, backend enforcement structure (app checks + Postgres triggers), Stripe Checkout/Portal/webhook routes, demo plan simulation.
- **Settings**: profile, business, logo upload (validated type/size), currency/tax/prefix/terms/template/notes/payment instructions, notification toggles, security + account deletion, audit log.
- **Onboarding**: 6-step guided flow with progress + skips.
- **Legal/support**: Privacy, Terms, Cookies, Refund, Contact, Help — all marked *legal review required before launch*.

## Production configuration (credentials you must provide)

Copy `.env.example` → `.env.local` and fill:

| Service | Vars | Setup |
|---|---|---|
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Create project → run `supabase/migrations/0001_init.sql` (tables, indexes, RLS owner-only policies, plan-limit triggers, server total function) → enable Email auth + verification in Auth settings. |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO` | Create products Starter $5/mo + Pro $12/mo (recurring prices), enable Customer Portal, add webhook endpoint `/api/stripe/webhook` (events: `customer.subscription.*`, `invoice.payment_failed`). |
| Resend | `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Verify sending domain (SPF/DKIM), then set from-address on that domain. |
| Cron | `CRON_SECRET` | Schedule `POST /api/reminders/run` daily with `Authorization: Bearer $CRON_SECRET` (e.g. Vercel Cron). |
| App | `NEXT_PUBLIC_APP_URL` | Public origin, used for Stripe redirect URLs. |

Secret keys are server-only (API routes); never prefix secrets with `NEXT_PUBLIC_`. Webhook signatures are verified; sensitive endpoints are rate-limited; totals are recalculated server-side in SQL (`invoice_total`) and in app logic — client totals are never trusted.

> Honesty note: with credentials present, Checkout/Portal/email/reminder-cron/webhook routes execute against the real providers. The UI data layer in this build persists to localStorage in demo mode; wiring every screen to Supabase tables (replacing the store adapter in `src/lib/store.tsx`) is the remaining production step before multi-device launch — schema, RLS and server routes are ready for it. Do not market multi-device sync until that adapter is switched and tested against a real Supabase project.

## Deployment (Vercel + Supabase)

1. Push repo, import into Vercel, set all env vars above (Production).
2. Supabase: run migration, set Auth site URL + redirect URLs to your Vercel domain.
3. Stripe: switch to live keys/prices, point webhook to `https://<domain>/api/stripe/webhook`, enable Customer Portal.
4. Resend: verify domain DNS.
5. Vercel Cron: daily `POST /api/reminders/run` with the `CRON_SECRET` bearer header.
6. Legal review of `/privacy`, `/terms`, `/cookies`, `/refund`; replace support email in `/contact`.

## Project structure

```
src/app/            landing, auth, dashboard, invoices, clients, payments,
                    reports, reminders, subscription, settings, onboarding, legal, api/
src/components/     shell (sidebar/topbar), ui, invoice form, 3-template preview, auth/legal
src/lib/            types+calculations, store (demo persistence), supabase client, server helpers
supabase/migrations/0001_init.sql   schema + RLS + plan-limit triggers
.env.example        every required variable, documented
```

## License

MIT — see [LICENSE](LICENSE). Contributions welcome, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Status update (2027-01-02)
Demo-mode app + Supabase schema/RLS ready; CI green. Next: Dominic completes Stripe signup/verification, then Resend + Vercel setup, then swap UI data layer from localStorage demo store to Supabase tables before multi-device launch.
