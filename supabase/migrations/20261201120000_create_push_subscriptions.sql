-- Web Push subscriptions (browser Push API / VAPID).
-- Separate from notification_preferences.push_tokens, which stores opaque
-- device tokens for non-web push providers. One user may have multiple
-- active subscriptions (desktop, phone, installed PWA, etc.).

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  expiration_time timestamptz,
  user_agent text,
  device_label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  constraint push_subscriptions_endpoint_key unique (endpoint)
);

create index if not exists push_subscriptions_user_id_idx
  on public.push_subscriptions (user_id, created_at desc);

select public.deevi_attach_updated_at('push_subscriptions');

alter table public.push_subscriptions enable row level security;
