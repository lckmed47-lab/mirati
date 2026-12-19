import { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../ctx.js'
import { Icon, Avatar, Skel, useToast, fmtDate } from '../ui.jsx'
import { Trend } from '../charts.jsx'
import { Player } from '../pages/Videos.jsx'
import IosInstall from '../IosInstall.jsx'
import Messages from './Messages.jsx'
import Schedule from './Schedule.jsx'
import './parent.css'
import { KidFace, SkillArt, skillKey } from '../art.jsx'
import { hasCartoon, CARTOON_SECONDS } from '../cartoon.jsx'

const RESP = [
  { v: 1, e: '😕', l: 'صعب اليوم' },
  { v: 2, e: '🙂', l: 'انتبه جيداً' },
  { v: 3, e: '🤩', l: 'متحمس جداً' },
]
// local calendar day (toISOString would give the UTC day, wrong just after midnight in Algeria)
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const today = () => dayKey(new Date())

function useFamily() {
  const [state, setState] = useState({ loading: true, error: false, kids: [], videos: [], logs: [], assessments: [], schedules: [] })
  const live = useRef(true)
  useEffect(() => () => { live.current = false }, [])
  const load = async () => {
    const [k, v, l, a, sc] = await Promise.all([
      supabase.from('children').select('id, full_name, color, gender, birth_date').order('created_at'),
      supabase.from('video_jobs').select('id, child_id, scenes, video_path, views, updated_at, skill:skills(id, title, emoji, axis, duration_sec, description)').order('updated_at', { ascending: false }),
      supabase.from('watch_logs').select('id, video_id, child_id, watched_on, response, imitated, note, created_at').order('created_at', { ascending: false }).limit(200),
      supabase.from('assessments').select('child_id, assessed_at, total').order('assessed_at'),
      supabase.from('schedules').select('child_id, title, items, updated_at'),
    ])
    if (!live.current) return
    const error = [k, v, l, a].some(r => r.error)
    setState({ loading: false, error, kids: k.data || [], videos: v.data || [], logs: l.data || [], assessments: a.data || [], schedules: sc.data || [] })
  }
  useEffect(() => { load() }, [])

  // live: a video sent from the dashboard appears at once (Realtime respects RLS, so only this family's rows arrive)
  const toast = useToast()
  const known = useRef(null)
  useEffect(() => {
    if (state.loading) return
    const ids = new Set(state.videos.map(v => v.id))
    if (known.current) {
      const fresh = state.videos.filter(v => !known.current.has(v.id))
      if (fresh.length) toast(fresh.length > 1 ? `🎬 وصلت ${fresh.length} فيديوهات جديدة!` : `🎬 فيديو جديد وصل: ${fresh[0].skill?.title || ''}`)
    }
    known.current = ids
  }, [state.videos]) // eslint-disable-line
  useEffect(() => {
    let t
    const soon = () => { clearTimeout(t); t = setTimeout(load, 400) }
    const ch = supabase.channel('family-live')
      .on('postgres_changes', { event: '*', schema: 'mirati', table: 'video_jobs' }, soon)
      .on('postgres_changes', { event: '*', schema: 'mirati', table: 'schedules' }, soon)
      .on('postgres_changes', { event: '*', schema: 'mirati', table: 'parent_requests' }, () => window.dispatchEvent(new Event('mirati:requests')))
      .subscribe()
    // back to the app (iPhone keeps it asleep in the background): refresh, and every minute while open as a safety net
    const vis = () => { if (document.visibilityState === 'visible') soon() }
    document.addEventListener('visibilitychange', vis)
    addEventListener('online', soon); addEventListener('focus', vis)
    const iv = setInterval(() => document.visibilityState === 'visible' && load(), 60000)
    return () => { clearTimeout(t); clearInterval(iv); supabase.removeChannel(ch); document.removeEventListener('visibilitychange', vis); removeEventListener('online', soon); removeEventListener('focus', vis) }
  }, []) // eslint-disable-line
  return { ...state, reload: load }
}

export default function ParentApp() {
  const fam = useFamily()
  const [kidId, setKidId] = useState(() => localStorage.getItem('mirati-kid'))
  const kid = fam.kids.find(k => k.id === kidId) || fam.kids[0]
  useEffect(() => { if (kid) localStorage.setItem('mirati-kid', kid.id) }, [kid?.id])

  if (fam.loading) return <div className="pa"><div className="pa-wrap"><Skel h={180} r={28} /><Skel h={120} r={24} /><Skel h={120} r={24} /></div></div>
  if (fam.error) return <LoadError retry={() => { fam.reload() }} />
  if (!kid) return <NoChild />

  const ctx = { ...fam, kid, setKidId }
  return (
    <div className="pa" style={{ '--k': kid.color }}>
      <Routes>
        <Route path="/" element={<Home {...ctx} />} />
        <Route path="/progress" element={<Progress {...ctx} />} />
        <Route path="/journal" element={<Journal {...ctx} />} />
        <Route path="/messages" element={<Messages kid={kid} Header={Header} headerProps={ctx} />} />
        <Route path="/watch/:id" element={<WatchRoute {...ctx} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <nav className="pa-tabs" aria-label="القائمة">
        <NavLink to="/" end><span>🏠</span>الرئيسية</NavLink>
        <NavLink to="/progress"><span>📈</span>التقدّم</NavLink>
        <NavLink to="/journal"><span>📒</span>السجل</NavLink>
        <NavLink to="/messages"><span>💬</span>راسلنا</NavLink>
      </nav>
      <IosInstall />
    </div>
  )
}

function Header({ kids, kid, setKidId, logs }) {
  const { profile, signOut } = useAuth()
  const streak = useMemo(() => {
    const days = new Set(logs.filter(l => l.child_id === kid.id).map(l => l.watched_on))
    let n = 0; const d = new Date()
    if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1)
    while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1) }
    return n
  }, [logs, kid.id])
  return (
    <header className="pa-head">
      <div className="pa-top">
        <span className="pa-hi">أهلاً {profile?.full_name?.split(' ')[0]} 👋</span>
        <button className="pa-out" onClick={signOut} aria-label="تسجيل الخروج"><Icon name="out" size={20} /></button>
      </div>
      <div className="pa-kid">
        <KidFace child={kid} size={70} />
        <div><small>بطل اليوم</small><h1>{kid.full_name.split(' ')[0]}</h1></div>
        <div className="streak" title="أيام متتالية من المشاهدة"><b>🔥 {streak}</b><small>{streak === 1 ? 'يوم' : 'أيام'} متتالية</small></div>
      </div>
      {kids.length > 1 && (
        <div className="kid-switch" role="tablist" aria-label="اختر الطفل">
          {kids.map(k => <button key={k.id} role="tab" aria-selected={k.id === kid.id} onClick={() => setKidId(k.id)}><KidFace child={k} size={30} ring={false} />{k.full_name.split(' ')[0]}</button>)}
        </div>
      )}
    </header>
  )
}

