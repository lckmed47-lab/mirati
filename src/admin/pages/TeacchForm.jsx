import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { DOMAINS, ITEMS, SCALE, profileOf } from '../../lib/teacch.js'
import { Icon, Skel, useToast } from '../ui.jsx'
import { KidFace } from '../art.jsx'

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/* TEACCH-inspired skills profile: 6 areas × 6 items, pass / emerging / not yet */
export default function TeacchForm() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const [k, setK] = useState(null)
  const [last, setLast] = useState(null)
  const [ans, setAns] = useState(() => Array(36).fill(null))
  const [step, setStep] = useState(0)
  const [meta, setMeta] = useState({ assessed_at: ymd(new Date()), note: '' })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    Promise.all([
      supabase.from('children').select('id, full_name, color, gender').eq('id', id).maybeSingle(),
      supabase.from('teacch_assessments').select('answers').eq('child_id', id).order('assessed_at', { ascending: false }).limit(1),
    ]).then(([c, a]) => { setK(c.data || false); setLast(a.data?.[0]?.answers || null) })
  }, [id])

  const prof = useMemo(() => profileOf(ans), [ans])
  const done = ans.filter(v => v != null).length
  const D = DOMAINS[step]
  const areaDone = i => ans.slice(i * 6, i * 6 + 6).every(v => v != null)
  const setItem = (i, v) => setAns(a => { const n = [...a]; n[i] = v; return n })

  async function save() {
    const missing = ans.findIndex(v => v == null)
    if (missing >= 0) {
      setStep(Math.floor(missing / 6)); toast(`البند ${missing + 1} بلا إجابة`, 'err')
      setTimeout(() => document.getElementById(`ti${missing + 1}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
      return
    }
    setBusy(true)
    const { error } = await supabase.from('teacch_assessments').insert({ child_id: id, answers: ans, assessed_at: meta.assessed_at, note: meta.note.trim() || null })
    setBusy(false)
    if (error) return toast(error.message, 'err')
    toast(`تم حفظ ملف تيتش — ${ans.filter(a => a === 1).length} مهارة ناشئة جاهزة للتعليم`)
    nav(`/children/${id}`)
  }

  if (k === false) return <p className="muted">الملف غير موجود.</p>
  if (!k) return <Skel h={400} r={24} />

  return (
    <>
      <Link to={`/children/${id}`} className="crumb"><Icon name="back" size={16} />{k.full_name}</Link>
      <header className="ph">
        <div className="ph-row"><KidFace child={k} size={52} /><div><h1>ملف تيتش (TEACCH)</h1><p className="muted">التعليم المنظَّم · 6 مجالات · 36 مهارة · {k.full_name}</p></div></div>
        {last && <button className="btn ghost" onClick={() => { setAns([...last]); toast('تم نسخ آخر ملف — عدّل ما تغيّر') }}>نسخ آخر ملف</button>}
      </header>
      <p className="teacch-intro">💡 في تيتش نعلّم أولاً المهارات <b>الناشئة</b>: التي ينجزها الطفل بمساعدة. هي الأقرب للنجاح، والمحرّك يقترح لها فيديوهات.</p>

      <div className="assess">
        <div className="assess-main">
          <div className="steps teacch-steps" role="tablist" aria-label="مجالات تيتش">
            {DOMAINS.map((a, i) => (
              <button key={a.d} role="tab" aria-selected={step === i} className={'stp' + (areaDone(i) ? ' ok' : '')} style={{ '--c': a.color }} onClick={() => setStep(i)}>
                <span className="stp-n">{areaDone(i) ? '✓' : a.d}</span><span>{a.short}<small>{a.emoji}</small></span>
              </button>
            ))}
          </div>

          <div className="card axis-sheet" style={{ '--c': D.color }} key={step}>
            <div className="sheet-h">
              <h2>{D.emoji} {D.title} <small>{D.sub}</small></h2>
              <div className="scale-legend">{SCALE.map(s => <span key={s.v}><b style={{ color: s.color }}>{s.short}</b> {s.label}</span>)}</div>
            </div>
            <ol className="items">
              {ITEMS.slice(step * 6, step * 6 + 6).map((txt, j) => {
                const i = step * 6 + j
                return (
                  <li key={i} id={`ti${i + 1}`} className={ans[i] != null ? 'answered' : ''}>
                    <span className="it-n">{i + 1}</span>
                    <span className="it-t">{txt}</span>
                    <div className="opts" role="radiogroup" aria-label={txt}>
                      {SCALE.map(s => (
                        <label key={s.v} className={ans[i] === s.v ? 'on' : ''} title={s.hint} style={ans[i] === s.v ? { color: s.color } : undefined}>
                          <input type="radio" name={`t${i}`} checked={ans[i] === s.v} onChange={() => setItem(i, s.v)} />{s.short} {s.label}
                        </label>
                      ))}
                    </div>
                  </li>
                )
              })}
            </ol>
            <div className="sheet-f">
              <button className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>→ السابق</button>
              {step < 5 ? <button className="btn" onClick={() => { setStep(step + 1); scrollTo({ top: 0, behavior: 'smooth' }) }}>التالي ←</button>
                : <button className="btn" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : 'حفظ الملف'}</button>}
            </div>
          </div>
        </div>

        <aside className="assess-side">
          <div className="card sticky">
            <div className="ring" style={{ '--p': done / 36 }}><b>{done}</b><small>من 36</small></div>
            <TeacchBars profile={prof} />
            <label className="fld"><span>تاريخ التقييم</span><input type="date" dir="ltr" value={meta.assessed_at} max={ymd(new Date())} onChange={e => setMeta({ ...meta, assessed_at: e.target.value })} /></label>
            <label className="fld"><span>ملاحظة</span><textarea rows={2} maxLength={1000} value={meta.note} onChange={e => setMeta({ ...meta, note: e.target.value })} /></label>
            <button className="btn block" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : 'حفظ الملف'}</button>
          </div>
        </aside>
      </div>
    </>
  )
}

/* stacked bars: pass (green) · emerging (amber, the teaching zone) · not yet */
export function TeacchBars({ profile }) {
  return (
    <ul className="tbars">
      {profile.map(p => (
        <li key={p.d}>
          <span className="tb-l">{p.emoji} {p.short}<small>{p.pass} ✓ · {p.emerging} ◐</small></span>
          <span className="tb-track" aria-label={`${p.title}: ${p.pass} ناجح، ${p.emerging} ناشئ`}>
            <i className="tb-pass" style={{ width: `${p.pass / 6 * 100}%` }} />
            <i className="tb-em" style={{ width: `${p.emerging / 6 * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  )
}
