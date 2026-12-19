import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { DOMAINS, ITEMS, recommendTeacch } from '../../lib/teacch.js'
import { Icon, useToast, fmtDate } from '../ui.jsx'
import { SkillArt } from '../art.jsx'
import { TeacchBars } from './TeacchForm.jsx'
import { profileOf } from '../../lib/teacch.js'

/* ───────── TEACCH profile + recommendations in the child's file ───────── */
export function TeacchSection({ k, ta, skills, vids, makeVideo, busySkill }) {
  const last = ta.at(-1), first = ta[0]
  if (!last) {
    return (
      <section className="card teacch-card">
        <div className="card-h"><h2>🧩 ملف تيتش (التعليم المنظَّم)</h2></div>
        <p className="muted">قيّم 36 مهارة في 6 مجالات (المطابقة، التقليد، الحركة الدقيقة، الاستقلالية، التواصل، العمل المستقل). يقترح المحرّك بعدها فيديوهات للمهارات الناشئة، وتبني له جدولاً بصرياً.</p>
        <Link className="btn" to={`/children/${k.id}/teacch`}>بدء ملف تيتش</Link>
      </section>
    )
  }
  const prof = profileOf(last.answers)
  const emergingItems = last.answers.map((a, i) => a === 1 ? i : -1).filter(i => i >= 0)
  const recs = recommendTeacch(skills, last.answers)
  const gain = first && ta.length > 1 ? last.pass - first.pass : null
  return (
    <section className="grid-2">
      <div className="card teacch-card">
        <div className="card-h"><h2>🧩 ملف تيتش</h2><Link className="lnk" to={`/children/${k.id}/teacch`}>تقييم جديد ←</Link></div>
        <div className="t-kpis">
          <span><b>{last.pass}<small>/36</small></b>مهارة مكتسبة</span>
          <span className="em"><b>{last.emerging}</b>ناشئة (للتعليم)</span>
          <span><b dir="ltr">{gain == null ? '—' : (gain > 0 ? '+' : '') + gain}</b>منذ أول ملف</span>
        </div>
        <TeacchBars profile={prof} />
        {emergingItems.length > 0 && <>
          <h3 className="t-h3">◐ المهارات الناشئة — ابدأ بها</h3>
          <div className="t-chips">{emergingItems.slice(0, 8).map(i => <span key={i} style={{ '--c': DOMAINS[Math.floor(i / 6)].color }}>{ITEMS[i]}</span>)}</div>
        </>}
        <p className="hint">آخر ملف: {fmtDate(last.assessed_at)} · {ta.length} ملف</p>
      </div>
      <div className="card engine-card">
        <div className="card-h"><h2>✨ فيديوهات تيتش المقترحة</h2><span className="hint">للمهارات الناشئة أولاً</span></div>
        {recs.length ? <ul className="rec-list">{recs.map(s => {
          const D = DOMAINS[s.teacch_domain - 1]
          const exists = vids.some(v => v.skill?.id === s.id && v.status !== 'rejected')
          return (
            <li key={s.id} style={{ '--c': D.color }}>
              <SkillArt skill={s} size={46} />
              <span className="rec-t"><b>{s.title}</b><small>{D.emoji} {D.short}{s.framework === 'both' ? ' · ATEC أيضاً' : ''}</small></span>
              <span className="rec-m">{Math.round(s.sc * 100)}%</span>
              <button className="btn sm" disabled={exists || busySkill === s.id} onClick={() => makeVideo(s)}>{exists ? 'موجود' : busySkill === s.id ? <span className="spinner" /> : 'أنشئ فيديو'}</button>
            </li>
          )
        })}</ul> : <p className="muted">لا مهارات ناشئة أو غير مكتسبة مرتبطة بالمكتبة — ممتاز!</p>}
      </div>
    </section>
  )
}

/* ───────── visual schedule (picture cards, in order) ───────── */
const TEMPLATES = {
  'روتين الصباح': [['أستيقظ', '🛏️'], ['أغسل يديّ', '🧼'], ['أفطر', '🍳'], ['أرتدي ملابسي', '👕'], ['أحمل حقيبتي', '🎒']],
  'بعد المدرسة': [['أخلع حذائي', '👟'], ['أغسل يديّ', '🧼'], ['أتغدّى', '🍽️'], ['أرتاح', '🛋️'], ['ألعب', '🧸']],
  'جلسة عمل (تيتش)': [['أنظر إلى جدولي', '📋'], ['مهمة المطابقة', '🔺'], ['مهمة الخرز', '📿'], ['أضع المهام في «انتهى»', '📦'], ['مكافأة!', '⭐']],
  'وقت النوم': [['أرتّب ألعابي', '🧸'], ['أستحمّ', '🛁'], ['أغسل أسناني', '🪥'], ['قصة', '📖'], ['أنام', '🌙']],
}
const ICONS = ['🛏️', '🧼', '🍳', '👕', '🎒', '👟', '🍽️', '🛋️', '🧸', '📋', '🔺', '📿', '📦', '⭐', '🛁', '🪥', '📖', '🌙', '🚗', '🏫', '🚽', '💧', '🎨', '⚽', '📺', '🍎', '🙏', '🤗']
const uid = () => Math.random().toString(36).slice(2, 9)

