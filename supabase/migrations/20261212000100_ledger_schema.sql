begin;

create schema ledger_private;
revoke all on schema ledger_private from public, anon, authenticated;

create type public.workspace_role as enum ('business_owner', 'manager', 'accountant', 'staff', 'viewer');
create type public.record_visibility as enum ('shared', 'private');
create type public.loan_direction as enum ('given', 'taken');
create type public.loan_status as enum ('active', 'settled', 'cancelled');
create type public.interest_period as enum ('daily', 'monthly', 'yearly');
create type public.interest_method as enum ('simple', 'compound');
create type public.payment_method as enum ('cash', 'upi', 'bank_transfer', 'cheque', 'other');
create type public.transaction_kind as enum (
  'money_given', 'money_taken', 'repayment_received', 'repayment_paid',
  'interest_accrual', 'adjustment', 'settlement', 'reversal'
);

create domain public.ledger_amount as numeric(18,2)
  check (value >= 0 and value < 'Infinity'::numeric);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (length(btrim(display_name)) between 1 and 150),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 150),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  user_id uuid not null references public.profiles(id),
  role public.workspace_role not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);
create index workspace_members_user_idx on public.workspace_members (user_id, workspace_id) where revoked_at is null;

create table public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  email text not null check (email = lower(btrim(email)) and position('@' in email) > 1),
  role public.workspace_role not null check (role <> 'business_owner'),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  invited_by uuid not null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (workspace_id, invited_by) references public.workspace_members(workspace_id, user_id),
  check (expires_at > created_at),
  check (accepted_at is null or revoked_at is null)
);
create index workspace_invitations_email_idx on public.workspace_invitations (workspace_id, email, expires_at);

create table public.workspace_settings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null unique references public.workspaces(id),
  timezone text not null default 'Asia/Kolkata' check (length(btrim(timezone)) > 0),
  currency text not null default 'INR' check (currency = 'INR'),
  contact_details text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  created_by uuid not null,
  name text not null check (length(btrim(name)) between 1 and 150),
  mobile text not null check (length(btrim(mobile)) between 1 and 30),
  address text not null default '',
  notes text not null default '',
  visibility public.record_visibility not null default 'shared',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, created_by) references public.workspace_members(workspace_id, user_id)
);
create index customers_search_idx on public.customers (workspace_id, lower(name)) where archived_at is null;

create table public.loans (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  customer_id uuid not null,
  created_by uuid not null,
  direction public.loan_direction not null,
  principal public.ledger_amount not null check (principal > 0),
  start_date date not null,
  due_date date not null check (due_date >= start_date),
  status public.loan_status not null default 'active',
  visibility public.record_visibility not null default 'shared',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, customer_id) references public.customers(workspace_id, id),
  foreign key (workspace_id, created_by) references public.workspace_members(workspace_id, user_id)
);
create index loans_customer_idx on public.loans (workspace_id, customer_id);
create index loans_due_idx on public.loans (workspace_id, due_date) where status = 'active';

create table public.loan_terms (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  loan_id uuid not null,
  version integer not null check (version > 0),
  effective_on date not null,
  rate numeric(12,6) not null check (rate >= 0 and rate < 'Infinity'::numeric),
  period public.interest_period not null,
  method public.interest_method not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, loan_id, version),
  unique (workspace_id, loan_id, effective_on),
  unique (workspace_id, loan_id, id),
  foreign key (workspace_id, loan_id) references public.loans(workspace_id, id)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  loan_id uuid not null,
  created_by uuid not null,
  kind public.transaction_kind not null,
  amount public.ledger_amount not null check (amount > 0),
  effective_on date not null,
  method public.payment_method,
  reference text,
  idempotency_key uuid not null,
  reverses_id uuid,
  visibility public.record_visibility not null default 'shared',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, loan_id, id),
  unique (workspace_id, idempotency_key),
  unique (workspace_id, reverses_id),
  foreign key (workspace_id, loan_id) references public.loans(workspace_id, id),
  foreign key (workspace_id, created_by) references public.workspace_members(workspace_id, user_id),
  foreign key (workspace_id, loan_id, reverses_id) references public.transactions(workspace_id, loan_id, id),
  check ((kind = 'reversal') = (reverses_id is not null)),
  check (reverses_id is null or reverses_id <> id)
);
create index transactions_loan_date_idx on public.transactions (workspace_id, loan_id, effective_on, created_at, id);
create index transactions_workspace_date_idx on public.transactions (workspace_id, effective_on desc, id);

create table public.payment_allocations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  loan_id uuid not null,
  transaction_id uuid not null,
  component text not null check (component in ('principal', 'interest')),
  amount public.ledger_amount not null check (amount > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, loan_id, transaction_id, component),
  foreign key (workspace_id, loan_id, transaction_id) references public.transactions(workspace_id, loan_id, id)
);

