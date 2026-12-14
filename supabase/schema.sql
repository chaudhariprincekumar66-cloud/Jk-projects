-- Run this once in Supabase SQL Editor for JK Website.
create extension if not exists pgcrypto;

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  subject text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'read', 'handled')),
  created_at timestamptz not null default now()
);

create table if not exists public.site_notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;
alter table public.site_notifications enable row level security;
-- The browser never talks to these tables. Vercel API routes use a server-only key.
revoke all on public.contact_messages from anon, authenticated;
revoke all on public.site_notifications from anon, authenticated;
revoke all on public.contact_messages from public;
revoke all on public.site_notifications from public;
grant all on public.contact_messages to service_role;
grant all on public.site_notifications to service_role;
