import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useToast, fmtDate } from '../ui.jsx'

const STATUS = { new: ['أُرسلت', '#8b7bff'], seen: ['قرأها الفريق', '#26c6da'], done: ['تمّت ✓', '#34c38f'] }

// Parent → team: a note about the child, or a request for a new video.
export default function Messages({ kid, Header, headerProps }) {
  const toast = useToast()
  const [kind, setKind] = useState('note')
  const [skillId, setSkillId] = useState('')
  const [msg, setMsg] = useState('')
  const [skills, setSkills] = useState([])
  const [list, setList] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = () => supabase.from('parent_requests').select('id, kind, message, status, reply, created_at, skill:skills(title, emoji)')
    .eq('child_id', kid.id).order('created_at', { ascending: false }).limit(30).then(({ data }) => setList(data || []))
  useEffect(() => { load() }, [kid.id]) // eslint-disable-line
  useEffect(() => { addEventListener('mirati:requests', load); return () => removeEventListener('mirati:requests', load) }, [kid.id]) // eslint-disable-line
  useEffect(() => { supabase.from('skills').select('id, title, emoji').order('axis').then(({ data }) => setSkills(data || [])) }, [])

  async function send(e) {
    e.preventDefault()
    if (msg.trim().length < 2) return toast(kind === 'note' ? 'اكتب ملاحظتك أولاً' : 'صف المهارة التي تريد فيديو عنها', 'err')
    setBusy(true)
    const { error } = await supabase.from('parent_requests').insert({ child_id: kid.id, kind, message: msg.trim(), skill_id: kind === 'video' && skillId ? +skillId : null })
    setBusy(false)
    if (error) return toast(error.message, 'err')
    toast('أُرسلت للفريق ✓')
    setMsg(''); setSkillId(''); load()
  }

  const first = kid.full_name.split(' ')[0]
  return (
    <>
      <Header {...headerProps} />
      <main className="pa-wrap">
        <form className="pa-card msg-form" onSubmit={send}>
          <h2>راسل الفريق العلاجي</h2>
          <div className="msg-kind" role="radiogroup" aria-label="نوع الرسالة">
            <button type="button" role="radio" aria-checked={kind === 'note'} onClick={() => setKind('note')}><span>📝</span>ملاحظة عن {first}</button>
            <button type="button" role="radio" aria-checked={kind === 'video'} onClick={() => setKind('video')}><span>🎬</span>طلب فيديو جديد</button>
          </div>
          {kind === 'video' && (
            <label className="fld"><span>المهارة (اختياري)</span>
              <select value={skillId} onChange={e => setSkillId(e.target.value)}>
                <option value="">مهارة أخرى — سأصفها بنفسي</option>
                {skills.map(s => <option key={s.id} value={s.id}>{s.emoji} {s.title}</option>)}
              </select>
            </label>
          )}
          <label className="fld"><span>{kind === 'note' ? 'ملاحظتك' : 'ماذا تريد أن يتعلّم؟'}</span>
            <textarea rows={4} maxLength={1500} value={msg} onChange={e => setMsg(e.target.value)}
              placeholder={kind === 'note' ? `مثلاً: ${first} صار يطلب الماء وحده هذا الأسبوع!` : `مثلاً: فيديو يرى فيه ${first} نفسه يغسل أسنانه قبل النوم.`} />
          </label>
          <button className="pa-btn" disabled={busy}>{busy ? <span className="spinner" /> : 'إرسال للفريق'}</button>
        </form>

        <h2 className="pa-sec">رسائلك السابقة</h2>
        {list === null ? null : !list.length ? (
          <div className="pa-empty"><span>💬</span><b>لا رسائل بعد</b><p>أي ملاحظة ترسلها تصل مباشرة إلى المعالج.</p></div>
        ) : (
          <ul className="journal">{list.map(r => (
            <li key={r.id}>
              <span className="j-e">{r.kind === 'video' ? '🎬' : '📝'}</span>
              <span className="j-t">
                <b>{r.kind === 'video' ? `طلب فيديو${r.skill ? `: ${r.skill.emoji} ${r.skill.title}` : ''}` : 'ملاحظة'}</b>
                <small>{fmtDate(r.created_at)} · <span style={{ color: STATUS[r.status][1], fontWeight: 700 }}>{STATUS[r.status][0]}</span></small>
                <em>{r.message}</em>
                {r.reply && <em className="msg-reply">👩‍⚕️ ردّ الفريق: {r.reply}</em>}
              </span>
            </li>
          ))}</ul>
        )}
      </main>
    </>
  )
}
