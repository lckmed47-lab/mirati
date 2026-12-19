-- 009 · TEACCH (structured teaching) next to ATEC — in the hub schema «mirati»:
--   • skills can belong to ATEC, TEACCH or both, with a TEACCH area and TEACCH items
--   • a TEACCH-inspired skills profile (6 areas × 6 items, scored pass / emerging / not yet — own wording, not PEP-3 items)
--   • a visual schedule per child, shown to the parent as picture cards

alter table mirati.skills
  add column framework text not null default 'atec' check (framework in ('atec', 'teacch', 'both')),
  add column teacch_domain smallint check (teacch_domain between 1 and 6),
  add column teacch_items smallint[] not null default '{}';

-- ATEC skills that are also classic TEACCH structured tasks
update mirati.skills set framework = 'both', teacch_domain = 4, teacch_items = '{19}' where title = 'أغسل يديّ';
update mirati.skills set framework = 'both', teacch_domain = 4, teacch_items = '{20}' where title = 'آداب الأكل والشرب';
update mirati.skills set framework = 'both', teacch_domain = 4, teacch_items = '{21,23}' where title = 'أرتدي ملابسي وحدي';
update mirati.skills set framework = 'both', teacch_domain = 4, teacch_items = '{24}' where title = 'أرتّب ألعابي';
update mirati.skills set framework = 'both', teacch_domain = 2, teacch_items = '{7,11}' where title = 'أقلّد حركة بسيطة';
update mirati.skills set framework = 'both', teacch_domain = 3, teacch_items = '{14,18}' where title = 'أمسك القلم وأرسم';
update mirati.skills set framework = 'both', teacch_domain = 5, teacch_items = '{26}' where title = 'أتبع أمراً بسيطاً';

-- new TEACCH skills (the ATEC axis is the closest one, so the ATEC engine can use them too)
insert into mirati.skills (axis, title, description, atec_items, emoji, duration_sec, framework, teacch_domain, teacch_items) values
 (3, 'أتبع جدولي البصري', 'الطفل ينظر إلى أول صورة في جدوله، ينجز النشاط، ثم ينقل البطاقة إلى «انتهى» وينتقل للتالية. أساس الاستقلالية في تيتش.', '{42}', '📋', 50, 'teacch', 6, '{31}'),
 (3, 'أنهي مهمّتي وأضعها في «انتهى»', 'نظام العمل: الطفل يأخذ المهمة من اليسار، ينجزها على الطاولة، ويضعها في صندوق «انتهى» على اليمين، ثم يصفّق.', '{43}', '📦', 45, 'teacch', 6, '{32,33}'),
 (4, 'أنتقل بين نشاطين بهدوء', 'بطاقة الانتقال: الطفل يرى بطاقة النشاط التالي، يترك اللعبة بهدوء، ويمشي إلى المكان الجديد.', '{67}', '🔁', 40, 'teacch', 6, '{34}'),
 (2, 'أنتظر دوري', 'الطفل يمسك بطاقة «انتظر»، يعدّ إلى خمسة، ثم يأخذ دوره ويبتسم.', '{29}', '⏳', 35, 'teacch', 6, '{35}'),
 (3, 'أطابق الألوان والأشكال', 'الطفل يضع كل شكل على صورته المطابقة: الأحمر مع الأحمر، الدائرة مع الدائرة.', '{37}', '🔺', 40, 'teacch', 1, '{2,3}'),
 (3, 'أفرز الأشياء في مكانها', 'الطفل يضع الملاعق في علبة والأكواب في علبة أخرى. فرز بصري منظّم.', '{43}', '🗂️', 40, 'teacch', 1, '{4,5}'),
 (1, 'أطلب ببطاقة الصورة', 'الطفل يأخذ بطاقة صورة الشيء الذي يريده، يعطيها لأمه، فيحصل عليه. تواصل وظيفي بالصور.', '{3,9}', '🖼️', 35, 'teacch', 5, '{28}'),
 (1, 'أفهم «أولاً… ثم…»', 'بطاقتان: «أولاً» نغسل اليدين، «ثم» نأكل. الطفل يرى الترتيب وينجز الأول ليحصل على الثاني.', '{3}', '1️⃣', 40, 'teacch', 5, '{29}'),
 (3, 'أدخل الخرز في الخيط', 'الطفل يمسك الخيط بيد والخرزة باليد الأخرى ويدخلها حبة حبة. حركة دقيقة وتآزر بصري.', '{38}', '📿', 45, 'teacch', 3, '{15}');

