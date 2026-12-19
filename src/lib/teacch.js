// TEACCH-inspired skills profile (structured teaching).
// Six areas inspired by the TEACCH approach and its developmental profile; the 36 items are our own wording
// (not the copyrighted PEP-3 items). Scoring follows the TEACCH idea: pass / emerging / not yet —
// EMERGING skills are the best teaching targets, because the child is almost there.

export const DOMAINS = [
  { d: 1, key: 'perc', title: 'الإدراك والمطابقة', short: 'المطابقة', emoji: '🔺', color: '#7c6cf2', sub: 'المطابقة، الفرز، فهم الصور' },
  { d: 2, key: 'imit', title: 'التقليد', short: 'التقليد', emoji: '👏', color: '#26c6da', sub: 'تقليد الحركات والأفعال والفيديو' },
  { d: 3, key: 'fine', title: 'الحركة الدقيقة والتآزر', short: 'الحركة الدقيقة', emoji: '✏️', color: '#f06292', sub: 'اليدان، القلم، الخرز، المقص' },
  { d: 4, key: 'self', title: 'الاستقلالية والعناية بالذات', short: 'الاستقلالية', emoji: '🧼', color: '#34c38f', sub: 'النظافة، الأكل، اللباس، الترتيب' },
  { d: 5, key: 'comm', title: 'التواصل والفهم', short: 'التواصل', emoji: '🖼️', color: '#ffb300', sub: 'فهم الأوامر، الطلب بالصور، «أولاً ثم»' },
  { d: 6, key: 'work', title: 'العمل المستقل والروتين', short: 'العمل المستقل', emoji: '📋', color: '#ff8a65', sub: 'الجدول البصري، نظام العمل، الانتقال' },
]

export const ITEMS = [
  // 1 · الإدراك والمطابقة
  'يطابق شيئين متماثلين', 'يطابق الألوان', 'يطابق الأشكال', 'يفرز الأشياء حسب النوع', 'يطابق الصورة بالشيء الحقيقي', 'يركّب لغزاً بسيطاً من 3 قطع',
  // 2 · التقليد
  'يقلّد حركة يد (تصفيق، تلويح)', 'يقلّد استعمال شيء (يدحرج كرة)', 'يقلّد صوتاً أو كلمة', 'يقلّد تعبير الوجه', 'يقلّد سلسلة من حركتين', 'يقلّد ما يراه في فيديو',
  // 3 · الحركة الدقيقة
  'يضع المكعبات فوق بعضها', 'يمسك القلم ويخطّط', 'يدخل الخرز في خيط', 'يقصّ بالمقص', 'يفتح علبة ويغلقها', 'ينسخ خطاً أو دائرة',
  // 4 · الاستقلالية
  'يغسل يديه', 'يأكل بالملعقة', 'يخلع حذاءه ويلبسه', 'يستعمل المرحاض', 'يرتدي قميصه', 'يرتّب أغراضه بعد اللعب',
  // 5 · التواصل والفهم
  'يستجيب لاسمه', 'يتبع أمراً من خطوة واحدة', 'يشير إلى ما يريد', 'يطلب ببطاقة صورة', 'يفهم بطاقة «أولاً… ثم…»', 'يسمّي أشياء مألوفة',
  // 6 · العمل المستقل
  'يتبع جدولاً بصرياً من 3 صور', 'ينجز مهمة ويضعها في «انتهى»', 'يعمل وحده 5 دقائق', 'ينتقل بين نشاطين بهدوء', 'ينتظر دوره', 'يلعب بلعبة بطريقة صحيحة',
]

export const SCALE = [
  { v: 0, label: 'ناجح', short: '✓', color: '#34c38f', hint: 'ينجزه وحده' },
  { v: 1, label: 'ناشئ', short: '◐', color: '#ffb300', hint: 'ينجزه بمساعدة — هدف التعليم' },
  { v: 2, label: 'لم ينجح بعد', short: '✗', color: '#e5484d', hint: 'لا ينجزه حتى بمساعدة' },
]

export const domainOf = i => Math.floor(i / 6) + 1 // 0-based item index → area 1..6

export function profileOf(answers) {
  return DOMAINS.map(D => {
    const part = answers.slice((D.d - 1) * 6, D.d * 6)
    return { ...D, pass: part.filter(a => a === 0).length, emerging: part.filter(a => a === 1).length, fail: part.filter(a => a === 2).length }
  })
}

// TEACCH principle: teach the emerging skills first, then the ones not yet acquired.
export function recommendTeacch(skills, answers, n = 4) {
  if (!answers?.length) return []
  return skills.filter(s => s.teacch_domain).map(s => {
    const items = (s.teacch_items || []).map(i => answers[i - 1]).filter(a => a != null)
    const own = items.length ? Math.max(...items.map(a => a === 1 ? 2 : a === 2 ? 1 : 0)) : 0 // emerging scores highest
    const part = answers.slice((s.teacch_domain - 1) * 6, s.teacch_domain * 6)
    const area = part.reduce((t, a) => t + (a === 1 ? 2 : a === 2 ? 1 : 0), 0) / 12
    return { ...s, sc: own * .6 / 2 + area * .4 }
  }).filter(s => s.sc > 0).sort((a, b) => b.sc - a.sc).slice(0, n)
}

export const FRAMEWORK = { atec: ['ATEC', '#7c6cf2'], teacch: ['TEACCH', '#ff8a65'], both: ['ATEC + TEACCH', '#26a69a'] }
