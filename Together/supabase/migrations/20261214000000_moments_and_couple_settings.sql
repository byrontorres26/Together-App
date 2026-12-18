-- Fotos compartidas ("momento del dia") y ajustes de la pareja.

-- Devuelve la pareja actual del usuario autenticado.
-- Se usa en las politicas de Storage y de public.moments.
create or replace function public.current_partner_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select partner_id from public.pairing_codes where user_id = auth.uid();
$$;

revoke all on function public.current_partner_id() from public;
grant execute on function public.current_partner_id() to authenticated;

-- Ajustes compartidos: viven en la fila de vinculacion de cada usuario.
alter table public.pairing_codes
  add column if not exists anniversary date,
  add column if not exists next_meet date,
  add column if not exists timezone text;

-- Lee aniversario, proximo encuentro y zonas horarias de la pareja.
drop function if exists public.get_couple_info();
create function public.get_couple_info()
returns table (
  partner_id uuid,
  partner_name text,
  anniversary date,
  next_meet date,
  my_timezone text,
  partner_timezone text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    pc.partner_id,
    coalesce(u.raw_user_meta_data ->> 'name', 'Tu pareja') as partner_name,
    pc.anniversary,
    pc.next_meet,
    pc.timezone as my_timezone,
    (select p.timezone from public.pairing_codes p where p.user_id = pc.partner_id) as partner_timezone
  from public.pairing_codes pc
  left join auth.users u on u.id = pc.partner_id
  where pc.user_id = auth.uid();
$$;

revoke all on function public.get_couple_info() from public;
grant execute on function public.get_couple_info() to authenticated;

-- Actualiza solo lo que se envia (null = no cambiar).
-- El aniversario y el proximo encuentro son compartidos; la zona es de cada quien.
create or replace function public.update_couple_settings(
  p_anniversary date default null,
  p_next_meet date default null,
  p_timezone text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_partner_id uuid;
begin
  if v_user_id is null then
    raise exception 'NO_AUTENTICADO';
  end if;

  select pc.partner_id into v_partner_id
  from public.pairing_codes pc
  where pc.user_id = v_user_id;

  if p_anniversary is not null then
    update public.pairing_codes
    set anniversary = p_anniversary
    where user_id = v_user_id
      or (v_partner_id is not null and user_id = v_partner_id);
  end if;

  if p_next_meet is not null then
    update public.pairing_codes
    set next_meet = p_next_meet
    where user_id = v_user_id
      or (v_partner_id is not null and user_id = v_partner_id);
  end if;

  if p_timezone is not null then
    if not exists (select 1 from pg_timezone_names where name = p_timezone) then
      raise exception 'ZONA_INVALIDA';
    end if;

    update public.pairing_codes
    set timezone = p_timezone
    where user_id = v_user_id;
  end if;
end;
$$;

revoke all on function public.update_couple_settings(date, date, text) from public;
grant execute on function public.update_couple_settings(date, date, text) to authenticated;

-- Al desvincular se borran los ajustes compartidos para no reutilizarlos.
create or replace function public.unlink_partner()
returns table (code text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_my_partner uuid;
  v_partner_user uuid;
begin
  if v_user_id is null then
    raise exception 'NO_AUTENTICADO';
  end if;

  select pc.partner_id into v_my_partner
  from public.pairing_codes pc
  where pc.user_id = v_user_id
  for update;

  if not found then
    raise exception 'SIN_CODIGO';
  end if;

  if v_my_partner is null then
    return query
      select pc.code
      from public.pairing_codes pc
      where pc.user_id = v_user_id;

    return;
  end if;

  select pc.user_id into v_partner_user
  from public.pairing_codes pc
  where pc.user_id = v_my_partner
  for update;

  update public.pairing_codes
  set partner_id = null, paired_at = null, anniversary = null, next_meet = null
  where user_id = v_user_id;

  if v_partner_user is not null then
    update public.pairing_codes
    set partner_id = null, paired_at = null, anniversary = null, next_meet = null
    where user_id = v_partner_user;
  end if;

  perform public.regenerate_pairing_code(v_user_id);

  if v_partner_user is not null then
    perform public.regenerate_pairing_code(v_partner_user);
  end if;

  return query
    select pc.code
    from public.pairing_codes pc
    where pc.user_id = v_user_id;
end;
$$;

revoke all on function public.unlink_partner() from public;
grant execute on function public.unlink_partner() to authenticated;

-- Un solo momento activo por usuario. La fila se reemplaza al subir otro.
create table if not exists public.moments (
  user_id uuid primary key references auth.users (id) on delete cascade,
  storage_path text not null,
  taken_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);

alter table public.moments enable row level security;

drop policy if exists "Couple reads moments" on public.moments;
create policy "Couple reads moments"
  on public.moments
  for select
  to authenticated
  using (user_id = auth.uid() or user_id = public.current_partner_id());

drop policy if exists "Owner inserts moments" on public.moments;
create policy "Owner inserts moments"
  on public.moments
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Owner updates moments" on public.moments;
create policy "Owner updates moments"
  on public.moments
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "Couple deletes expired moments" on public.moments;
create policy "Couple deletes expired moments"
  on public.moments
  for delete
  to authenticated
  using (
    expires_at <= now()
    and (user_id = auth.uid() or user_id = public.current_partner_id())
  );

grant select, insert, update, delete on public.moments to authenticated;

-- Bucket privado: solo la pareja puede leer las fotos con URLs firmadas.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('moments', 'moments', false, 5242880, array['image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Couple reads moment files" on storage.objects;
create policy "Couple reads moment files"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'moments'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or (storage.foldername(name))[1] = public.current_partner_id()::text
    )
  );

drop policy if exists "Owner inserts moment files" on storage.objects;
create policy "Owner inserts moment files"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'moments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Owner updates moment files" on storage.objects;
create policy "Owner updates moment files"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'moments'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'moments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Cualquiera de los dos puede borrar archivos vencidos.
drop policy if exists "Couple deletes moment files" on storage.objects;
create policy "Couple deletes moment files"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'moments'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or (storage.foldername(name))[1] = public.current_partner_id()::text
    )
  );
