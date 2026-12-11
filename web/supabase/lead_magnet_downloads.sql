-- Lead-magnet downloads table for NH Lichtschutz (lichtschutz.nickhaasmann.com).
-- NOT applied to production Supabase automatically; apply manually when Nick wires DNS + Resend.

create table if not exists public.lead_magnet_downloads (
  id              uuid primary key default gen_random_uuid(),
  email           text not null check (char_length(email) between 5 and 254),
  first_name      text check (first_name is null or char_length(first_name) <= 80),
  magnet_key      text not null default 'nh-lichtschutz',
  consent_at      timestamptz not null default now(),
  consent_version text not null default 'v1-2026-12' check (char_length(consent_version) between 1 and 32),
  consent_text    text not null check (char_length(consent_text) between 10 and 600),
  utm_source      text check (utm_source is null or char_length(utm_source) <= 100),
  utm_campaign    text check (utm_campaign is null or char_length(utm_campaign) <= 100),
  created_at      timestamptz not null default now()
);

create index if not exists lead_magnet_downloads_email_idx
  on public.lead_magnet_downloads (lower(email), magnet_key);

alter table public.lead_magnet_downloads enable row level security;
revoke all on table public.lead_magnet_downloads from public, anon, authenticated;
