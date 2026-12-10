-- Parents write to the team: a note about their child, or a request for a new video.

create table public.parent_requests (
  id bigint generated always as identity primary key,
  child_id uuid not null references public.children(id) on delete cascade,
  parent_id uuid default auth.uid() references public.profiles(id) on delete set null,
  kind text not null default 'note' check (kind in ('note', 'video')),
  skill_id int references public.skills(id) on delete set null,
  message text not null check (char_length(message) between 2 and 1500),
  status text not null default 'new' check (status in ('new', 'seen', 'done')),
  reply text check (char_length(reply) <= 1000),
  video_id uuid references public.video_jobs(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.parent_requests enable row level security;
create index parent_requests_child_idx on public.parent_requests (child_id, created_at desc);
create index parent_requests_parent_idx on public.parent_requests (parent_id);
create index parent_requests_status_idx on public.parent_requests (status) where status = 'new';
create index parent_requests_skill_idx on public.parent_requests (skill_id);
create index parent_requests_video_idx on public.parent_requests (video_id);

-- parents: read their own, send for their own child (always arrives as 'new', no reply)
create policy parent_requests_select on public.parent_requests for select to authenticated
  using ((select public.is_staff()) or (parent_id = (select auth.uid()) and public.is_parent_of(child_id)));
create policy parent_requests_insert on public.parent_requests for insert to authenticated
  with check (
    (select public.is_staff())
    or (parent_id = (select auth.uid()) and public.is_parent_of(child_id) and status = 'new' and reply is null and video_id is null)
  );
-- staff: mark as seen/done, reply, link a video, delete
create policy parent_requests_update on public.parent_requests for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy parent_requests_delete on public.parent_requests for delete to authenticated
  using ((select public.is_staff()));

-- dashboard counter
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
    'requests_new', (select count(*) from public.parent_requests where status = 'new'),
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
