import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { AXES, ITEMS } from '../../lib/atec.js'
import { DOMAINS, ITEMS as T_ITEMS, FRAMEWORK } from '../../lib/teacch.js'
import { useAuth } from '../ctx.js'
import { Icon, Skel, Modal, Field, Empty, useToast } from '../ui.jsx'
import { KidFace, SkillArt } from '../art.jsx'

export default function Skills() {
  const { isAdmin } = useAuth()
  const [rows, setRows] = useState(null)
  const [axis, setAxis] = useState(0)
  const [fw, setFw] = useState('')
  const [edit, setEdit] = useState(null)
  const load = () => supabase.from('skills').select('*, video_jobs(count)').order('axis').order('id').then(({ data }) => setRows(data || []))
  useEffect(() => { load() }, [])
  const inFw = s => !fw || (fw === 'atec' ? s.framework !== 'teacch' : s.framework !== 'atec')
  const list = (rows || []).filter(s => (!axis || s.axis === axis) && inFw(s))

  return (
    <>
      <header className="ph">
        <div><h1>مكتبة المهارات</h1><p className="muted">كل مهارة مربوطة ببنود ATEC و/أو مجالات تيتش التي تعالجها — هذا ما يستعمله المحرّك الذكي للاقتراح.</p></div>
        {isAdmin && <button className="btn" onClick={() => setEdit({})}><Icon name="plus" />مهارة جديدة</button>}
      </header>
      <div className="chips fw-chips" role="tablist" aria-label="المنهج">
        <button role="tab" aria-selected={!fw} onClick={() => setFw('')}>كل المناهج</button>
        <button role="tab" aria-selected={fw === 'atec'} style={{ '--c': FRAMEWORK.atec[1] }} onClick={() => setFw('atec')}>ATEC {rows && <b>{rows.filter(s => s.framework !== 'teacch').length}</b>}</button>
        <button role="tab" aria-selected={fw === 'teacch'} style={{ '--c': FRAMEWORK.teacch[1] }} onClick={() => setFw('teacch')}>🧩 تيتش {rows && <b>{rows.filter(s => s.framework !== 'atec').length}</b>}</button>
      </div>
      <div className="chips" role="tablist">
        <button role="tab" aria-selected={!axis} onClick={() => setAxis(0)}>الكل {rows && <b>{rows.length}</b>}</button>
        {AXES.map(a => <button key={a.n} role="tab" aria-selected={axis === a.n} style={{ '--c': a.color }} onClick={() => setAxis(a.n)}>{a.emoji} {a.title} {rows && <b>{rows.filter(s => s.axis === a.n).length}</b>}</button>)}
      </div>
      {!rows ? <div className="skill-grid">{[1, 2, 3, 4].map(i => <Skel key={i} h={180} r={22} />)}</div>
        : !list.length ? <Empty title="لا مهارات في هذا المحور" />
        : <div className="skill-grid">{list.map((s, i) => {
          const a = AXES[s.axis - 1]
          return (
            <article key={s.id} className="skill" style={{ '--c': a.color, animationDelay: `${i * 35}ms` }}>
              <div className="sk-top"><SkillArt skill={s} size={56} /><span className="sk-ax">{a.title}</span>
                {isAdmin && <button className="icon-btn" onClick={() => setEdit(s)} aria-label={`تعديل ${s.title}`}><Icon name="edit" size={16} /></button>}</div>
              <h3>{s.title}</h3>
              <p>{s.description}</p>
              <span className="fw-badge" style={{ '--c': FRAMEWORK[s.framework || 'atec'][1] }}>{FRAMEWORK[s.framework || 'atec'][0]}{s.teacch_domain ? ` · ${DOMAINS[s.teacch_domain - 1].emoji} ${DOMAINS[s.teacch_domain - 1].short}` : ''}</span>
              <div className="sk-items">{s.framework !== 'teacch' && s.atec_items.map(n => <span key={n} title={ITEMS[n - 1]}>#{n} {ITEMS[n - 1]}</span>)}
                {(s.teacch_items || []).map(n => <span key={'t' + n} className="t-item" title={T_ITEMS[n - 1]}>🧩 {T_ITEMS[n - 1]}</span>)}</div>
              <div className="sk-foot"><span>⏱ {s.duration_sec} ث</span><span>🎬 {s.video_jobs?.[0]?.count ?? 0} فيديو</span></div>
            </article>
          )
        })}</div>}
      {edit && <SkillForm skill={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load() }} />}
    </>
  )
}

function SkillForm({ skill, onClose, onSaved }) {
  const toast = useToast()
  const [f, setF] = useState({ axis: skill.axis || 1, title: skill.title || '', description: skill.description || '', emoji: skill.emoji || '✨', duration_sec: skill.duration_sec || 45, items: (skill.atec_items || []).join('، '), framework: skill.framework || 'atec', teacch_domain: skill.teacch_domain || '', titems: (skill.teacch_items || []).join('، ') })
  const [busy, setBusy] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const ax = AXES[f.axis - 1]
  async function save() {
    if (f.title.trim().length < 2) return toast('العنوان مطلوب', 'err')
    const items = [...new Set(f.items.split(/[^\d]+/).filter(Boolean).map(Number).filter(n => n >= 1 && n <= 77))]
    setBusy(true)
    const titems = [...new Set(f.titems.split(/[^\d]+/).filter(Boolean).map(Number).filter(n => n >= 1 && n <= 36))]
    if (f.framework !== 'atec' && !f.teacch_domain) { setBusy(false); return toast('اختر مجال تيتش', 'err') }
    const row = { axis: +f.axis, title: f.title.trim(), description: f.description.trim() || null, emoji: f.emoji || '✨', duration_sec: Math.min(600, Math.max(10, +f.duration_sec || 45)), atec_items: items,
      framework: f.framework, teacch_domain: f.framework === 'atec' ? null : +f.teacch_domain, teacch_items: f.framework === 'atec' ? [] : titems }
    const { error } = skill.id ? await supabase.from('skills').update(row).eq('id', skill.id) : await supabase.from('skills').insert(row)
    setBusy(false)
    if (error) return toast(error.message, 'err')
    toast('تم الحفظ'); onSaved()
  }
  async function del() {
    if (!confirm(`حذف المهارة «${skill.title}»؟ الفيديوهات المرتبطة تبقى بدون مهارة.`)) return
    const { error } = await supabase.from('skills').delete().eq('id', skill.id)
    if (error) return toast(error.message, 'err')
    toast('تم الحذف'); onSaved()
  }
  return (
    <Modal title={skill.id ? 'تعديل المهارة' : 'مهارة جديدة'} onClose={onClose}
      footer={<>{skill.id && <button className="icon-btn danger" onClick={del} aria-label="حذف"><Icon name="trash" /></button>}<span className="grow" /><button className="btn ghost" onClick={onClose}>إلغاء</button><button className="btn" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : 'حفظ'}</button></>}>
      <div className="form-grid">
        <div className="row2 r-emoji">
          <Field label="رمز"><input value={f.emoji} onChange={set('emoji')} maxLength={4} className="emoji-in" /></Field>
          <Field label="العنوان"><input value={f.title} onChange={set('title')} maxLength={120} /></Field>
        </div>
        <div className="row2">
          <Field label="المحور"><select value={f.axis} onChange={set('axis')}>{AXES.map(a => <option key={a.n} value={a.n}>{a.emoji} {a.title}</option>)}</select></Field>
          <Field label="المدة (ثوانٍ)"><input type="number" dir="ltr" min="10" max="600" value={f.duration_sec} onChange={set('duration_sec')} /></Field>
        </div>
        <Field label="الوصف / سيناريو المهارة"><textarea rows={3} value={f.description} onChange={set('description')} maxLength={1000} /></Field>
        <Field label="المنهج"><select value={f.framework} onChange={set('framework')}><option value="atec">ATEC فقط</option><option value="teacch">تيتش فقط</option><option value="both">ATEC + تيتش</option></select></Field>
        {f.framework !== 'atec' && <div className="row2">
          <Field label="مجال تيتش"><select value={f.teacch_domain} onChange={set('teacch_domain')}><option value="">اختر…</option>{DOMAINS.map(d => <option key={d.d} value={d.d}>{d.emoji} {d.title}</option>)}</select></Field>
          <Field label="بنود تيتش" hint={f.teacch_domain ? `المجال ${f.teacch_domain}: ${(f.teacch_domain - 1) * 6 + 1}–${f.teacch_domain * 6}` : 'من 1 إلى 36'}><input dir="ltr" value={f.titems} onChange={set('titems')} placeholder="19, 20" /></Field>
        </div>}
        <Field label="بنود ATEC المستهدفة" hint={`أرقام البنود مفصولة بفواصل — المحور ${ax.n}: ${ax.from}–${ax.to}`}><input dir="ltr" value={f.items} onChange={set('items')} placeholder="3, 9" /></Field>
      </div>
    </Modal>
  )
}
