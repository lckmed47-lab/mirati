-- Mirati (مرآتي) — schema, RLS, triggers, storage
-- Platform: AI video self-modeling for children with autism, measured with ATEC.

-- ───────────── profiles ─────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  role text not null default 'pending' check (role in ('admin','therapist','parent','pending')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role in ('admin','therapist'));
$$;

-- API calls are never trusted; SQL console / MCP sessions are.
create or replace function public.is_trusted() returns boolean
language plpgsql stable security definer set search_path = public as $$
declare r text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::json->>'role', '');
begin
  if public.is_admin() or auth.role() = 'service_role' then return true; end if;
  return session_user not in ('authenticator','anon','authenticated') and r not in ('anon','authenticated');
end $$;

-- First account ever becomes admin (bootstrap); everyone after waits for approval.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)), 120),
    case when exists(select 1 from public.profiles where role = 'admin') then 'pending' else 'admin' end
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_trusted() then return new; end if;
  new.role := old.role;            -- only admins change roles
  new.created_at := old.created_at;
  return new;
end $$;
create trigger guard_profile before update on public.profiles
  for each row execute function public.guard_profile();

create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_staff()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));
create policy profiles_delete on public.profiles for delete to authenticated
  using ((select public.is_admin()) and id <> (select auth.uid()));

