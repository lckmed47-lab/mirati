// ATEC — Autism Treatment Evaluation Checklist (Rimland & Edelson, Autism Research Institute).
// Short Arabic labels written for this app. Scores: higher = more severe.

export const AXES = [
  {
    n: 1, key: 's1', from: 1, to: 14, max: 28, color: '#8b7cff',
    title: 'التواصل اللفظي', sub: 'اللغة والحديث', emoji: '🗣️',
    scale: [['لا تنطبق', 2], ['تنطبق إلى حد ما', 1], ['تنطبق تماماً', 0]],
    targets: 'قصور في اتباع الأوامر البسيطة (3) وصعوبة التعبير عن الحاجات (9)',
    intervention: 'دمج التوجيه الصوتي المبسط مع الفيديو الذاتي: الطفل يطلب الماء بكلمة صحيحة فيربط الفعل الحركي بالكلمة.',
  },
  {
    n: 2, key: 's2', from: 15, to: 34, max: 40, color: '#ff8fb1',
    title: 'الاجتماعية', sub: 'التفاعل مع الآخرين', emoji: '🤝',
    scale: [['لا تصفه', 0], ['تصفه إلى حد ما', 1], ['تصفه تماماً', 2]],
    targets: 'العجز عن التقليد (24)، ندرة الابتسام (31)، عدم التلويح (27)، عدم تحية الوالدين (22)',
    intervention: 'تجاوز عقبة تقليد الآخرين: الطفل يقلّد نفسه وهو يبتسم ويلوّح، فتخلق الألفة البصرية دافعاً للمحاكاة.',
  },
  {
    n: 3, key: 's3', from: 35, to: 52, max: 36, color: '#4fd1c5',
    title: 'الإدراك والوعي', sub: 'الحسي والمعرفي', emoji: '🧠',
    scale: [['لا تصفه', 2], ['تصفه إلى حد ما', 1], ['تصفه تماماً', 0]],
    targets: 'ارتداء الملابس (48)، الرسم والتلوين (39)، التعبيرات الوجهية (41)، مقابل قوة مشاهدة الصور (38)',
    intervention: 'استثمار القوة البصرية: الشاشة تتحول من ترفيه سلبي إلى أداة تدريب نشطة خطوة بخطوة.',
  },
  {
    n: 4, key: 's4', from: 53, to: 77, max: 75, color: '#ffb35c',
    title: 'الصحة والسلوك', sub: 'الحالة الجسمية', emoji: '🌿',
    scale: [['ليست مشكلة', 0], ['بسيطة', 1], ['متوسطة', 2], ['شديدة', 3]],
    targets: 'الانتقائية الغذائية (59–60)، التمسك بالروتين (71)، القلق ونوبات الغضب (29، 67)',
    intervention: 'إدخال السلوكيات الجديدة ضمن إطار بصري مألوف للطفل يقلل مقاومته للتغيير ويخفف التوتر.',
  },
]

