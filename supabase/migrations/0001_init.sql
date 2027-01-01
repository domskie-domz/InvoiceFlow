-- InvoiceFlow schema. Run in Supabase SQL editor or `supabase db push`.
create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null, email text not null unique, avatar_url text,
  plan text not null default 'free' check (plan in ('free','starter','pro')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.businesses (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null unique references public.profiles(id) on delete cascade,
  name text not null default '', address text default '', email text default '', phone text default '', logo_url text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.business_settings (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  currency text not null default 'USD', tax_rate numeric not null default 0 check (tax_rate >= 0),
  invoice_prefix text not null default 'INV', payment_terms text not null default 'Net 14',
  template text not null default 'modern' check (template in ('modern','corporate','elegant')),
  notes text default '', payment_instructions text default '', invoice_counter int not null default 0);
create table public.clients (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null, company text default '', email text not null, phone text default '', address text default '', notes text default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.invoices (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete restrict,
  number text not null, issue_date date not null, due_date date not null check (due_date >= issue_date),
  currency text not null default 'USD', payment_terms text default 'Net 14',
  status text not null default 'draft' check (status in ('draft','sent','unpaid','partially_paid','paid','overdue','cancelled')),
  template text not null default 'modern' check (template in ('modern','corporate','elegant')), notes text default '', sent_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (owner_id, number));
create table public.invoice_items (
  id uuid primary key default gen_random_uuid(), invoice_id uuid not null references public.invoices(id) on delete cascade,
  name text not null, description text default '', quantity numeric not null check (quantity > 0),
  unit_price numeric not null check (unit_price >= 0), discount numeric not null default 0 check (discount between 0 and 100),
  tax_rate numeric not null default 0 check (tax_rate >= 0));
create table public.payments (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete restrict,
  amount numeric not null check (amount > 0), date date not null,
  method text not null check (method in ('Cash','Bank transfer','PayPal','Stripe','Other')),
  reference text default '', notes text default '', verified boolean not null default false,
  created_at timestamptz not null default now());
create table public.reminders (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id) on delete cascade,
  offset_days int not null, label text not null, message text not null, enabled boolean not null default true,
  created_at timestamptz not null default now());
create table public.reminder_logs (
  id uuid primary key default gen_random_uuid(), owner_id uuid references public.profiles(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade, rule_id uuid references public.reminders(id) on delete set null,
  scheduled_for date not null, sent_at timestamptz,
  status text not null check (status in ('scheduled','sent','failed','skipped','paused')), detail text default '',
  created_at timestamptz not null default now(), unique (invoice_id, rule_id));
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(), owner_id uuid references public.profiles(id) on delete cascade,
  stripe_customer_id text, stripe_subscription_id text unique,
  plan text not null default 'free' check (plan in ('free','starter','pro')),
  status text not null default 'inactive', current_period_end timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.notification_preferences (
  owner_id uuid primary key references public.profiles(id) on delete cascade,
  email boolean not null default true, reminders boolean not null default true, subscription boolean not null default true);
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(), owner_id uuid references public.profiles(id) on delete set null,
  action text not null, detail text default '', created_at timestamptz not null default now());

create index idx_clients_owner on public.clients(owner_id);
create index idx_invoices_owner_status on public.invoices(owner_id, status);
create index idx_invoices_due on public.invoices(due_date);
create index idx_items_invoice on public.invoice_items(invoice_id);
create index idx_payments_invoice on public.payments(invoice_id);
create index idx_reminder_logs_invoice on public.reminder_logs(invoice_id);

-- Server-side total recalculation helper (never trust client totals)
create or replace function public.invoice_total(p_invoice uuid) returns numeric language sql stable as $$
  select coalesce(sum(quantity*unit_price*(1-discount/100)*(1+tax_rate/100)),0) from public.invoice_items where invoice_id=p_invoice $$;

-- Backend plan-limit enforcement (free: 5 clients, 5 invoices/month)
create or replace function public.enforce_plan_limits() returns trigger language plpgsql security definer as $$
declare v_plan text; v_count int;
begin
  select plan into v_plan from public.profiles where id = new.owner_id;
  if v_plan = 'free' then
    if tg_table_name = 'clients' then
      select count(*) into v_count from public.clients where owner_id = new.owner_id;
      if v_count >= 5 then raise exception 'Free plan client limit (5) reached. Upgrade to Starter.'; end if;
    elsif tg_table_name = 'invoices' then
      select count(*) into v_count from public.invoices where owner_id = new.owner_id and created_at >= date_trunc('month', now());
      if v_count >= 5 then raise exception 'Free plan invoice limit (5/month) reached. Upgrade to Starter.'; end if;
    end if;
  end if;
  return new;
end $$;
create trigger trg_client_limit before insert on public.clients for each row execute function public.enforce_plan_limits();
create trigger trg_invoice_limit before insert on public.invoices for each row execute function public.enforce_plan_limits();

-- Row Level Security: owners only
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.business_settings enable row level security;
alter table public.clients enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.payments enable row level security;
alter table public.reminders enable row level security;
alter table public.reminder_logs enable row level security;
alter table public.subscriptions enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.audit_logs enable row level security;

create policy own_profile on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy own_business on public.businesses for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy own_settings on public.business_settings for all
  using (business_id in (select id from public.businesses where owner_id = auth.uid()))
  with check (business_id in (select id from public.businesses where owner_id = auth.uid()));
create policy own_clients on public.clients for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy own_invoices on public.invoices for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy own_items on public.invoice_items for all
  using (invoice_id in (select id from public.invoices where owner_id = auth.uid()))
  with check (invoice_id in (select id from public.invoices where owner_id = auth.uid()));
create policy own_payments on public.payments for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy own_reminders on public.reminders for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy own_reminder_logs on public.reminder_logs for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy own_subscriptions on public.subscriptions for select using (owner_id = auth.uid());
create policy own_notifications on public.notification_preferences for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy own_audit on public.audit_logs for select using (owner_id = auth.uid());