function Week({ logs, kid }) {
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d })
  const set = new Set(logs.filter(l => l.child_id === kid.id).map(l => l.watched_on))
  const names = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س']
  return (
    <div className="week" aria-label="مشاهدات هذا الأسبوع">
      {days.map(d => { const k = dayKey(d); return <span key={k} className={set.has(k) ? 'on' : ''}><i>{set.has(k) ? '✓' : ''}</i>{names[d.getDay()]}</span> })}
    </div>
  )
}

function Home(p) {
  const { videos, logs, kid } = p
  const mine = videos.filter(v => v.child_id === kid.id)
  const watchedToday = new Set(logs.filter(l => l.child_id === kid.id && l.watched_on === today()).map(l => l.video_id))
  const done = mine.filter(v => watchedToday.has(v.id)).length
  return (
    <>
      <Header {...p} />
      <main className="pa-wrap">
        <Schedule kid={kid} schedule={p.schedules.find(x => x.child_id === kid.id)} videos={videos} />
        <section className="pa-card today">
          <div className="today-h">
            <div><h2>مهمة اليوم</h2><p>شاهدا معاً كل فيديو مرة واحدة على الأقل.</p></div>
            <div className="today-ring" style={{ '--p': mine.length ? done / mine.length : 0 }}><b>{done}/{mine.length}</b></div>
          </div>
          <Week logs={logs} kid={kid} />
        </section>

        <h2 className="pa-sec">فيديوهات {kid.full_name.split(' ')[0]}</h2>
        {!mine.length ? (
          <div className="pa-empty"><span>🎬</span><b>لا توجد فيديوهات جاهزة بعد</b><p>يُحضّر المعالج أول فيديو لطفلك. ستجده هنا فور جاهزيته.</p></div>
        ) : (
          <div className="vid-list">
            {mine.map((v, i) => (
              <NavLink to={`/watch/${v.id}`} key={v.id} className={'vid' + (watchedToday.has(v.id) ? ' seen' : '')} style={{ animationDelay: `${i * 60}ms` }}>
                <span className="vid-thumb"><KidFace child={kid} size={50} ring={false} /><em><SkillArt skill={v.skill} size={34} /></em><i className="vid-play"><Icon name="play" size={16} /></i></span>
                <span className="vid-t"><b>{v.skill?.title || 'فيديو'}</b>{!v.video_path && hasCartoon(v.skill) && <em className="toon-tag">🎨 فيديو كرتوني</em>}<small>{!v.video_path && hasCartoon(v.skill) ? CARTOON_SECONDS[skillKey(v.skill)] : Math.round((v.scenes || []).reduce((s, x) => s + (+x.sec || 0), 0) || v.skill?.duration_sec || 45)} ثانية · شوهد {v.views} مرة</small></span>
                {watchedToday.has(v.id) ? <span className="vid-ok">✓ اليوم</span> : <span className="vid-go">شاهد</span>}
              </NavLink>
            ))}
          </div>
        )}

        <section className="pa-card tip">
          <b>💡 نصيحة اليوم</b>
          <p>شاهدا الفيديو قبل الموقف الحقيقي بدقائق (قبل الأكل، قبل ارتداء الملابس…)، ثم امدح طفلك فور تقليده للسلوك.</p>
        </section>
      </main>
    </>
  )
}

