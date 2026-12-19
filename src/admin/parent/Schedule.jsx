import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SkillArt } from '../art.jsx'

// local calendar day → progress resets every morning
const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` }

/* TEACCH visual schedule for the child: «الآن» big, «بعد ذلك» small, a strip of all cards, and a done tray. */
export default function Schedule({ kid, schedule, videos }) {
  const nav = useNavigate()
  const items = schedule?.items || []
  const store = `mirati-sched-${kid.id}-${dayKey()}`
  const [doneN, setDoneN] = useState(() => +localStorage.getItem(store) || 0)
  const [pop, setPop] = useState(false)
  useEffect(() => { setDoneN(+localStorage.getItem(store) || 0) }, [store, schedule?.updated_at])
  if (!items.length) return null

  const n = Math.min(doneN, items.length)
  const now = items[n], next = items[n + 1]
  const video = it => it?.skill_id && videos.find(v => v.child_id === kid.id && v.skill?.id === it.skill_id)
  const art = it => ({ emoji: it.emoji, title: it.label, axis: 1 })
  function finish() {
    const v = n + 1
    localStorage.setItem(store, v); setDoneN(v); setPop(true); setTimeout(() => setPop(false), 900)
  }
  function reset() { localStorage.setItem(store, 0); setDoneN(0) }

  return (
    <section className="pa-card sched">
      <div className="sched-h"><h2>📋 {schedule.title}</h2><span>{n}/{items.length}</span></div>
      {now ? (
        <div className="sched-now">
          <div className={'sn-card' + (pop ? ' pop' : '')} key={now.id}>
            <small>الآن</small>
            <SkillArt skill={art(now)} size={96} />
            <b>{now.label}</b>
            {video(now) && <button className="sn-vid" onClick={() => nav(`/watch/${video(now).id}`)}>▶ شاهد الفيديو أولاً</button>}
          </div>
          {next && <div className="sn-next"><small>بعد ذلك</small><SkillArt skill={art(next)} size={52} /><span>{next.label}</span></div>}
        </div>
      ) : (
        <div className="sched-done"><span>🏆</span><b>أنهى {kid.full_name.split(' ')[0]} جدوله كاملاً!</b><button className="pa-btn ghost" onClick={reset}>ابدأ الجدول من جديد</button></div>
      )}
      <ol className="sched-strip" aria-label="كل البطاقات">
        {items.map((it, i) => (
          <li key={it.id} className={i < n ? 'done' : i === n ? 'cur' : ''}><SkillArt skill={art(it)} size={40} />{i < n && <i>✓</i>}</li>
        ))}
      </ol>
      {now && <button className="pa-btn" onClick={finish}>✓ انتهيت من «{now.label}»</button>}
    </section>
  )
}
