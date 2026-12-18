-- Genera un codigo nuevo para un usuario sin repetir codigos existentes.
create or replace function public.regenerate_pairing_code(p_user_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempt int := 0;
  v_code text;
begin
  loop
    v_attempt := v_attempt + 1;
    v_code := public.generate_pairing_code();

    begin
      update public.pairing_codes
      set code = v_code
      where user_id = p_user_id;

      return v_code;
    exception
      when unique_violation then
        if v_attempt >= 5 then
          raise exception 'No se pudo generar un codigo. Intenta de nuevo.';
        end if;
    end;
  end loop;
end;
$$;

-- Desvincula a ambos usuarios y genera codigos nuevos.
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
  set partner_id = null, paired_at = null
  where user_id = v_user_id;

  if v_partner_user is not null then
    update public.pairing_codes
    set partner_id = null, paired_at = null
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

revoke all on function public.regenerate_pairing_code(uuid) from public;
revoke all on function public.unlink_partner() from public;

grant execute on function public.unlink_partner() to authenticated;