// a new key per video resets the player, the signed URL and the answer form
function WatchRoute(p) { const { id } = useParams(); return <Watch key={id} {...p} /> }

function Watch({ videos, kid, reload }) {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const v = videos.find(x => x.id === id)
  const [url, setUrl] = useState(null)
  const [stage, setStage] = useState('watch')
  const [f, setF] = useState({ response: 0, imitated: null, note: '' })
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let on = true
    if (v?.video_path) supabase.storage.from('media').createSignedUrl(v.video_path, 3600).then(({ data }) => { if (on) setUrl(data?.signedUrl) })
    return () => { on = false }
  }, [v?.video_path])
  if (!v) return <Navigate to="/" replace />

  async function save() {
    if (!f.response) return toast('اختر كيف كانت استجابة طفلك', 'err')
    setBusy(true)
    const { error } = await supabase.from('watch_logs').insert({ video_id: v.id, child_id: kid.id, watched_on: today(), response: f.response, imitated: !!f.imitated, note: f.note.trim() || null })
    setBusy(false)
    if (error) return toast(error.message, 'err')
    setStage('done'); reload()
  }

  return (
    <main className="pa-wrap watch">
      <button className="pa-back" onClick={() => nav('/')}><Icon name="back" size={18} />رجوع</button>
      <h1 className="watch-t"><SkillArt skill={v.skill} size={44} /> {v.skill?.title}</h1>
      <Player scenes={v.scenes || []} child={kid} skill={v.skill} videoUrl={url} onDone={() => setStage(s => s === 'watch' ? 'ask' : s)} />
      {stage === 'watch' && <button className="pa-btn ghost" onClick={() => setStage('ask')}>انتهينا من المشاهدة ←</button>}
      {stage === 'ask' && (
        <section className="pa-card ask">
          <h2>كيف كانت استجابة {kid.full_name.split(' ')[0]}؟</h2>
          <div className="resp" role="radiogroup" aria-label="الاستجابة">
            {RESP.map(r => <button key={r.v} role="radio" aria-checked={f.response === r.v} onClick={() => setF({ ...f, response: r.v })}><span>{r.e}</span>{r.l}</button>)}
          </div>
          <h3>هل قلّد السلوك بعد المشاهدة؟</h3>
          <div className="yn" role="radiogroup" aria-label="التقليد">
            <button role="radio" aria-checked={f.imitated === true} onClick={() => setF({ ...f, imitated: true })}>👏 نعم</button>
            <button role="radio" aria-checked={f.imitated === false} onClick={() => setF({ ...f, imitated: false })}>ليس بعد</button>
          </div>
          <label className="fld"><span>ملاحظة للمعالج (اختياري)</span><textarea rows={2} maxLength={500} value={f.note} onChange={e => setF({ ...f, note: e.target.value })} placeholder="مثلاً: قال الكلمة وحده عند الغداء!" /></label>
          <button className="pa-btn" onClick={save} disabled={busy}>{busy ? <span className="spinner" /> : 'حفظ في السجل'}</button>
        </section>
      )}
      {stage === 'done' && (
        <section className="pa-card done">
          <div className="burst">{f.imitated ? '🏆' : '🌟'}</div>
          <h2>{f.imitated ? 'رائع! خطوة جديدة نحو الاستقلالية' : 'أحسنتما! التكرار هو المفتاح'}</h2>
          <p>وصلت ملاحظتك للمعالج. نلتقي غداً بفيديو جديد.</p>
          <button className="pa-btn" onClick={() => nav('/')}>العودة للرئيسية</button>
        </section>
      )}
    </main>
  )
}

