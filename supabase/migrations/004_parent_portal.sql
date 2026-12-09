-- Parent portal: parents see their own child's ready videos and log daily home viewing (step 3 of the care triangle).

alter table public.children add column parent_id uuid references public.profiles(id) on delete set null;
create index children_parent_idx on public.children (parent_id);

create or replace function public.is_parent_of(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.children where id = c and parent_id = auth.uid());
$$;

-- children: staff manage, parents read their own
drop policy children_all on public.children;
create policy children_select on public.children for select to authenticated
  using ((select public.is_staff()) or parent_id = (select auth.uid()));
create policy children_insert on public.children for insert to authenticated with check ((select public.is_staff()));
create policy children_update on public.children for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy children_delete on public.children for delete to authenticated using ((select public.is_staff()));

-- assessments: parents read their child's progress
drop policy assessments_all on public.assessments;
create policy assessments_select on public.assessments for select to authenticated
  using ((select public.is_staff()) or public.is_parent_of(child_id));
create policy assessments_insert on public.assessments for insert to authenticated with check ((select public.is_staff()));
create policy assessments_update on public.assessments for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy assessments_delete on public.assessments for delete to authenticated using ((select public.is_staff()));

-- video jobs: parents read only READY videos of their child
drop policy video_jobs_all on public.video_jobs;
create policy video_jobs_select on public.video_jobs for select to authenticated
  using ((select public.is_staff()) or (status = 'ready' and public.is_parent_of(child_id)));
create policy video_jobs_insert on public.video_jobs for insert to authenticated with check ((select public.is_staff()));
create policy video_jobs_update on public.video_jobs for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy video_jobs_delete on public.video_jobs for delete to authenticated using ((select public.is_staff()));

-- home viewing log
create table public.watch_logs (
  id bigint generated always as identity primary key,
  video_id uuid not null references public.video_jobs(id) on delete cascade,
  child_id uuid not null references public.children(id) on delete cascade,
  parent_id uuid default auth.uid() references public.profiles(id) on delete set null,
  watched_on date not null default current_date,
  response smallint not null check (response between 1 and 3),   -- 1 = صعب، 2 = جيد، 3 = ممتاز
  imitated boolean not null default false,
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);
alter table public.watch_logs enable row level security;
create index watch_logs_child_idx on public.watch_logs (child_id, created_at desc);
create index watch_logs_video_idx on public.watch_logs (video_id);
create index watch_logs_parent_idx on public.watch_logs (parent_id);

create policy watch_logs_select on public.watch_logs for select to authenticated
  using ((select public.is_staff()) or parent_id = (select auth.uid()));
create policy watch_logs_insert on public.watch_logs for insert to authenticated
  with check (
    (select public.is_staff())
    or (parent_id = (select auth.uid()) and public.is_parent_of(child_id)
        and exists(select 1 from public.video_jobs v where v.id = video_id and v.child_id = watch_logs.child_id and v.status = 'ready'))
  );
create policy watch_logs_delete on public.watch_logs for delete to authenticated
  using ((select public.is_staff()) or parent_id = (select auth.uid()));

-- keep the video's view counter in sync
create or replace function public.count_view() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.video_jobs set views = views + 1 where id = new.video_id;
  return new;
end $$;
create trigger watch_logs_count after insert on public.watch_logs
  for each row execute function public.count_view();
revoke execute on function public.count_view() from public, anon, authenticated;

-- touching views must not bump updated_at (keeps the studio order meaningful)
create or replace function public.touch_updated() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.status is distinct from old.status or new.scenes is distinct from old.scenes
     or new.script is distinct from old.script or new.video_path is distinct from old.video_path
     or new.priority is distinct from old.priority or new.notes is distinct from old.notes then
    new.updated_at := now();
  end if;
  return new;
end $$;

-- parents may stream the uploaded file of a READY video of their own child
create policy media_read_parent on storage.objects for select to authenticated
  using (bucket_id = 'media' and exists (
    select 1 from public.video_jobs v join public.children c on c.id = v.child_id
    where v.video_path = storage.objects.name and v.status = 'ready' and c.parent_id = (select auth.uid())));

-- dashboard: home viewing numbers
create or replace function public.admin_stats() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'forbidden'; end if;
  return json_build_object(
    'children', (select count(*) from public.children),
    'assessments', (select count(*) from public.assessments),
    'leads_new', (select count(*) from public.leads where status = 'new'),
    'leads', (select count(*) from public.leads),
    'pending_users', (select count(*) from public.profiles where role = 'pending'),
    'views_7d', (select count(*) from public.watch_logs where watched_on > current_date - 7),
    'imitated_7d', (select count(*) from public.watch_logs where watched_on > current_date - 7 and imitated),
    'videos', (select json_object_agg(status, c) from (select status, count(*) c from public.video_jobs group by status) v),
    'avg_axes', (select json_build_object('s1', round(avg(s1),1), 's2', round(avg(s2),1), 's3', round(avg(s3),1), 's4', round(avg(s4),1), 'total', round(avg(total),1))
                 from (select distinct on (child_id) * from public.assessments order by child_id, assessed_at desc) x),
    'monthly', (select coalesce(json_agg(m order by m.month), '[]'::json) from (
                 select to_char(date_trunc('month', assessed_at), 'YYYY-MM') as month, round(avg(total),1) as avg_total, count(*) as n
                 from public.assessments where assessed_at > current_date - interval '12 months'
                 group by 1) m)
  );
end $$;
revoke execute on function public.admin_stats() from public, anon;

-- demo home-viewing history for ready demo videos (wiped with the demo children)
insert into public.watch_logs (video_id, child_id, parent_id, watched_on, response, imitated, created_at)
select v.id, v.child_id, null, current_date - d, 1 + ((d + length(v.id::text)) % 3), (d % 3 <> 0), now() - (d || ' days')::interval
from public.video_jobs v cross join generate_series(0, 9) d
where v.is_demo and v.status = 'ready' and (d % 4) <> 3;
