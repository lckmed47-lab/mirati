import { useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth, NavCounts } from '../ctx.js'
import { Icon, Skel, Avatar, Empty, useToast, ago } from '../ui.jsx'

const KIND = { parent: ['وليّ أمر', '👨‍👩‍👧'], therapist: ['معالج', '🩺'], center: ['مركز', '🏫'], other: ['آخر', '✨'] }
const ST = { new: ['جديد', '#ff8a65'], contacted: ['تم التواصل', '#7c6cf2'], enrolled: ['مسجَّل', '#34c38f'], archived: ['مؤرشف', '#9aa0ae'] }

export default function Leads() {
  const { isAdmin } = useAuth()
  const { refresh } = useContext(NavCounts)
  const toast = useToast()
  const [rows, setRows] = useState(null)
  const [st, setSt] = useState('')
  const [q, setQ] = useState('')
  const load = () => supabase.from('leads').select('*').order('created_at', { ascending: false }).then(({ data }) => setRows(data || []))
  useEffect(() => { load() }, [])
  const list = useMemo(() => (rows || []).filter(l => (!st || l.status === st) && (!q || [l.full_name, l.email, l.phone, l.wilaya].some(v => v?.includes(q)))), [rows, st, q])

  async function setStatus(l, status) {
    setRows(rs => rs.map(r => r.id === l.id ? { ...r, status } : r))
    const { error } = await supabase.from('leads').update({ status }).eq('id', l.id)
    if (error) { toast(error.message, 'err'); load() } else { toast('تم تحديث الحالة'); refresh() }
  }
  async function del(l) {
    if (!confirm(`حذف طلب ${l.full_name} نهائياً؟`)) return
    const { error } = await supabase.from('leads').delete().eq('id', l.id)
    if (error) return toast(error.message, 'err')
    setRows(rs => rs.filter(r => r.id !== l.id)); refresh()
  }
  function csv() {
    const head = ['الاسم', 'النوع', 'البريد', 'الهاتف', 'الولاية', 'الرسالة', 'الحالة', 'التاريخ']
    const esc = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"` } // no spreadsheet formulas
    const body = list.map(l => [l.full_name, (KIND[l.kind] || ['—', '•'])[0], l.email, l.phone, l.wilaya, l.message, (ST[l.status] || ['—', '#999'])[0], l.created_at.slice(0, 10)].map(esc).join(','))
    const url = URL.createObjectURL(new Blob(['﻿' + [head.join(','), ...body].join('\n')], { type: 'text/csv;charset=utf-8' }))
    Object.assign(document.createElement('a'), { href: url, download: 'mirati-leads.csv' }).click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <header className="ph">
        <div><h1>طلبات الانضمام</h1><p className="muted">الطلبات القادمة من نموذج صفحة الهبوط.</p></div>
        <div className="ph-actions">
          <label className="search"><Icon name="search" size={18} /><input placeholder="بحث" value={q} onChange={e => setQ(e.target.value)} aria-label="بحث" /></label>
          <button className="btn ghost" onClick={csv} disabled={!list.length}>تصدير CSV</button>
        </div>
      </header>
      <div className="chips" role="tablist">
        <button role="tab" aria-selected={!st} onClick={() => setSt('')}>الكل {rows && <b>{rows.length}</b>}</button>
        {Object.entries(ST).map(([k, [l, c]]) => <button key={k} role="tab" aria-selected={st === k} style={{ '--c': c }} onClick={() => setSt(k)}>{l} {rows && <b>{rows.filter(r => r.status === k).length}</b>}</button>)}
      </div>
      {!rows ? <Skel h={300} r={22} /> : !list.length ? <Empty icon="inbox" title="لا طلبات هنا" text="شارك رابط صفحة الهبوط لجمع طلبات الأولياء والمختصين." /> : (
        <div className="lead-list">{list.map((l, i) => (
          <article key={l.id} className={'lead' + (l.status === 'new' ? ' is-new' : '')} style={{ animationDelay: `${i * 30}ms` }}>
            <Avatar name={l.full_name} color={(ST[l.status] || ['—', '#999'])[1]} size={46} />
            <div className="lead-main">
              <div className="lead-h"><b>{l.full_name}</b><span className="kind">{(KIND[l.kind] || ['—', '•'])[1]} {(KIND[l.kind] || ['—', '•'])[0]}</span>{l.is_demo && <span className="kind">تجريبي</span>}<small>{ago(l.created_at)}</small></div>
              <div className="lead-c">
                {l.email && <a href={`mailto:${l.email}`} dir="ltr">✉ {l.email}</a>}
                {l.phone && <a href={`tel:${l.phone.replace(/\s/g, '')}`} dir="ltr">☎ {l.phone}</a>}
                {l.wilaya && <span>📍 {l.wilaya}</span>}
              </div>
              {l.message && <p>{l.message}</p>}
            </div>
            <div className="lead-act">
              <select value={l.status} onChange={e => setStatus(l, e.target.value)} aria-label="الحالة" style={{ '--c': (ST[l.status] || ['—', '#999'])[1] }}>
                {Object.entries(ST).map(([k, [lab]]) => <option key={k} value={k}>{lab}</option>)}
              </select>
              {isAdmin && <button className="icon-btn" onClick={() => del(l)} aria-label="حذف الطلب"><Icon name="trash" size={16} /></button>}
            </div>
          </article>
        ))}</div>
      )}
    </>
  )
}
