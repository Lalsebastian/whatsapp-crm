-- Order message templates, quotations and the outbound message log.
-- Run after 202610050001_property_service_area.sql. Safe to run more than once.
--
-- The CRM fills a message template from an order and the agent opens it in
-- WhatsApp (wa.me) or copies it; nothing is sent by the database. Template
-- defaults live in the frontend code (src/lib/messageTemplates/catalog.js);
-- crm_message_templates only stores owner edits and custom templates.
--
-- Authentication is intentionally deferred. The temporary anon policies below
-- keep the console usable with the publishable key, exactly like
-- 202609300003_crm_control_centre.sql. Replace them with authenticated
-- owner/agent policies before this CRM is internet-facing: template content is
-- sent to customers, so open write access is a phishing risk.

create extension if not exists pgcrypto;

-- ── Pricing and rate charts on services ─────────────────────────────────────
alter table public.services add column if not exists pricing_type text not null default 'fixed'
  check (pricing_type in ('fixed', 'quotation'));
alter table public.services add column if not exists visit_charge numeric
  check (visit_charge is null or visit_charge >= 0);
alter table public.services add column if not exists rate_chart_url text
  check (rate_chart_url is null or rate_chart_url ~* '^https?://');
alter table public.services add column if not exists rate_summary text
  check (rate_summary is null or char_length(rate_summary) <= 600);

-- Per-order override. Null means "follow the service".
alter table public.bookings add column if not exists pricing_type text
  check (pricing_type is null or pricing_type in ('fixed', 'quotation'));

-- Partner (technician) message language. The technicians table comes from the
-- optional field-operations migration, so the column is added only when it
-- exists.
do $$
begin
  if to_regclass('public.technicians') is not null then
    alter table public.technicians add column if not exists preferred_language text not null default 'en'
      check (preferred_language in ('en', 'ml', 'hi'));
  end if;
end
$$;

-- ── Template overrides and custom templates ─────────────────────────────────
create table if not exists public.crm_message_templates (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9][a-z0-9_.]{1,63}$'),
  is_custom boolean not null default false,
  audience text check (audience is null or audience in ('customer', 'partner')),
  stage text,
  title text,
  description text,
  -- { "en": "...", "ml": "...", "hi": "..." }. An empty language means "use the
  -- built-in default" for system templates.
  body jsonb not null default '{}'::jsonb check (jsonb_typeof(body) = 'object'),
  inputs jsonb check (inputs is null or jsonb_typeof(inputs) = 'array'),
  statuses text[],
  -- Name of the matching Meta-approved WhatsApp template, for direct Cloud API
  -- sending later.
  meta_template_name text check (meta_template_name is null or meta_template_name ~ '^[a-z0-9_]{1,512}$'),
  active boolean not null default true,
  sort_order integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint crm_message_templates_custom_complete check (
    not is_custom or (audience is not null and stage is not null and title is not null and body ? 'en')
  )
);

-- ── Outbound message log (append-only) ──────────────────────────────────────
create table if not exists public.crm_message_log (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  template_key text,
  audience text not null check (audience in ('customer', 'partner')),
  -- No foreign key: the technicians table is optional.
  technician_id uuid,
  recipient_name text,
  -- Null for "copy for partner group" messages.
  recipient_phone text,
  language text not null check (language in ('en', 'ml', 'hi')),
  body text not null check (char_length(body) between 1 and 4096),
  -- "Opened in WhatsApp" or copied; never "delivered".
  channel text not null check (channel in ('whatsapp_link', 'copy')),
  edited boolean not null default false,
  actor_label text,
  created_at timestamptz not null default now()
);

create index if not exists crm_message_log_booking_idx
  on public.crm_message_log (booking_id, created_at desc);

-- ── Quotations ──────────────────────────────────────────────────────────────
create table if not exists public.crm_quotations (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  version integer not null default 1 check (version >= 1),
  -- [{ "description": "...", "qty": 1, "unit_price": 2500, "amount": 2500 }]
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  subtotal numeric not null default 0 check (subtotal >= 0),
  discount numeric not null default 0 check (discount >= 0),
  tax_percent numeric not null default 0 check (tax_percent >= 0 and tax_percent <= 100),
  tax_amount numeric not null default 0 check (tax_amount >= 0),
  total numeric not null check (total >= 0),
  valid_until date,
  document_url text check (document_url is null or document_url ~* '^https?://'),
  notes text,
  -- "expired" is derived in the UI from valid_until, not stored.
  status text not null default 'draft' check (status in ('draft', 'sent', 'approved', 'declined', 'superseded')),
  sent_at timestamptz,
  decided_at timestamptz,
  decision_note text,
  created_by_label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint crm_quotations_booking_version_key unique (booking_id, version)
);

