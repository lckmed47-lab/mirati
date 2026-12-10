-- Expected: RESULT own_insert=1 other_child=0 forged_status=0 self_update=0 visible=1
do $$
declare u uuid := gen_random_uuid(); kid uuid; other uuid; a int; b int; c int; d int; e int;
begin
  insert into auth.users (id, email, aud, role) values (gen_random_uuid(), 'boot@x.test', 'authenticated', 'authenticated');
  insert into auth.users (id, email, aud, role) values (u, 'p@x.test', 'authenticated', 'authenticated');
  update public.profiles set role = 'parent' where id = u;
  select id into kid from public.children limit 1;
  select id into other from public.children where id <> kid limit 1;
  update public.children set parent_id = u where id = kid;
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  begin insert into public.parent_requests (child_id, kind, message) values (kid, 'video', 'نريد فيديو عن تنظيف الأسنان'); a := 1; exception when others then a := 0; end;
  begin insert into public.parent_requests (child_id, message) values (other, 'hack'); b := 1; exception when others then b := 0; end;
  begin insert into public.parent_requests (child_id, message, status) values (kid, 'fake done', 'done'); c := 1; exception when others then c := 0; end;
  update public.parent_requests set reply = 'self' where child_id = kid; get diagnostics d = row_count;
  select count(*) into e from public.parent_requests;
  raise exception 'RESULT own_insert=% other_child=% forged_status=% self_update=% visible=%', a, b, c, d, e;
end $$;
