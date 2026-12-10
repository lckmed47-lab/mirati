-- Expected: RESULT pending_self_promote=pending children_visible=0 leads_visible=0 skill_insert=0
do $$
declare u uuid := gen_random_uuid(); r1 text; r2 int; r3 int; r4 int;
begin
  insert into auth.users (id, email, aud, role) values (gen_random_uuid(), 'boot@x.test', 'authenticated', 'authenticated'); -- someone else is admin already
  insert into auth.users (id, email, aud, role) values (u, 'rls@x.test', 'authenticated', 'authenticated');
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  update public.profiles set role = 'admin' where id = u;
  select role into r1 from public.profiles where id = u;
  select count(*) into r2 from public.children;
  select count(*) into r3 from public.leads;
  begin insert into public.skills(axis, title) values (1, 'hack'); r4 := 1; exception when others then r4 := 0; end;
  raise exception 'RESULT pending_self_promote=% children_visible=% leads_visible=% skill_insert=%', r1, r2, r3, r4;
end $$;
