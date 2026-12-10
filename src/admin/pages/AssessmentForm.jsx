import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { AXES, ITEMS, scoreAnswers, MAX_TOTAL } from '../../lib/atec.js'
import { Icon, Skel, Avatar, useToast } from '../ui.jsx'
import { Radar } from '../charts.jsx'
import { KidFace, SkillArt } from '../art.jsx'

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function AssessmentForm() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const [k, setK] = useState(null)
  const [lastAns, setLastAns] = useState(null)
  const [ans, setAns] = useState(() => Array(77).fill(null))
  const [step, setStep] = useState(0)
  const [meta, setMeta] = useState({ assessed_at: ymd(new Date()), rater: 'joint', note: '' })
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    Promise.all([
      supabase.from('children').select('id, full_name, color, gender').eq('id', id).maybeSingle(),
      supabase.from('assessments').select('answers').eq('child_id', id).order('assessed_at', { ascending: false }).limit(1),
    ]).then(([c, a]) => { setK(c.data); setLastAns(a.data?.[0]?.answers || null) })
  }, [id])

  const scores = useMemo(() => scoreAnswers(ans), [ans])
  const done = ans.filter(v => v != null).length
  const axis = AXES[step]
  const axisDone = i => ans.slice(AXES[i].from - 1, AXES[i].to).every(v => v != null)
  const setItem = (i, v) => setAns(a => { const n = [...a]; n[i] = v; return n })

  async function save() {
    const missing = ans.findIndex(v => v == null)
    if (missing >= 0) {
      const ax = AXES.findIndex(a => missing + 1 >= a.from && missing + 1 <= a.to)
      setStep(ax); toast(`البند ${missing + 1} بلا إجابة`, 'err')
      setTimeout(() => document.getElementById(`it${missing + 1}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
      return
    }
    setBusy(true)
    const { error } = await supabase.from('assessments').insert({ child_id: id, answers: ans, ...meta, note: meta.note.trim() || null })
    setBusy(false)
    if (error) return toast(error.message, 'err')
    toast(`تم حفظ التقييم — الدرجة الكلية ${scores.total}`)
    nav(`/children/${id}`)
  }

  if (!k) return <Skel h={400} r={24} />

  return (
    <>
      <Link to={`/children/${id}`} className="crumb"><Icon name="back" size={16} />{k.full_name}</Link>
      <header className="ph">
        <div className="ph-row"><KidFace child={k} size={52} /><div><h1>تقييم ATEC</h1><p className="muted">قائمة تقييم أعراض اضطراب التوحد · 77 بنداً · {k.full_name}</p></div></div>
        {lastAns && <button className="btn ghost" onClick={() => { setAns([...lastAns]); toast('تم نسخ إجابات آخر تقييم — عدّل ما تغيّر') }}>نسخ آخر تقييم</button>}
      </header>

      <div className="assess">
        <div className="assess-main">
          <div className="steps" role="tablist" aria-label="محاور المقياس">
            {AXES.map((a, i) => (
              <button key={a.n} role="tab" aria-selected={step === i} className={'stp' + (axisDone(i) ? ' ok' : '')} style={{ '--c': a.color }} onClick={() => setStep(i)}>
                <span className="stp-n">{axisDone(i) ? '✓' : a.n}</span><span>{a.title}<small>{a.from}–{a.to}</small></span>
              </button>
            ))}
          </div>

          <div className="card axis-sheet" style={{ '--c': axis.color }} key={step}>
            <div className="sheet-h">
              <h2>{axis.emoji} {axis.title} <small>{axis.sub}</small></h2>
              <div className="scale-legend">{axis.scale.map(([l, v]) => <span key={l}>{l} <b>{v}</b></span>)}</div>
            </div>
            <ol className="items" start={axis.from}>
              {ITEMS.slice(axis.from - 1, axis.to).map((txt, j) => {
                const i = axis.from - 1 + j
                return (
                  <li key={i} id={`it${i + 1}`} className={ans[i] != null ? 'answered' : ''}>
                    <span className="it-n">{i + 1}</span>
                    <span className="it-t">{txt}</span>
                    <div className="opts" role="radiogroup" aria-label={txt}>
                      {axis.scale.map(([l, v]) => (
                        <label key={l} className={ans[i] === v ? 'on' : ''}>
                          <input type="radio" name={`q${i}`} checked={ans[i] === v} onChange={() => setItem(i, v)} />{l}
                        </label>
                      ))}
                    </div>
                  </li>
                )
              })}
            </ol>
            <div className="sheet-f">
              <button className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>→ السابق</button>
              {step < 3 ? <button className="btn" onClick={() => { setStep(step + 1); scrollTo({ top: 0, behavior: 'smooth' }) }}>التالي ←</button>
                : <button className="btn" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : 'حفظ التقييم'}</button>}
            </div>
          </div>
        </div>

        <aside className="assess-side">
          <div className="card sticky">
            <div className="ring" style={{ '--p': done / 77 }}><b>{done}</b><small>من 77</small></div>
            <div className="total-box"><small>الدرجة الكلية</small><b>{scores.total}</b><small>من {MAX_TOTAL}</small></div>
            <Radar series={[{ label: 'الآن', color: axis.color, scores }]} size={230} />
            <ul className="side-scores">{AXES.map(a => <li key={a.n} style={{ '--c': a.color }}><span>{a.title}</span><b>{scores[a.key]}<small>/{a.max}</small></b></li>)}</ul>
            <label className="fld"><span>تاريخ التقييم</span><input type="date" dir="ltr" value={meta.assessed_at} max={ymd(new Date())} onChange={e => setMeta({ ...meta, assessed_at: e.target.value })} /></label>
            <label className="fld"><span>المقيِّم</span><select value={meta.rater} onChange={e => setMeta({ ...meta, rater: e.target.value })}><option value="joint">مشترك (وليّ الأمر + المعالج)</option><option value="therapist">المعالج</option><option value="parent">وليّ الأمر</option></select></label>
            <label className="fld"><span>ملاحظة</span><textarea rows={2} maxLength={1000} value={meta.note} onChange={e => setMeta({ ...meta, note: e.target.value })} /></label>
            <button className="btn block" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : 'حفظ التقييم'}</button>
          </div>
        </aside>
      </div>
    </>
  )
}
