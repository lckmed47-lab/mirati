import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { Icon, Skel, Avatar, Empty, Modal, Field, useToast, ageOf, ago } from '../ui.jsx'
import { Spark } from '../charts.jsx'
import { KidFace, SkillArt } from '../art.jsx'

const COLORS = ['#7c6cf2', '#ff8a65', '#26c6da', '#f06292', '#66bb6a', '#ffb300', '#5c6bc0', '#ab47bc']

export default function Children() {
  const [rows, setRows] = useState(null)
  const [q, setQ] = useState('')
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()

  const load = () => supabase.from('children')
    .select('id, full_name, birth_date, gender, color, parent_name, parent_phone, parent_id, is_demo, created_at, parent:profiles!children_parent_id_fkey(full_name), assessments(assessed_at, total), video_jobs(status)')
    .order('created_at', { ascending: false })
    .then(({ data }) => setRows((data || []).map(k => {
      const as = [...(k.assessments || [])].sort((a, b) => a.assessed_at.localeCompare(b.assessed_at))
      return { ...k, as, last: as.at(-1), first: as[0], ready: (k.video_jobs || []).filter(v => v.status === 'ready').length }
    })))
  useEffect(() => { load() }, [])

  // search the child, the parent's name on the file, the parent's app account and the phone number
  const norm = t => (t || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim()
  const list = useMemo(() => {
    const n = norm(q)
    return (rows || []).filter(k => !n || [k.full_name, k.parent_name, k.parent?.full_name, k.parent_phone].some(t => norm(t).includes(n)))
  }, [rows, q])

  return (
    <>
      <header className="ph">
        <div><h1>الأطفال</h1><p className="muted">{rows ? `${rows.length} ملف متابعة` : '…'}</p></div>
        <div className="ph-actions">
          <label className="search"><Icon name="search" size={18} /><input placeholder="ابحث بالطفل، وليّ الأمر أو الهاتف" value={q} onChange={e => setQ(e.target.value)} aria-label="بحث" /></label>
          <button className="btn" onClick={() => setParams({ new: '1' })}><Icon name="plus" />طفل جديد</button>
        </div>
      </header>

      {!rows ? <div className="kid-grid">{[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="kid-card"><Skel h={140} /></div>)}</div>
        : !list.length ? <Empty icon="kids" title={q ? 'لا نتائج' : 'لا يوجد أطفال بعد'} text={q ? 'جرّب اسماً آخر.' : 'أضف أول طفل لبدء تقييم ATEC وتوليد فيديوهاته.'}
          action={!q && <button className="btn" onClick={() => setParams({ new: '1' })}><Icon name="plus" />إضافة طفل</button>} />
        : <div className="kid-grid">{list.map((k, i) => {
          const delta = k.first && k.last && k.as.length > 1 ? k.last.total - k.first.total : null
          return (
            <Link to={`/children/${k.id}`} key={k.id} className="kid-card" style={{ '--c': k.color, animationDelay: `${i * 40}ms` }}>
              <div className="kc-top">
                <KidFace child={k} size={58} />
                <div><b>{k.full_name}</b><small>{ageOf(k.birth_date)} · {k.gender === 'f' ? 'أنثى' : 'ذكر'}{k.is_demo && ' · تجريبي'}</small>{(k.parent?.full_name || k.parent_name) && <small className="kc-parent">👤 {k.parent?.full_name || k.parent_name}{k.parent ? ' · مربوط بالتطبيق' : ''}</small>}</div>
              </div>
              <div className="kc-stats">
                <div><small>آخر ATEC</small><b>{k.last?.total ?? '—'}</b></div>
                <div><small>التغيّر</small><b dir="ltr" className={delta == null ? '' : delta <= 0 ? 'good' : 'bad'}>{delta == null ? '—' : (delta > 0 ? '+' : '') + delta}</b></div>
                <div><small>فيديوهات</small><b>{k.ready}</b></div>
              </div>
              <div className="kc-foot"><Spark values={k.as.map(a => a.total)} color={k.color} /><small>{k.last ? ago(k.last.assessed_at) : 'بلا تقييم'}</small></div>
            </Link>
          )
        })}</div>}

      {params.get('new') && <ChildForm onClose={() => setParams({})} onSaved={id => { setParams({}); nav(`/children/${id}`) }} />}
    </>
  )
}

export function ChildForm({ child, onClose, onSaved }) {
  const toast = useToast()
  const [f, setF] = useState(() => ({
    full_name: child?.full_name || '', birth_date: child?.birth_date || '', gender: child?.gender || 'm',
    parent_name: child?.parent_name || '', parent_phone: child?.parent_phone || '', notes: child?.notes || '',
    color: child?.color || COLORS[Math.floor(Math.random() * COLORS.length)],
    parent_id: child?.parent_id || '',
  }))
  const [parents, setParents] = useState([])
  // parents, plus accounts still waiting for approval (choosing one makes it a parent account)
  useEffect(() => { supabase.from('profiles').select('id, full_name, role').in('role', ['parent', 'pending']).order('full_name').then(({ data }) => setParents(data || [])) }, [])
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function save(e) {
    e?.preventDefault()
    if (busy) return
    const er = {}
    if (f.full_name.trim().length < 2) er.full_name = 'الاسم مطلوب'
    if (f.birth_date && new Date(f.birth_date) > new Date()) er.birth_date = 'تاريخ في المستقبل'
    setErr(er)
    if (Object.keys(er).length) {
      // on a phone the field may be scrolled out of sight: say it and bring it into view
      toast(Object.values(er)[0], 'err')
      requestAnimationFrame(() => document.querySelector('.modal [aria-invalid="true"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
      return
    }
    setBusy(true)
    const row = { ...f, full_name: f.full_name.trim(), birth_date: f.birth_date || null, parent_id: f.parent_id || null }
    const q = child ? supabase.from('children').update(row).eq('id', child.id).select('id').single()
      : supabase.from('children').insert(row).select('id').single()
    const chosen = parents.find(p => p.id === f.parent_id)
    if (chosen?.role === 'pending') {
      const { error: e2 } = await supabase.from('profiles').update({ role: 'parent' }).eq('id', chosen.id)
      if (e2) { setBusy(false); return toast('لا يمكن تفعيل الحساب: فقط المدير يستطيع ذلك من صفحة الفريق', 'err') }
    }
    const { data, error } = await q
    setBusy(false)
    if (error) return toast(error.message, 'err')
    toast(child ? 'تم حفظ التعديلات' : 'تمت إضافة الطفل 🎉')
    onSaved(data.id)
  }

  return (
    <Modal title={child ? 'تعديل ملف الطفل' : 'طفل جديد'} onClose={onClose}
      footer={<><button className="btn ghost" onClick={onClose}>إلغاء</button><button className="btn" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : 'حفظ'}</button></>}>
      <form onSubmit={save} className="form-grid">
        <Field label="اسم الطفل الكامل" error={err.full_name}><input value={f.full_name} onChange={set('full_name')} maxLength={120} aria-invalid={!!err.full_name} /></Field>
        <div className="row2">
          <Field label="تاريخ الميلاد" error={err.birth_date}><input type="date" value={f.birth_date} onChange={set('birth_date')} dir="ltr" aria-invalid={!!err.birth_date} /></Field>
          <Field label="الجنس"><select value={f.gender} onChange={set('gender')}><option value="m">ذكر</option><option value="f">أنثى</option></select></Field>
        </div>
        <div className="row2">
          <Field label="اسم وليّ الأمر"><input value={f.parent_name} onChange={set('parent_name')} maxLength={120} /></Field>
          <Field label="هاتف وليّ الأمر"><input type="tel" dir="ltr" value={f.parent_phone} onChange={set('parent_phone')} maxLength={40} /></Field>
        </div>
        <Field label="حساب وليّ الأمر في التطبيق" hint={parents.length ? 'يرى وليّ الأمر الفيديوهات الجاهزة فقط ويسجّل المشاهدة المنزلية' : 'لا يوجد حساب بعد: يسجّل وليّ الأمر من التطبيق بتبويب «حساب جديد»، ثم يظهر اسمه هنا'}>
          <select value={f.parent_id} onChange={set('parent_id')}><option value="">— غير مربوط —</option>{parents.map(p => <option key={p.id} value={p.id}>{p.full_name}{p.role === 'pending' ? ' (بانتظار الموافقة — سيصبح وليّ أمر)' : ''}</option>)}</select>
        </Field>
        <Field label="ملاحظات" hint="الاهتمامات، المعززات المفضّلة، ما يزعجه…"><textarea rows={3} value={f.notes} onChange={set('notes')} maxLength={2000} /></Field>
        <div className="fld"><span>لون الملف</span>
          <div className="swatches">{COLORS.map(c => <button type="button" key={c} style={{ background: c }} aria-label={`لون ${c}`} aria-pressed={f.color === c} onClick={() => setF({ ...f, color: c })} />)}</div>
        </div>
      </form>
    </Modal>
  )
}