function Progress(p) {
  const { assessments, kid, logs } = p
  const as = assessments.filter(a => a.child_id === kid.id)
  const first = as[0], last = as.at(-1)
  const pct = first && last && as.length > 1 && first.total ? Math.round(((first.total - last.total) / first.total) * 100) : null
  const mine = logs.filter(l => l.child_id === kid.id)
  const imit = mine.filter(l => l.imitated).length
  return (
    <>
      <Header {...p} />
      <main className="pa-wrap">
        <section className="pa-stats">
          <div><small>تحسّن ATEC</small><b>{pct == null ? '—' : `${pct}%`}</b></div>
          <div><small>مشاهدات</small><b>{mine.length}</b></div>
          <div><small>مرات التقليد</small><b>{imit}</b></div>
        </section>
        <section className="pa-card">
          <h2>تطوّر الدرجة الكلية</h2>
          <p className="muted">كلما انخفضت الدرجة كان ذلك أفضل.</p>
          {as.length ? <Trend points={as.map(a => ({ v: a.total, label: fmtDate(a.assessed_at).replace(/\s\d{4}$/, '') }))} color={kid.color} height={220} /> : <p>لا يوجد تقييم بعد.</p>}
        </section>
        <section className="pa-card tip"><b>📅 التقييم القادم</b><p>يعيد المعالج تقييم ATEC كل 3 أشهر تقريباً لقياس أثر الفيديوهات.</p></section>
      </main>
    </>
  )
}

function Journal(p) {
  const { logs, kid, videos } = p
  const mine = logs.filter(l => l.child_id === kid.id)
  const vt = Object.fromEntries(videos.map(v => [v.id, v.skill]))
  return (
    <>
      <Header {...p} />
      <main className="pa-wrap">
        <h2 className="pa-sec">سجل المشاهدة المنزلية</h2>
        {!mine.length ? <div className="pa-empty"><span>📒</span><b>السجل فارغ</b><p>بعد كل مشاهدة، سجّل استجابة طفلك هنا.</p></div> : (
          <ul className="journal">{mine.map(l => (
            <li key={l.id}><span className="j-e">{RESP[l.response - 1].e}</span>
              <span className="j-t"><b>{vt[l.video_id]?.emoji} {vt[l.video_id]?.title || 'فيديو'}</b><small>{fmtDate(l.watched_on)} · {RESP[l.response - 1].l}{l.imitated ? ' · 👏 قلّد السلوك' : ''}</small>{l.note && <em>{l.note}</em>}</span></li>
          ))}</ul>
        )}
      </main>
    </>
  )
}

function LoadError({ retry }) {
  return (
    <div className="wait"><div className="wait-card"><div className="wait-ic">📡</div><h1>تعذّر الاتصال</h1>
      <p>تحقّق من اتصالك بالإنترنت ثم أعد المحاولة.</p><button className="btn" onClick={retry}>إعادة المحاولة</button></div></div>
  )
}

function NoChild() {
  const { signOut } = useAuth()
  return (
    <div className="wait"><div className="wait-card"><div className="wait-ic">🧸</div><h1>لم يُربط حسابك بطفل بعد</h1>
      <p>سيربط المعالج حسابك بملف طفلك، ثم تظهر هنا فيديوهاته الجاهزة.</p><button className="btn ghost" onClick={signOut}>تسجيل الخروج</button></div></div>
  )
}
