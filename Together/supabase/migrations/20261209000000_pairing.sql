-- Tabla que guarda el codigo de vinculacion de cada usuario.
create table if not exists public.pairing_codes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text not null unique,
  partner_id uuid references auth.users (id) on delete set null,
  paired_at timestamptz,
  created_at timestamptz not null default now()
);

-- Un usuario solo puede ser pareja de una cuenta.
create unique index if not exists pairing_codes_partner_id_key
  on public.pairing_codes (partner_id)
  where partner_id is not null;

alter table public.pairing_codes enable row level security;

drop policy if exists "Users can view own pairing code" on public.pairing_codes;

create policy "Users can view own pairing code"
  on public.pairing_codes
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Genera codigos de 6 caracteres sin letras o numeros confusos.
create or replace function public.generate_pairing_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_raw text := '';
  v_index int;
begin
  for v_index in 1..6 loop
    v_raw := v_raw || substr(v_chars, floor(random() * length(v_chars))::int + 1, 1);
  end loop;

  return substr(v_raw, 1, 3) || '-' || substr(v_raw, 4, 3);
end;
$$;

-- Devuelve el codigo del usuario actual. Si no existe, lo crea.
create or replace function public.get_or_create_pairing_code()
returns table (code text, partner_id uuid, paired_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_attempt int := 0;
begin
  if v_user_id is null then
    raise exception 'NO_AUTENTICADO';
  end if;

  loop
    v_attempt := v_attempt + 1;

    begin
      insert into public.pairing_codes (user_id, code)
      values (v_user_id, public.generate_pairing_code())
      on conflict (user_id) do nothing;

      exit;
    exception
      when unique_violation then
        if v_attempt >= 5 then
          raise exception 'No se pudo generar un codigo. Intenta de nuevo.';
        end if;
    end;
  end loop;

  return query
    select pc.code, pc.partner_id, pc.paired_at
    from public.pairing_codes pc
    where pc.user_id = v_user_id;
end;
$$;

-- Vincula al usuario actual con el dueño del codigo recibido.
create or replace function public.link_partner(p_code text)
returns table (partner_id uuid, partner_name text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_code text;
  v_mine public.pairing_codes%rowtype;
  v_partner public.pairing_codes%rowtype;
begin
  if v_user_id is null then
    raise exception 'NO_AUTENTICADO';
  end if;

  v_code := upper(regexp_replace(coalesce(p_code, ''), '[^a-zA-Z0-9]', '', 'g'));

  if length(v_code) <> 6 then
    raise exception 'CODIGO_INVALIDO';
  end if;

  v_code := substr(v_code, 1, 3) || '-' || substr(v_code, 4, 3);

  select * into v_mine
  from public.pairing_codes
  where user_id = v_user_id
  for update;

  if not found then
    raise exception 'SIN_CODIGO';
  end if;

  if v_mine.partner_id is not null then
    raise exception 'YA_VINCULADO';
  end if;

  if v_mine.code = v_code then
    raise exception 'CODIGO_INVALIDO';
  end if;

  select * into v_partner
  from public.pairing_codes
  where code = v_code
  for update;

  if not found then
    raise exception 'CODIGO_INVALIDO';
  end if;

  if v_partner.user_id = v_user_id then
    raise exception 'CODIGO_INVALIDO';
  end if;

  if v_partner.partner_id is not null then
    raise exception 'CODIGO_YA_USADO';
  end if;

  update public.pairing_codes
  set partner_id = v_partner.user_id, paired_at = now()
  where user_id = v_user_id;

  update public.pairing_codes
  set partner_id = v_user_id, paired_at = now()
  where user_id = v_partner.user_id;

  return query
    select v_partner.user_id, coalesce(u.raw_user_meta_data ->> 'name', 'Tu pareja')
    from auth.users u
    where u.id = v_partner.user_id;
end;
$$;

-- Las funciones solo pueden ser ejecutadas por usuarios autenticados.
revoke all on function public.generate_pairing_code() from public;
revoke all on function public.get_or_create_pairing_code() from public;
revoke all on function public.link_partner(text) from public;

grant execute on function public.get_or_create_pairing_code() to authenticated;
grant execute on function public.link_partner(text) to authenticated;