create index if not exists crm_quotations_booking_idx
  on public.crm_quotations (booking_id, version desc);

-- ── Messaging settings (links and contact details used in templates) ────────
create table if not exists public.crm_message_settings (
  key text primary key check (key ~ '^[a-z][a-z0-9_]{1,63}$'),
  label text not null,
  value text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.crm_message_settings (key, label, value)
values
  ('brand_name', 'Brand name', 'Joboy'),
  ('support_phone', 'Support phone', '+91 86066 22277'),
  ('support_email', 'Support email', 'help@joboy.in'),
  ('default_country_code', 'Default country code', '91'),
  ('rate_card_url', 'General rate card link', ''),
  ('terms_url', 'Terms & conditions link', 'https://joboy.in/terms-conditions'),
  ('cancellation_policy_url', 'Cancellation policy link', 'https://joboy.in/cancellation-policy')
on conflict (key) do nothing;

-- ── Row level security (temporary anon access, see header) ──────────────────
alter table public.crm_message_templates enable row level security;
alter table public.crm_message_log enable row level security;
alter table public.crm_quotations enable row level security;
alter table public.crm_message_settings enable row level security;

revoke all on table public.crm_message_templates from anon, authenticated;
revoke all on table public.crm_message_log from anon, authenticated;
revoke all on table public.crm_quotations from anon, authenticated;
revoke all on table public.crm_message_settings from anon, authenticated;

-- No delete anywhere: templates are reset by clearing the override or archived
-- with active = false, quotations are superseded, and the log is append-only.
grant select, insert, update on table public.crm_message_templates to anon, authenticated;
grant select, insert on table public.crm_message_log to anon, authenticated;
grant select, insert, update on table public.crm_quotations to anon, authenticated;
grant select, insert, update on table public.crm_message_settings to anon, authenticated;

drop policy if exists "message templates are readable" on public.crm_message_templates;
create policy "message templates are readable" on public.crm_message_templates
  for select to anon, authenticated using (true);
drop policy if exists "message templates are temporarily insertable" on public.crm_message_templates;
create policy "message templates are temporarily insertable" on public.crm_message_templates
  for insert to anon, authenticated with check (true);
drop policy if exists "message templates are temporarily editable" on public.crm_message_templates;
create policy "message templates are temporarily editable" on public.crm_message_templates
  for update to anon, authenticated using (true) with check (true);

drop policy if exists "message log is readable" on public.crm_message_log;
create policy "message log is readable" on public.crm_message_log
  for select to anon, authenticated using (true);
drop policy if exists "message log is temporarily appendable" on public.crm_message_log;
create policy "message log is temporarily appendable" on public.crm_message_log
  for insert to anon, authenticated with check (true);

drop policy if exists "quotations are readable" on public.crm_quotations;
create policy "quotations are readable" on public.crm_quotations
  for select to anon, authenticated using (true);
drop policy if exists "quotations are temporarily insertable" on public.crm_quotations;
create policy "quotations are temporarily insertable" on public.crm_quotations
  for insert to anon, authenticated with check (true);
drop policy if exists "quotations are temporarily editable" on public.crm_quotations;
create policy "quotations are temporarily editable" on public.crm_quotations
  for update to anon, authenticated using (true) with check (true);

drop policy if exists "message settings are readable" on public.crm_message_settings;
create policy "message settings are readable" on public.crm_message_settings
  for select to anon, authenticated using (true);
drop policy if exists "message settings are temporarily editable" on public.crm_message_settings;
create policy "message settings are temporarily editable" on public.crm_message_settings
  for update to anon, authenticated using (true) with check (true);
drop policy if exists "message settings are temporarily insertable" on public.crm_message_settings;
create policy "message settings are temporarily insertable" on public.crm_message_settings
  for insert to anon, authenticated with check (true);

-- Live history and quotation status in open order drawers.
do $$
declare
  table_name text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach table_name in array array['crm_message_log', 'crm_quotations'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = table_name
      ) then
        execute format('alter publication supabase_realtime add table public.%I', table_name);
      end if;
    end loop;
  end if;
end
$$;
