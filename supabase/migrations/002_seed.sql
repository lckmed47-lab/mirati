-- Skills library (from the ATEC ↔ self-modeling table) + demo data (is_demo = true, wiped in one click)
insert into public.skills (axis, title, description, atec_items, emoji, duration_sec) values
 (1, 'أطلب الماء بكلمة واضحة', 'الطفل يرى نفسه يقترب من والده ويقول «ماء» ثم يشرب بسعادة. ربط الفعل الحركي بالكلمة في سياق بصري واضح.', '{3,9}', '💧', 40),
 (1, 'أطلب الطعام', 'الطفل يشير إلى الطبق ويقول «أريد» بصوت هادئ، ثم يتلقى طعامه. توجيه صوتي مبسط مدمج بالفيديو.', '{3,9}', '🍽️', 45),
 (1, 'أتبع أمراً بسيطاً', 'الطفل يسمع «أعطني الكرة» فيلتقطها ويقدّمها. تدريب على اتباع الأوامر البسيطة خطوة بخطوة.', '{3}', '⚽', 35),
 (2, 'أبتسم وألوّح للوداع', 'الطفل يرى نفسه يبتسم ويلوّح بيده عند خروج والده. الألفة البصرية مع صورته تدفعه للمحاكاة.', '{27,31}', '👋', 30),
 (2, 'أحيّي والديّ', 'الطفل يركض نحو أمه عند عودتها ويقول «مرحباً». تعميم سلوك التحية في البيت.', '{22}', '🤗', 30),
 (2, 'أقلّد حركة بسيطة', 'الطفل يقلّد التصفيق ثم رفع اليدين. تجاوز عقبة تقليد الآخرين عبر تقليد نفسه أولاً.', '{24}', '👏', 35),
 (3, 'أرتدي ملابسي وحدي', 'تسلسل مصوّر: القميص ثم البنطال ثم الحذاء، والطفل ينجز كل خطوة بنفسه ويبتسم في النهاية.', '{48}', '👕', 60),
 (3, 'أمسك القلم وأرسم', 'الطفل يمسك القلم بالطريقة الصحيحة ويرسم دائرة ثم يلوّنها. تمهيد للكتابة.', '{38,39}', '🖍️', 50),
 (3, 'أعبّر عن مشاعري بوجهي', 'الطفل يرى وجهه سعيداً، ثم متفاجئاً، ثم هادئاً مع اسم كل شعور. تعبيرات وجهية ملائمة.', '{41}', '😊', 40),
 (4, 'أجرّب طعاماً جديداً', 'الطفل يتذوّق قطعة جزر لأول مرة ويبتسم. إطار بصري مألوف يقلّل مقاومة التغيير.', '{59,60}', '🥕', 45),
 (4, 'آداب الأكل والشرب', 'الطفل يجلس على الطاولة، يستعمل الملعقة، ويشرب من الكأس بهدوء.', '{59,60}', '🥄', 50),
 (4, 'أهدأ عندما يتغير الروتين', 'الطفل يرى نفسه يتنفس بعمق ويعدّ إلى خمسة عندما يتغير البرنامج. خفض التوتر ونوبات الغضب.', '{29,67,71}', '🌿', 55),
 (4, 'أغسل يديّ', 'تسلسل: فتح الصنبور، الصابون، الفرك، الشطف، التجفيف — والطفل ينجزه بثقة.', '{53}', '🧼', 45),
 (3, 'أرتّب ألعابي', 'الطفل يضع الألعاب في الصندوق واحدة تلو الأخرى ثم يصفّق لنفسه.', '{43}', '🧸', 40);

do $$
declare
  kids text[][] := array[
    array['أنس بن علي','m','#7c6cf2','السيدة فاطمة'],
    array['ياسمين قاسمي','f','#ff8a65','السيد كريم'],
    array['إلياس مرابط','m','#26c6da','السيدة نور'],
    array['مريم بوزيد','f','#f06292','السيد سمير'],
    array['آدم شريف','m','#66bb6a','السيدة أمينة'],
    array['سلمى حداد','f','#ffb300','السيد يوسف']
  ];
  k int; j int; i int; cid uuid; sev float; ans smallint[]; mx int;
  st text[] := array['ready','ready','review','generating','scripting','requested','ready','rejected'];
begin
  perform setseed(0.42);
  for k in 1..array_length(kids, 1) loop
    insert into public.children (full_name, gender, color, parent_name, parent_phone, birth_date, notes, is_demo)
    values (kids[k][1], kids[k][2], kids[k][3], kids[k][4], '0550 ' || (100000 + k * 13579 % 899999)::text,
            current_date - ((4 + k % 4) * 365 + k * 40), 'ملف تجريبي — يمكن حذفه من لوحة التحكم.', true)
    returning id into cid;

    sev := 0.55 + random() * 0.35;
    for j in 0..3 loop
      ans := '{}';
      for i in 1..77 loop
        mx := case when i <= 52 then 2 else 3 end;
        ans := ans || least(mx, floor(random() * (mx + 1) * sev))::smallint;
      end loop;
      insert into public.assessments (child_id, assessed_at, answers, rater, note)
      values (cid, current_date - (9 - j * 3) * 30, ans, case when j % 2 = 0 then 'joint' else 'therapist' end,
              case j when 0 then 'التقييم الأولي قبل بدء الفيديوهات' else 'إعادة القياس بعد ' || (j * 3) || ' أشهر' end);
      sev := sev * (0.86 + random() * 0.08);
    end loop;

    for j in 1..3 loop
      insert into public.video_jobs (child_id, skill_id, status, priority, script, scenes, views, is_demo, created_at, updated_at)
      select cid, s.id, st[1 + ((k + j) % 8)], 1 + (k + j) % 3,
             'فيديو «' || s.title || '» بطولة ' || kids[k][1] || '.',
             jsonb_build_array(
               jsonb_build_object('t', 'تمهيد: ' || split_part(kids[k][1], ' ', 1) || ' في مكانه المألوف', 'sec', 8),
               jsonb_build_object('t', 'الأداء: ' || s.title, 'sec', s.duration_sec - 16),
               jsonb_build_object('t', 'التعزيز: تصفيق وابتسامة', 'sec', 8)),
             (random() * 60)::int, true,
             now() - ((k * 7 + j * 3) || ' days')::interval, now() - ((k + j) || ' days')::interval
      from public.skills s order by s.id offset ((k * 3 + j * 5) % 14) limit 1;
    end loop;
  end loop;

  insert into public.leads (full_name, email, phone, kind, wilaya, message, status, is_demo, created_at) values
   ('خديجة بلقاسم', 'khadija@example.com', null, 'parent', 'الجزائر', 'ابني عمره 5 سنوات، كيف نبدأ؟', 'new', true, now() - interval '2 hours'),
   ('د. رشيد عمراني', null, '0661 22 33 44', 'therapist', 'وهران', 'أعمل في عيادة أرطوفونيا وأرغب بتجربة المنصة.', 'contacted', true, now() - interval '1 day'),
   ('جمعية الأمل للتوحد', 'contact@example.org', null, 'center', 'قسنطينة', 'نتكفّل بـ 40 طفلاً ونرغب بشراكة.', 'new', true, now() - interval '3 days'),
   ('سعاد مزياني', null, '0770 11 22 33', 'parent', 'سطيف', null, 'enrolled', true, now() - interval '6 days');
end $$;
