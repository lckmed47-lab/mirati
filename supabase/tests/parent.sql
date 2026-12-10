-- Expected: RESULT kids=1 all_ready=t vids_visible>0 log_ready=1 log_notready=0 other_log=0 child_insert=0 assess_visible=4 old_date=0 logs_visible=1
do $$
declare u uuid := gen_random_uuid(); kid uuid; other uuid; rv uuid; nv uuid; ov uuid;
  k int; allready bool; nvis int; a int; b int; c int; d int; asv int; e int; lv int;
begin
  insert into auth.users (id, email, aud, role) values (gen_random_uuid(), 'boot@x.test', 'authenticated', 'authenticated');
  insert into auth.users (id, email, aud, role) values (u, 'parent@x.test', 'authenticated', 'authenticated');
  update public.profiles set role = 'parent' where id = u;
  select child_id into kid from public.video_jobs where status = 'ready' limit 1;
  select id into other from public.children where id <> kid limit 1;
  update public.children set parent_id = u where id = kid;
  select id into rv from public.video_jobs where child_id = kid and status = 'ready' limit 1;
  select id into nv from public.video_jobs where child_id = kid and status <> 'ready' limit 1;
  select id into ov from public.video_jobs where child_id = other limit 1;
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);
  select count(*) into k from public.children;
  select bool_and(status = 'ready'), count(*) into allready, nvis from public.video_jobs;
  select count(*) into asv from public.assessments;
  begin insert into public.watch_logs (video_id, child_id, response, imitated) values (rv, kid, 3, true); a := 1; exception when others then a := 0; end;
  begin insert into public.watch_logs (video_id, child_id, response) values (nv, kid, 2); b := 1; exception when others then b := 0; end;
  begin insert into public.watch_logs (video_id, child_id, response) values (ov, other, 2); c := 1; exception when others then c := 0; end;
  begin insert into public.children (full_name) values ('hack'); d := 1; exception when others then d := 0; end;
  begin insert into public.watch_logs (video_id, child_id, response, watched_on) values (rv, kid, 3, current_date - 30); e := 1; exception when others then e := 0; end;
  select count(*) into lv from public.watch_logs;
  raise exception 'RESULT kids=% all_ready=% vids_visible=% log_ready=% log_notready=% other_log=% child_insert=% assess_visible=% old_date=% logs_visible=%', k, allready, nvis, a, b, c, d, asv, e, lv;
end $$;
