-- Recibir en vivo los cambios de los momentos (fotos de la pareja).
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'moments'
  ) then
    alter publication supabase_realtime add table public.moments;
  end if;
end;
$$;
