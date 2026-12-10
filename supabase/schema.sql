-- comment-to-dm schema. Paste this whole file into Supabase > SQL Editor > Run.
create extension if not exists pgcrypto;

create table if not exists settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

create table if not exists campaigns (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  name text not null,
  keyword text not null default 'EU QUERO',
  match_mode text not null default 'exact' check (match_mode in ('exact', 'contains', 'contains_or_short_request')),
  dm_text text not null,
  reply_ok text not null,
  reply_fail text not null,
  prize_url text not null check (prize_url ~ '^https?://'),
  email_subject text not null,
  email_body text not null,
  vault_title text not null,
  vault_description text not null default '',
  brand_color text not null default '#111827' check (brand_color ~ '^#[0-9a-fA-F]{6}$'),
  webhook_url text check (webhook_url is null or webhook_url ~ '^https://'),
  ask_whatsapp boolean not null default true,
  status text not null default 'active' check (status in ('active', 'paused')),
  created_at timestamptz not null default now()
);

alter table campaigns add column if not exists ask_whatsapp boolean not null default true;

create table if not exists campaign_posts (
  media_id text primary key,
  campaign_id uuid not null references campaigns(id) on delete cascade,
  permalink text,
  caption text,
  thumbnail_url text,
  created_at timestamptz not null default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns(id) on delete cascade,
  commenter_id text not null,
  commenter_username text,
  comment_id text not null,
  comment_text text,
  media_id text,
  status text not null default 'commented' check (status in ('commented', 'delivered', 'failed')),
  reserved_at timestamptz,
  delivered_message_id text,
  delivered_at timestamptz,
  opened_at timestamptz,
  public_reply_done boolean not null default false,
  attempts int not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, commenter_id)
);
create unique index if not exists leads_delivered_message_id_key on leads(delivered_message_id) where delivered_message_id is not null;
create index if not exists leads_retry_idx on leads(status, updated_at);

create or replace function leads_guard() returns trigger language plpgsql as $$
begin
  if old.status = 'delivered' and new.status <> 'delivered' then
    raise exception 'delivered lead cannot be downgraded';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists leads_guard on leads;
create trigger leads_guard before update on leads for each row execute function leads_guard();

create table if not exists captures (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  name text not null,
  email text not null,
  whatsapp text not null,
  consent_text text not null,
  consent_at timestamptz not null default now(),
  utm jsonb not null default '{}'::jsonb,
  ip_hash text,
  email_status text not null default 'pending' check (email_status in ('pending', 'sent', 'failed')),
  email_id text,
  email_attempts int not null default 0,
  email_error text,
  webhook_status text not null default 'none' check (webhook_status in ('none', 'pending', 'sent', 'failed')),
  webhook_attempts int not null default 0,
  webhook_error text,
  created_at timestamptz not null default now(),
  unique (campaign_id, email)
);
create index if not exists captures_ip_idx on captures(ip_hash, created_at);

-- Server-only access: RLS on, no policies. Only the service role key (server) can read or write.
alter table settings enable row level security;
alter table campaigns enable row level security;
alter table campaign_posts enable row level security;
alter table leads enable row level security;
alter table captures enable row level security;