-- ───────────── leads (landing page sign-ups) ─────────────
create table public.leads (
  id bigint generated always as identity primary key,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text check (email is null or (char_length(email) <= 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  phone text check (char_length(phone) <= 40),
  kind text not null default 'parent' check (kind in ('parent','therapist','center','other')),
  wilaya text check (char_length(wilaya) <= 80),
  message text check (char_length(message) <= 1000),
  status text not null default 'new' check (status in ('new','contacted','enrolled','archived')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  check (email is not null or phone is not null)
);
alter table public.leads enable row level security;
create index leads_status_idx on public.leads (status, created_at desc);

create policy leads_insert on public.leads for insert to anon, authenticated
  with check (status = 'new' and is_demo = false);
create policy leads_select on public.leads for select to authenticated using ((select public.is_staff()));
create policy leads_update on public.leads for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy leads_delete on public.leads for delete to authenticated using ((select public.is_admin()));

-- ───────────── skills library (mapped to ATEC items) ─────────────
create table public.skills (
  id bigint generated always as identity primary key,
  axis smallint not null check (axis between 1 and 4),
  title text not null check (char_length(title) <= 120),
  description text check (char_length(description) <= 1000),
  atec_items smallint[] not null default '{}',
  emoji text default '✨',
  duration_sec int not null default 45 check (duration_sec between 10 and 600),
  created_at timestamptz not null default now()
);
alter table public.skills enable row level security;
create policy skills_select on public.skills for select to anon, authenticated using (true);
create policy skills_insert on public.skills for insert to authenticated with check ((select public.is_admin()));
create policy skills_update on public.skills for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy skills_delete on public.skills for delete to authenticated using ((select public.is_admin()));

-- ───────────── children ─────────────
create table public.children (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 120),
  birth_date date,
  gender text check (gender in ('m','f')),
  parent_name text check (char_length(parent_name) <= 120),
  parent_phone text check (char_length(parent_phone) <= 40),
  therapist_id uuid references public.profiles(id) on delete set null,
  notes text check (char_length(notes) <= 2000),
  photo_path text,
  color text not null default '#7c6cf2',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.children enable row level security;
create index children_therapist_idx on public.children (therapist_id);
create index children_created_idx on public.children (created_at desc);
create policy children_all on public.children for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

-- ───────────── ATEC assessments ─────────────
-- answers = 77 already-scored points: items 1-52 in 0..2, items 53-77 in 0..3. Higher = more severe.
create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  assessed_at date not null default current_date,
  answers smallint[] not null check (array_length(answers, 1) = 77),
  s1 smallint not null default 0,
  s2 smallint not null default 0,
  s3 smallint not null default 0,
  s4 smallint not null default 0,
  total smallint not null default 0,
  rater text not null default 'therapist' check (rater in ('therapist','parent','joint')),
  note text check (char_length(note) <= 1000),
  assessor_id uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.assessments enable row level security;
create index assessments_child_idx on public.assessments (child_id, assessed_at desc);
create index assessments_assessor_idx on public.assessments (assessor_id);
create policy assessments_all on public.assessments for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

create or replace function public.score_atec() returns trigger
language plpgsql set search_path = public as $$
declare i int;
begin
  for i in 1..77 loop
    if new.answers[i] is null or new.answers[i] < 0
       or (i <= 52 and new.answers[i] > 2) or (i > 52 and new.answers[i] > 3) then
      raise exception 'ATEC item % out of range', i;
    end if;
  end loop;
  select coalesce(sum(a) filter (where n between 1 and 14), 0),
         coalesce(sum(a) filter (where n between 15 and 34), 0),
         coalesce(sum(a) filter (where n between 35 and 52), 0),
         coalesce(sum(a) filter (where n between 53 and 77), 0)
    into new.s1, new.s2, new.s3, new.s4
    from unnest(new.answers) with ordinality as t(a, n);
  new.total := new.s1 + new.s2 + new.s3 + new.s4;
  return new;
end $$;
create trigger score_atec before insert or update of answers on public.assessments
  for each row execute function public.score_atec();

-- ───────────── video self-modeling jobs ─────────────
create table public.video_jobs (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.children(id) on delete cascade,
  skill_id bigint references public.skills(id) on delete set null,
  status text not null default 'requested'
    check (status in ('requested','scripting','generating','review','ready','rejected')),
  priority smallint not null default 2 check (priority between 1 and 3),
  script text check (char_length(script) <= 4000),
  scenes jsonb not null default '[]'::jsonb,
  video_path text,
  views int not null default 0,
  notes text check (char_length(notes) <= 1000),
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.video_jobs enable row level security;
create index video_jobs_child_idx on public.video_jobs (child_id);
create index video_jobs_skill_idx on public.video_jobs (skill_id);
create index video_jobs_creator_idx on public.video_jobs (created_by);
create index video_jobs_status_idx on public.video_jobs (status, updated_at desc);
create policy video_jobs_all on public.video_jobs for all to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));

create or replace function public.touch_updated() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;
create trigger video_jobs_touch before update on public.video_jobs
  for each row execute function public.touch_updated();

-- ───────────── public counters for the landing page ─────────────
create or replace function public.public_stats() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'children', (select count(*) from public.children),
    'videos',   (select count(*) from public.video_jobs where status = 'ready'),
    'assessments', (select count(*) from public.assessments),
    'skills',   (select count(*) from public.skills),
    'improvement', (
      select coalesce(round(avg((f.total - l.total) * 100.0 / nullif(f.total, 0))), 0)
      from (select distinct on (child_id) child_id, total from public.assessments order by child_id, assessed_at asc) f
      join (select distinct on (child_id) child_id, total from public.assessments order by child_id, assessed_at desc) l
        using (child_id)
      where f.total > 0 and (select count(*) from public.assessments a where a.child_id = f.child_id) > 1
    )
  );
$$;

-- ───────────── admin dashboard numbers in one call ─────────────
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
    'videos', (select json_object_agg(status, c) from (select status, count(*) c from public.video_jobs group by status) v),
    'avg_axes', (select json_build_object('s1', round(avg(s1),1), 's2', round(avg(s2),1), 's3', round(avg(s3),1), 's4', round(avg(s4),1), 'total', round(avg(total),1))
                 from (select distinct on (child_id) * from public.assessments order by child_id, assessed_at desc) x),
    'monthly', (select coalesce(json_agg(m order by m.month), '[]'::json) from (
                 select to_char(date_trunc('month', assessed_at), 'YYYY-MM') as month, round(avg(total),1) as avg_total, count(*) as n
                 from public.assessments where assessed_at > current_date - interval '12 months'
                 group by 1) m)
  );
end $$;

create or replace function public.wipe_demo() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  delete from public.children where is_demo;
  delete from public.leads where is_demo;
end $$;

-- ───────────── storage: private media bucket (photos + generated videos) ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 52428800,
        array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime']);

create policy media_read on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select public.is_staff()));
create policy media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select public.is_staff()));
create policy media_update on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select public.is_staff()));
create policy media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select public.is_staff()));

-- ───────────── hardening ─────────────
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_profile() from public, anon, authenticated;
revoke execute on function public.score_atec() from public, anon, authenticated;
revoke execute on function public.touch_updated() from public, anon, authenticated;
revoke execute on function public.wipe_demo() from public, anon;
revoke execute on function public.admin_stats() from public, anon;
grant execute on function public.public_stats() to anon, authenticated;
