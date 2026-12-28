-- Supabase only. The registration selector can read approved college names and cities.
-- No personal details, admin contacts, password hashes or tokens are exposed.
grant usage on schema campusx to anon;
grant select (id,name,city,status) on campusx.colleges to anon;
create policy directory_read on campusx.colleges for select to anon using (status='APPROVED');
create view public.campusx_directory with (security_invoker = true) as
  select id,name,city,status from campusx.colleges where status='APPROVED';
revoke all on public.campusx_directory from public,anon,authenticated;
grant select on public.campusx_directory to anon;
