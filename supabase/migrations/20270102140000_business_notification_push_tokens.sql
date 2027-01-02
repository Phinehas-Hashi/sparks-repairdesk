begin;

create table if not exists public.business_notification_push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references private.app_users(id) on delete cascade,
  fcm_token text not null unique check (length(fcm_token) between 100 and 4096),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists business_notification_push_tokens_user_idx
  on public.business_notification_push_tokens(user_id);

alter table public.business_notification_push_tokens enable row level security;
alter table public.business_notification_push_tokens force row level security;
revoke all on public.business_notification_push_tokens from public, anon, authenticated;
grant select, insert, update, delete on public.business_notification_push_tokens to authenticated;

create policy "Users manage their own push devices"
on public.business_notification_push_tokens
for all to authenticated
using (user_id = (select private.current_app_user_id()))
with check (user_id = (select private.current_app_user_id()));

comment on table public.business_notification_push_tokens is
  'Firebase Cloud Messaging device tokens owned by the authenticated Spark Fix user. Tokens are never exposed to other users.';

commit;
