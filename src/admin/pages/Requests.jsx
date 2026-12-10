import { useContext, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { NavCounts } from '../ctx.js'
import { Icon, Skel, Avatar, Empty, useToast, ago } from '../ui.jsx'
import { draftScenes } from '../../lib/atec.js'
import { KidFace, SkillArt } from '../art.jsx'

const ST = { new: ['جديدة', '#ff8a65'], seen: ['مقروءة', '#26c6da'], done: ['منجزة', '#34c38f'] }
const KIND = { note: ['ملاحظة', '📝'], video: ['طلب فيديو', '🎬'] }

// Notes and video requests sent by parents from their app.
export default function Requests() {
  const { refresh } = useContext(NavCounts)
  const toast = useToast()
  const nav = useNavigate()
  const [rows, setRows] = useState(null)
  const [st, setSt] = useState('')
  const [fresh, setFresh] = useState(new Set()) // ids that were 'new' when the page opened stay highlighted
  const [replies, setReplies] = useState({})
  const [busy, setBusy] = useState(null)

  const load = async () => {
    const { data } = await supabase.from('parent_requests')
      .select('*, child:children(id, full_name, color, gender), parent:profiles(full_name), skill:skills(id, title, emoji, description, axis)')
      .order('created_at', { ascending: false }).limit(200)
    setRows(data || [])
    const news = (data || []).filter(r => r.status === 'new').map(r => r.id)
    if (news.length) {
      setFresh(new Set(news))
      // opening the page counts as reading: the parent sees «قرأها الفريق»
      await supabase.from('parent_requests').update({ status: 'seen' }).in('id', news)
      setRows(rs => rs.map(r => news.includes(r.id) ? { ...r, status: 'seen' } : r))
      refresh()
    }
  }
  useEffect(() => { load() }, []) // eslint-disable-line
  useEffect(() => { addEventListener('mirati:requests', load); return () => removeEventListener('mirati:requests', load) }, []) // eslint-disable-line
  const list = useMemo(() => (rows || []).filter(r => !st || r.status === st), [rows, st])

  async function patch(r, values, msg) {
    setBusy(r.id)
    const { error } = await supabase.from('parent_requests').update(values).eq('id', r.id)
    setBusy(null)
    if (error) return toast(error.message, 'err')
    setRows(rs => rs.map(x => x.id === r.id ? { ...x, ...values } : x))
    toast(msg); refresh()
  }
  async function makeVideo(r) {
    setBusy(r.id)
    const skill = r.skill || { title: r.message.slice(0, 60), description: r.message }
    const { data, error } = await supabase.from('video_jobs').insert({
      child_id: r.child.id, skill_id: r.skill?.id || null, status: 'scripting', priority: 1,
      script: `طلب من وليّ الأمر: ${r.message}`.slice(0, 4000),
      scenes: draftScenes(r.child.full_name, skill),
      notes: 'أُنشئ من طلب وليّ الأمر',
    }).select('id').single()
    if (error) { setBusy(null); return toast(error.message, 'err') }
    await patch(r, { video_id: data.id, status: 'done', reply: r.reply || 'بدأنا تحضير الفيديو، سيصلك قريباً 🎬' }, 'أُنشئ الفيديو في الاستوديو')
    nav(`/videos?open=${data.id}`)
  }
  async function del(r) {
    if (!confirm('حذف هذه الرسالة؟')) return
    const { error } = await supabase.from('parent_requests').delete().eq('id', r.id)
    if (error) return toast(error.message, 'err')
    setRows(rs => rs.filter(x => x.id !== r.id)); refresh()
  }

  return (
    <>
      <header className="ph">
        <div><h1>رسائل الأولياء</h1><p className="muted">ملاحظات الأولياء وطلبات الفيديوهات الخاصة من تطبيقهم.</p></div>
      </header>
      <div className="chips" role="tablist">
        <button role="tab" aria-selected={!st} onClick={() => setSt('')}>الكل {rows && <b>{rows.length}</b>}</button>
        {Object.entries(ST).map(([k, [l, c]]) => <button key={k} role="tab" aria-selected={st === k} style={{ '--c': c }} onClick={() => setSt(k)}>{l} {rows && <b>{rows.filter(r => r.status === k).length}</b>}</button>)}
      </div>
      {!rows ? <Skel h={300} r={22} /> : !list.length ? <Empty icon="chat" title="لا رسائل هنا" text="عندما يرسل وليّ أمر ملاحظة أو يطلب فيديو من تطبيقه، تظهر هنا." /> : (
        <div className="lead-list">{list.map(r => (
          <article key={r.id} className={'lead req' + (fresh.has(r.id) ? ' is-new' : '')}>
            <KidFace child={r.child} size={48} />
            <div className="lead-main">
              <div className="lead-h">
                <Link to={`/children/${r.child?.id}`}><b>{r.child?.full_name}</b></Link>
                <span className="kind">{KIND[r.kind][1]} {KIND[r.kind][0]}</span>
                {fresh.has(r.id) && <span className="kind req-new">جديدة</span>}
                <small>{ago(r.created_at)}</small>
              </div>
              <div className="lead-c"><span>👤 {r.parent?.full_name || 'وليّ الأمر'}</span>{r.skill && <span className="req-skill"><SkillArt skill={r.skill} size={26} />{r.skill.title}</span>}</div>
              <p>{r.message}</p>
              <div className="req-reply">
                <input placeholder="اكتب ردّاً يراه وليّ الأمر…" maxLength={1000} value={replies[r.id] ?? r.reply ?? ''} onChange={e => setReplies(x => ({ ...x, [r.id]: e.target.value }))} aria-label="الرد" />
                <button className="btn sm ghost" disabled={busy === r.id || !(replies[r.id] ?? '').trim()} onClick={() => patch(r, { reply: replies[r.id].trim() }, 'أُرسل الرد')}>ردّ</button>
              </div>
            </div>
            <div className="lead-act req-act">
              {r.kind === 'video' && !r.video_id && <button className="btn sm" disabled={busy === r.id} onClick={() => makeVideo(r)}><Icon name="film" size={16} />إنشاء الفيديو</button>}
              {r.video_id && <Link className="btn sm ghost" to={`/videos?open=${r.video_id}`}><Icon name="film" size={16} />الفيديو</Link>}
              {r.status !== 'done'
                ? <button className="btn sm ghost" disabled={busy === r.id} onClick={() => patch(r, { status: 'done' }, 'عُلّمت كمنجزة')}><Icon name="check" size={16} />منجزة</button>
                : <button className="btn sm ghost" disabled={busy === r.id} onClick={() => patch(r, { status: 'seen' }, 'أُعيد فتحها')}>إعادة فتح</button>}
              <button className="icon-btn" onClick={() => del(r)} aria-label="حذف الرسالة"><Icon name="trash" size={16} /></button>
            </div>
          </article>
        ))}</div>
      )}
    </>
  )
}
