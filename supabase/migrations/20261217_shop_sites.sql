-- Websites sheet ("Automorai-Websites") → Supabase, step 1: one NEW empty table. Not run yet.
-- Why: every owner call checks "is this your shop?" by reading the Websites SHEET. Google allows only 60 sheet
-- reads per minute for the whole account, so ONE owner clicking through the Dashboard already hit the limit
-- (2026-12-16 23:14 UTC: Verify Website Owner failed after 5 retries). Reading this table instead removes that.
-- Only the server (n8n, service role) reads and writes it. Rollback: 20261217_shop_sites_rollback.sql
begin;

create table public.shop_sites (
  business_slug  text primary key check (business_slug ~ '^[a-z0-9_-]{1,100}$'),
  owner_email    text not null default '',                 -- sheet column user_id (lower-case)
  status         text not null default 'active',           -- draft | active
  custom_domain  text not null default '',
  amr_subdomain  text not null default '',
  data           jsonb not null default '{}'::jsonb,       -- every other sheet column, kept as-is (staff, woo_*, …)
  updated_at     timestamptz not null default now()
);
create index shop_sites_owner_idx on public.shop_sites (lower(owner_email));
create index shop_sites_domain_idx on public.shop_sites (custom_domain) where custom_domain <> '';
create index shop_sites_sub_idx on public.shop_sites (amr_subdomain) where amr_subdomain <> '';

alter table public.shop_sites enable row level security;   -- no policies = nobody but the server
revoke all on public.shop_sites from anon, authenticated;
grant select, insert, update, delete on public.shop_sites to service_role;

commit;
