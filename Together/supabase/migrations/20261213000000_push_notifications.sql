-- Tablas para las notificaciones push con Expo.
-- Se crean si no existen y se completan si ya existían.

create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  expo_push_token text not null unique,
  platform text,
  updated_at timestamptz not null default now()
);

create table if not exists public.notification_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  notify_thinking boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.push_log (
  user_id uuid primary key references auth.users (id) on delete cascade,
  last_sent_at timestamptz not null default now()
);

-- Por si las tablas ya existían sin alguna columna.
alter table public.push_tokens add column if not exists user_id uuid;
alter table public.push_tokens add column if not exists expo_push_token text;
alter table public.push_tokens add column if not exists platform text;
alter table public.push_tokens add column if not exists updated_at timestamptz default now();

alter table public.notification_prefs add column if not exists notify_thinking boolean default true;
alter table public.notification_prefs add column if not exists updated_at timestamptz default now();

alter table public.push_log add column if not exists last_sent_at timestamptz default now();

-- El upsert del cliente usa onConflict: 'expo_push_token'.
create unique index if not exists push_tokens_expo_push_token_key
  on public.push_tokens (expo_push_token);

create index if not exists push_tokens_user_idx
  on public.push_tokens (user_id);

-- Cada usuario solo puede ver y modificar sus propios datos.
alter table public.push_tokens enable row level security;
alter table public.notification_prefs enable row level security;
alter table public.push_log enable row level security;

-- Reemplaza las políticas que se habían creado a mano.
drop policy if exists "mis tokens" on public.push_tokens;
drop policy if exists "mis preferencias" on public.notification_prefs;
drop policy if exists "Users manage own push tokens" on public.push_tokens;
create policy "Users manage own push tokens"
  on public.push_tokens
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own notification prefs" on public.notification_prefs;
create policy "Users manage own notification prefs"
  on public.notification_prefs
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- push_log no lo toca la app: solo la Edge Function (service_role).

-- Sin estos GRANT la API responde "permission denied for table".
grant select, insert, update, delete on public.push_tokens to authenticated;
grant select, insert, update, delete on public.notification_prefs to authenticated;

grant select, insert, update, delete on public.push_tokens to service_role;
grant select, insert, update, delete on public.notification_prefs to service_role;
grant select, insert, update, delete on public.push_log to service_role;
grant select, insert, update, delete on public.pairing_codes to service_role;