export const ITEMS = [
  // 1 — التواصل
  'يعرف اسمه', 'يستجيب لـ «لا» أو «توقف»', 'يتبع بعض الأوامر', 'يستعمل كلمة واحدة (لا، أكل، ماء…)',
  'يستعمل كلمتين معاً', 'يستعمل ثلاث كلمات معاً', 'يعرف 10 كلمات أو أكثر', 'يستعمل جملاً من 4 كلمات أو أكثر',
  'يشرح ما يريده', 'يطرح أسئلة ذات معنى', 'كلامه ذو معنى ومرتبط بالموقف', 'يستعمل عدة جمل متتابعة',
  'يُجري حواراً جيداً نسبياً', 'قدرته على التواصل طبيعية لسنّه',
  // 2 — الاجتماعية
  'يبدو منغلقاً لا يمكن الوصول إليه', 'يتجاهل الآخرين', 'لا ينتبه عندما يُخاطَب', 'غير متعاون ومقاوم',
  'لا يتواصل بالعين', 'يفضّل أن يُترك وحيداً', 'لا يُظهر المودة', 'لا يحيّي والديه', 'يتجنب الاحتكاك بالآخرين',
  'لا يقلّد', 'يكره أن يُحضَن', 'لا يشارك ولا يُري الآخرين', 'لا يلوّح للوداع', 'معارض وغير مطيع',
  'نوبات غضب', 'ليس له أصدقاء', 'نادراً ما يبتسم', 'غير حساس لمشاعر الآخرين', 'لا يهتم بأن يكون محبوباً',
  'لا يبالي بمغادرة والديه',
  // 3 — الإدراك
  'يستجيب لاسمه', 'يستجيب للمدح', 'ينظر إلى الأشخاص والحيوانات', 'ينظر إلى الصور والتلفاز',
  'يرسم ويلوّن', 'يلعب بالألعاب بطريقة ملائمة', 'تعبيرات وجهه ملائمة', 'يفهم القصص في التلفاز',
  'يفهم الشروحات', 'واعٍ بمحيطه', 'واعٍ بالخطر', 'يُظهر خيالاً', 'يبادر بالأنشطة', 'يرتدي ملابسه بنفسه',
  'فضولي ومهتم', 'يستكشف', 'منتبه وغير شارد', 'ينظر حيث ينظر الآخرون',
  // 4 — الصحة والسلوك
  'التبول الليلي', 'التبول في الملابس', 'التبرز في الملابس', 'إسهال', 'إمساك', 'مشاكل النوم',
  'يأكل كثيراً جداً أو قليلاً جداً', 'نظام غذائي محدود جداً', 'فرط الحركة', 'خمول', 'يؤذي نفسه',
  'يؤذي الآخرين', 'مُخرّب', 'حساس للأصوات', 'قلق وخائف', 'حزين ويبكي', 'نوبات صرع', 'كلام وسواسي',
  'تمسك صارم بالروتين', 'يصرخ', 'يطلب ثبات كل شيء', 'كثير الهيجان', 'لا يحس بالألم',
  'متعلق بأشياء أو مواضيع معينة', 'حركات متكررة (هزّ، رفرفة…)',
]

export const axisOf = (i /* 1-based */) => AXES.find(a => i >= a.from && i <= a.to)

export function scoreAnswers(answers) {
  const s = { s1: 0, s2: 0, s3: 0, s4: 0 }
  answers.forEach((v, idx) => { if (v != null) s[axisOf(idx + 1).key] += v })
  return { ...s, total: s.s1 + s.s2 + s.s3 + s.s4 }
}

export const MAX_TOTAL = 179

// Relative severity per axis (0..1) → which axis to target first.
export function priorities(scores) {
  return AXES.map(a => ({ ...a, value: scores?.[a.key] ?? 0, ratio: (scores?.[a.key] ?? 0) / a.max }))
    .sort((x, y) => y.ratio - x.ratio)
}

// Hyper-personalization engine: rank skills by how severe the ATEC items they target are for this child.
export function recommendSkills(skills, answers, scores, n = 4) {
  const pr = Object.fromEntries(priorities(scores).map(a => [a.n, a.ratio]))
  return skills
    .map(s => {
      const itemSev = (s.atec_items || []).reduce((acc, i) => {
        const v = answers?.[i - 1]; const mx = i <= 52 ? 2 : 3
        return acc + (v == null ? 0 : v / mx)
      }, 0) / Math.max(1, (s.atec_items || []).length)
      return { ...s, score: itemSev * 0.6 + (pr[s.axis] || 0) * 0.4 }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
}

export const STATUS = {
  requested: { label: 'طلب جديد', color: '#8b93a7' },
  scripting: { label: 'كتابة السيناريو', color: '#8b7cff' },
  generating: { label: 'توليد بالذكاء الاصطناعي', color: '#4fa8ff' },
  review: { label: 'مراجعة المعالج', color: '#ffb35c' },
  ready: { label: 'جاهز للطفل', color: '#34c38f' },
  rejected: { label: 'مرفوض', color: '#f46a6a' },
}
export const PIPELINE = ['requested', 'scripting', 'generating', 'review', 'ready']

export function draftScenes(childName, skill) {
  const first = (childName || 'الطفل').split(' ')[0]
  const d = skill?.duration_sec || 45
  return [
    { t: `تمهيد: ${first} في مكانه المألوف بالبيت، موسيقى هادئة`, sec: 6 },
    { t: `نموذج: ${first} يبدأ «${skill?.title || 'المهارة'}» بثقة`, sec: Math.round((d - 14) / 2) },
    { t: `إتقان: ${first} يُكمل الخطوات حتى النهاية دون مساعدة`, sec: Math.round((d - 14) / 2) },
    { t: `تعزيز: ${first} يبتسم، تصفيق وصوت الوالدين «أحسنت!»`, sec: 8 },
  ]
}