create table public.interest_accruals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  loan_id uuid not null,
  term_id uuid not null,
  transaction_id uuid,
  period_start date not null,
  period_end date not null check (period_end > period_start),
  amount public.ledger_amount not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, loan_id, period_start, period_end),
  unique (workspace_id, loan_id, transaction_id),
  foreign key (workspace_id, loan_id, term_id) references public.loan_terms(workspace_id, loan_id, id),
  foreign key (workspace_id, loan_id, transaction_id) references public.transactions(workspace_id, loan_id, id)
);

create table public.repayment_schedules (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  loan_id uuid not null,
  installment_no integer not null check (installment_no > 0),
  due_on date not null,
  principal_due public.ledger_amount not null default 0,
  interest_due public.ledger_amount not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, loan_id, installment_no),
  foreign key (workspace_id, loan_id) references public.loans(workspace_id, id),
  check (principal_due + interest_due > 0)
);
create index repayment_schedules_due_idx on public.repayment_schedules (workspace_id, due_on);

create table public.fund_allocations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  source_loan_id uuid not null,
  destination_loan_id uuid not null,
  amount public.ledger_amount not null check (amount > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, source_loan_id, destination_loan_id),
  check (source_loan_id <> destination_loan_id),
  foreign key (workspace_id, source_loan_id) references public.loans(workspace_id, id),
  foreign key (workspace_id, destination_loan_id) references public.loans(workspace_id, id)
);
create index fund_allocations_destination_idx on public.fund_allocations (workspace_id, destination_loan_id);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  user_id uuid not null,
  loan_id uuid,
  title text not null check (length(btrim(title)) between 1 and 200),
  next_run_at timestamptz not null,
  recurrence_rule text,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, user_id, id),
  foreign key (workspace_id, user_id) references public.workspace_members(workspace_id, user_id),
  foreign key (workspace_id, loan_id) references public.loans(workspace_id, id)
);
create index reminders_due_idx on public.reminders (next_run_at) where enabled;

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  user_id uuid not null,
  reminder_id uuid,
  dedupe_key text not null check (length(btrim(dedupe_key)) > 0),
  title text not null,
  body text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, user_id, dedupe_key),
  foreign key (workspace_id, user_id) references public.workspace_members(workspace_id, user_id),
  foreign key (workspace_id, user_id, reminder_id) references public.reminders(workspace_id, user_id, id)
);
create index notifications_inbox_idx on public.notifications (workspace_id, user_id, created_at desc);

create table public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  user_id uuid not null,
  in_app_enabled boolean not null default true,
  push_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, user_id),
  foreign key (workspace_id, user_id) references public.workspace_members(workspace_id, user_id)
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  endpoint text not null unique check (endpoint like 'https://%'),
  p256dh text not null check (length(p256dh) > 0),
  auth_secret text not null check (length(auth_secret) > 0),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id) where revoked_at is null;

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  customer_id uuid,
  created_by uuid not null,
  file_name text not null check (length(btrim(file_name)) between 1 and 255),
  media_type text not null,
  byte_size bigint not null check (byte_size > 0),
  object_path text not null unique check (split_part(object_path, '/', 1) = workspace_id::text),
  visibility public.record_visibility not null default 'private',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (workspace_id, customer_id) references public.customers(workspace_id, id),
  foreign key (workspace_id, created_by) references public.workspace_members(workspace_id, user_id)
);
create index documents_customer_idx on public.documents (workspace_id, customer_id);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id),
  actor_id uuid,
  action text not null check (length(btrim(action)) > 0),
  entity_type text not null check (length(btrim(entity_type)) > 0),
  entity_id uuid,
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (workspace_id, actor_id) references public.workspace_members(workspace_id, user_id)
);
create index audit_logs_workspace_date_idx on public.audit_logs (workspace_id, created_at desc);

create function ledger_private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = pg_catalog.statement_timestamp();
  return new;
end;
$$;
revoke all on function ledger_private.touch_updated_at() from public, anon, authenticated;

-- Apply access defaults and timestamp handling to every table before exposure.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'workspaces', 'workspace_members', 'workspace_invitations', 'workspace_settings',
    'customers', 'loans', 'loan_terms', 'transactions', 'payment_allocations', 'interest_accruals',
    'repayment_schedules', 'fund_allocations', 'reminders', 'notifications', 'notification_preferences',
    'push_subscriptions', 'documents', 'audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on table public.%I from public, anon, authenticated', table_name);
    execute format('create trigger touch_updated_at before update on public.%I for each row execute function ledger_private.touch_updated_at()', table_name);
  end loop;
end;
$$;

commit;
