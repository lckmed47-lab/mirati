import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../ctx.js'
import { Skel, Avatar, Badge, Empty, useToast, fmtDate } from '../ui.jsx'

const ROLES = { admin: ['مدير', '#7c6cf2'], therapist: ['معالج', '#26c6da'], parent: ['وليّ أمر', '#ffb300'], pending: ['بانتظار الموافقة', '#ff8a65'] }

export default function Users() {
  const { profile } = useAuth()
  const toast = useToast()
  const [rows, setRows] = useState(null)
  const load = () => supabase.from('profiles').select('id, full_name, role, created_at').order('created_at').then(({ data }) => setRows(data || []))
  useEffect(() => { load() }, [])

  async function setRole(u, role) {
    if (u.id === profile.id) return
    const { data, error } = await supabase.from('profiles').update({ role }).eq('id', u.id).select('role').single()
    if (error) return toast(error.message, 'err')
    setRows(rs => rs.map(r => r.id === u.id ? { ...r, role: data.role } : r))
    toast(`${u.full_name}: ${ROLES[data.role][0]}`)
  }
  const pending = (rows || []).filter(r => r.role === 'pending')

  return (
    <>
      <header className="ph"><div><h1>الفريق</h1><p className="muted">امنح المعالجين صلاحية الدخول. الحسابات الجديدة تبقى «بانتظار الموافقة» حتى تقبلها.</p></div></header>
      {pending.length > 0 && (
        <section className="card pending-card">
          <div className="card-h"><h2>⏳ بانتظار موافقتك ({pending.length})</h2></div>
          {pending.map(u => (
            <div key={u.id} className="user-row">
              <Avatar name={u.full_name} color="#ff8a65" size={40} /><span><b>{u.full_name}</b><small>سُجّل {fmtDate(u.created_at)}</small></span>
              <span className="grow" />
              <button className="btn sm" onClick={() => setRole(u, 'parent')}>قبول كوليّ أمر</button>
              <button className="btn sm ghost" onClick={() => setRole(u, 'therapist')}>قبول كمعالج</button>
              <button className="btn sm ghost" onClick={() => setRole(u, 'admin')}>قبول كمدير</button>
            </div>
          ))}
        </section>
      )}
      {!rows ? <Skel h={240} r={22} /> : !rows.length ? <Empty title="لا مستخدمين" /> : (
        <section className="card">
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>العضو</th><th>الدور</th><th>تاريخ التسجيل</th><th>تغيير الدور</th></tr></thead>
            <tbody>{rows.map(u => (
              <tr key={u.id}>
                <td><span className="cell-user"><Avatar name={u.full_name} color={ROLES[u.role][1]} size={34} /><b>{u.full_name}</b>{u.id === profile.id && <small>(أنت)</small>}</span></td>
                <td><Badge color={ROLES[u.role][1]}>{ROLES[u.role][0]}</Badge></td>
                <td>{fmtDate(u.created_at)}</td>
                <td><select value={u.role} disabled={u.id === profile.id} onChange={e => setRole(u, e.target.value)} aria-label={`دور ${u.full_name}`}>
                  {Object.entries(ROLES).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
                </select></td>
              </tr>
            ))}</tbody>
          </table></div>
        </section>
      )}
    </>
  )
}
