-- =====================================================================
--  008 · مرآتي تنتقل إلى مشروع Supabase الموحّد (qbhqtkxpqjdqctmqnmza) في schema: mirati
--  تُطبَّق 001→007 كما هي على public الفارغة في المشروع المضيف، ثم:
--    - shared.adopt_public: نقل كل شيء إلى mirati + إعادة كتابة الدوال
--    - سياسة RESTRICTIVE "app_isolation" على كل جدول (عضوية mirati إلزامية، تشمل Realtime)
--    - trigger إنشاء الملف الشخصي يعمل فقط لمستخدمي mirati
--    - bucket "media" مسجّل باسم mirati
--  من الآن: كل migration جديدة داخل mirati.<table>، وأي جدول جديد → select shared.isolate_schema('mirati');
-- =====================================================================
select shared.adopt_public('mirati');
insert into shared.buckets (bucket_id, app) values ('media', 'mirati') on conflict do nothing;
