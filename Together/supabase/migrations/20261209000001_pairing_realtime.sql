-- Necesario para recibir en tiempo real los cambios de vinculacion.
alter table public.pairing_codes replica identity full;

grant select on public.pairing_codes to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'pairing_codes'
  ) then
    alter publication supabase_realtime add table public.pairing_codes;
  end if;
end;
$$;