export function ScheduleEditor({ k, skills }) {
  const toast = useToast()
  const [items, setItems] = useState(null)
  const [title, setTitle] = useState('جدولي اليوم')
  const [add, setAdd] = useState({ label: '', emoji: '⭐', skill_id: '' })
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    supabase.from('schedules').select('title, items').eq('child_id', k.id).maybeSingle()
      .then(({ data }) => { setItems(data?.items || []); if (data?.title) setTitle(data.title) })
  }, [k.id])

  const change = fn => { setItems(fn); setDirty(true) }
  const move = (i, d) => change(a => { const n = [...a]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n })
  function addCard() {
    const sk = skills.find(s => String(s.id) === add.skill_id)
    const label = add.label.trim() || sk?.title
    if (!label) return toast('اكتب اسم البطاقة أو اختر مهارة', 'err')
    if ((items || []).length >= 12) return toast('12 بطاقة كحدّ أقصى', 'err')
    change(a => [...a, { id: uid(), label: label.slice(0, 40), emoji: sk?.emoji || add.emoji, skill_id: sk?.id || null }])
    setAdd({ label: '', emoji: '⭐', skill_id: '' })
  }
  function useTemplate(name) {
    if ((items || []).length && !confirm('استبدال الجدول الحالي بهذا القالب؟')) return
    change(() => TEMPLATES[name].map(([label, emoji]) => {
      const sk = skills.find(s => s.title.includes(label.replace(/^أ/, '')) || label.includes(s.title))
      return { id: uid(), label, emoji, skill_id: sk?.id || null }
    }))
    setTitle(name); setDirty(true)
  }
  async function save() {
    setBusy(true)
    const { error } = await supabase.from('schedules').upsert({ child_id: k.id, title: title.trim() || 'جدولي اليوم', items, updated_at: new Date().toISOString() })
    setBusy(false)
    if (error) return toast(error.message, 'err')
    setDirty(false); toast(k.parent_id ? 'حُفظ الجدول ✓ ظهر الآن في تطبيق وليّ الأمر' : 'حُفظ الجدول ✓ (اربط حساب وليّ الأمر ليراه في تطبيقه)')
  }

  if (!items) return null
  return (
    <section className="card schedule-card">
      <div className="card-h"><h2>📋 الجدول البصري</h2><span className="hint">يظهر لوليّ الأمر كبطاقات صور</span></div>
      <div className="sch-templates">{Object.keys(TEMPLATES).map(t => <button key={t} className="chip-btn" onClick={() => useTemplate(t)}>{t}</button>)}</div>
      <label className="fld"><span>عنوان الجدول</span><input value={title} maxLength={80} onChange={e => { setTitle(e.target.value); setDirty(true) }} /></label>
      {items.length ? (
        <ol className="sch-list">{items.map((it, i) => (
          <li key={it.id}>
            <span className="sch-n">{i + 1}</span>
            <SkillArt skill={{ emoji: it.emoji, title: it.label, axis: 1 }} size={44} />
            <span className="sch-t"><b>{it.label}</b>{it.skill_id && <small>🎬 مرتبط بفيديو المهارة</small>}</span>
            <button className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="أعلى">↑</button>
            <button className="icon-btn" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="أسفل">↓</button>
            <button className="icon-btn danger" onClick={() => change(a => a.filter(x => x.id !== it.id))} aria-label="حذف البطاقة"><Icon name="trash" size={16} /></button>
          </li>
        ))}</ol>
      ) : <p className="muted">ابدأ بقالب جاهز أعلاه، أو أضف بطاقاتك.</p>}
      <div className="sch-add">
        <select value={add.skill_id} onChange={e => setAdd({ ...add, skill_id: e.target.value })} aria-label="مهارة">
          <option value="">بطاقة حرّة (بدون فيديو)</option>
          {skills.map(s => <option key={s.id} value={s.id}>{s.emoji} {s.title}</option>)}
        </select>
        {!add.skill_id && <>
          <input placeholder="اسم البطاقة، مثلاً: أفطر" value={add.label} maxLength={40} onChange={e => setAdd({ ...add, label: e.target.value })} />
          <div className="sch-icons" role="radiogroup" aria-label="الصورة">{ICONS.map(e => <button key={e} type="button" role="radio" aria-checked={add.emoji === e} onClick={() => setAdd({ ...add, emoji: e })}>{e}</button>)}</div>
        </>}
        <button className="btn ghost" onClick={addCard}><Icon name="plus" size={16} />إضافة بطاقة</button>
      </div>
      <button className="btn block" onClick={save} disabled={busy || !dirty}>{busy ? <span className="spinner" /> : dirty ? 'حفظ الجدول وإرساله لوليّ الأمر' : 'الجدول محفوظ ✓'}</button>
    </section>
  )
}
