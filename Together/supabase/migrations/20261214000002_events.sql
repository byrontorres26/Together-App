-- Planes compartidos: videollamadas y citas.
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  kind text not null check (kind in ('call', 'visit')),
  starts_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists events_starts_at_idx on public.events (starts_at);

alter table public.events enable row level security;

drop policy if exists "Couple reads events" on public.events;
create policy "Couple reads events"
  on public.events
  for select
  to authenticated
  using (created_by = auth.uid() or created_by = public.current_partner_id());

drop policy if exists "Owner inserts events" on public.events;
create policy "Owner inserts events"
  on public.events
  for insert
  to authenticated
  with check (created_by = auth.uid());

drop policy if exists "Owner updates events" on public.events;
create policy "Owner updates events"
  on public.events
  for update
  to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

drop policy if exists "Couple deletes events" on public.events;
create policy "Couple deletes events"
  on public.events
  for delete
  to authenticated
  using (created_by = auth.uid() or created_by = public.current_partner_id());

grant select, insert, update, delete on public.events to authenticated;

-- Realtime: el plan aparece en el teléfono de la pareja sin recargar.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'events'
  ) then
    alter publication supabase_realtime add table public.events;
  end if;
end;
$$;