-- TEACCH profile: 36 answers, 0 = pass, 1 = emerging (with help), 2 = not yet
create table mirati.teacch_assessments (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references mirati.children(id) on delete cascade,
  assessed_at date not null default current_date,
  answers smallint[] not null check (array_length(answers, 1) = 36),
  pass smallint not null default 0,
  emerging smallint not null default 0,
  profile jsonb not null default '[]',
  note text check (char_length(note) <= 1000),
  assessor_id uuid default auth.uid() references mirati.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table mirati.teacch_assessments enable row level security;
create index teacch_assessments_child_idx on mirati.teacch_assessments (child_id, assessed_at desc);
create index teacch_assessments_assessor_idx on mirati.teacch_assessments (assessor_id);

create or replace function mirati.score_teacch() returns trigger
language plpgsql set search_path = mirati as $$
begin
  if exists (select 1 from unnest(new.answers) a where a is null or a not between 0 and 2) then
    raise exception 'TEACCH answers must be 0, 1 or 2';
  end if;
  select count(*) filter (where a = 0), count(*) filter (where a = 1) into new.pass, new.emerging from unnest(new.answers) a;
  select jsonb_agg(jsonb_build_object('d', d,
           'pass', (select count(*) from unnest(new.answers[(d - 1) * 6 + 1:d * 6]) a where a = 0),
           'emerging', (select count(*) from unnest(new.answers[(d - 1) * 6 + 1:d * 6]) a where a = 1)) order by d)
    into new.profile from generate_series(1, 6) d;
  return new;
end $$;
create trigger score_teacch before insert or update on mirati.teacch_assessments
  for each row execute function mirati.score_teacch();

create policy teacch_select on mirati.teacch_assessments for select to authenticated
  using ((select mirati.is_staff()) or mirati.is_parent_of(child_id));
create policy teacch_insert on mirati.teacch_assessments for insert to authenticated with check ((select mirati.is_staff()));
create policy teacch_update on mirati.teacch_assessments for update to authenticated
  using ((select mirati.is_staff())) with check ((select mirati.is_staff()));
create policy teacch_delete on mirati.teacch_assessments for delete to authenticated using ((select mirati.is_staff()));

-- visual schedule: ordered picture cards, one schedule per child
create table mirati.schedules (
  child_id uuid primary key references mirati.children(id) on delete cascade,
  title text not null default 'جدولي اليوم' check (char_length(title) <= 80),
  items jsonb not null default '[]' check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 12),
  updated_at timestamptz not null default now()
);
alter table mirati.schedules enable row level security;
create policy schedules_select on mirati.schedules for select to authenticated
  using ((select mirati.is_staff()) or mirati.is_parent_of(child_id));
create policy schedules_write on mirati.schedules for insert to authenticated with check ((select mirati.is_staff()));
create policy schedules_update on mirati.schedules for update to authenticated
  using ((select mirati.is_staff())) with check ((select mirati.is_staff()));
create policy schedules_delete on mirati.schedules for delete to authenticated using ((select mirati.is_staff()));
alter publication supabase_realtime add table mirati.schedules;

-- hub rule: every new mirati table gets the app-isolation policies
select shared.isolate_schema('mirati');

-- new tables don't inherit the API grants in the hub
grant select, insert, update, delete on mirati.teacch_assessments, mirati.schedules to authenticated;
grant all on mirati.teacch_assessments, mirati.schedules to service_role;
