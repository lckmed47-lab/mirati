-- Fixes from the database review.

-- 1. a parent sees/deletes logs only while they are still linked to the child
drop policy watch_logs_select on public.watch_logs;
drop policy watch_logs_delete on public.watch_logs;
create policy watch_logs_select on public.watch_logs for select to authenticated
  using ((select public.is_staff()) or (parent_id = (select auth.uid()) and public.is_parent_of(child_id)));
create policy watch_logs_delete on public.watch_logs for delete to authenticated
  using ((select public.is_staff()) or (parent_id = (select auth.uid()) and public.is_parent_of(child_id)));

-- 2. parents may only log recent days (keeps the 7-day stats honest)
drop policy watch_logs_insert on public.watch_logs;
create policy watch_logs_insert on public.watch_logs for insert to authenticated
  with check (
    (select public.is_staff())
    or (parent_id = (select auth.uid()) and public.is_parent_of(child_id)
        and watched_on between current_date - 2 and current_date + 1
        and exists(select 1 from public.video_jobs v where v.id = video_id and v.child_id = watch_logs.child_id and v.status = 'ready'))
  );

-- 3. role helpers are not needed by anonymous callers
revoke execute on function public.is_admin(), public.is_staff(), public.is_parent_of(uuid) from public, anon;
grant execute on function public.is_admin(), public.is_staff(), public.is_parent_of(uuid) to authenticated;

-- 4. two simultaneous first sign-ups cannot both become admin
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(7001);
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)), 120),
    case when exists(select 1 from public.profiles where role = 'admin') then 'pending' else 'admin' end
  );
  return new;
end $$;

-- 5. scores are always recomputed from the answers, whatever column is updated
drop trigger score_atec on public.assessments;
create trigger score_atec before insert or update on public.assessments
  for each row execute function public.score_atec();
