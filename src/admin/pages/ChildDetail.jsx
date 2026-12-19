import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { AXES, STATUS, recommendSkills, priorities, draftScenes } from '../../lib/atec.js'
import { Icon, Skel, Avatar, Badge, Empty, useToast, ageOf, fmtDate } from '../ui.jsx'
import { Trend, Radar, AxisBars } from '../charts.jsx'
import { ChildForm } from './Children.jsx'
import { KidFace, SkillArt } from '../art.jsx'
import { TeacchSection, ScheduleEditor } from './ChildTeacch.jsx'

export default function ChildDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const [k, setK] = useState(null)
  const [as, setAs] = useState([])
  const [vids, setVids] = useState([])
  const [skills, setSkills] = useState([])
  const [photos, setPhotos] = useState([])
  const [edit, setEdit] = useState(false)
  const [busySkill, setBusySkill] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [logs, setLogs] = useState([])
  const [ta, setTa] = useState([])
  const fileRef = useRef()

  const load = async () => {
    const [c, a, v, s, w, t] = await Promise.all([
      supabase.from('children').select('*').eq('id', id).maybeSingle(),
      supabase.from('assessments').select('*').eq('child_id', id).order('assessed_at'),
      supabase.from('video_jobs').select('id, status, created_at, updated_at, skill:skills(id, title, emoji, axis)').eq('child_id', id).order('created_at', { ascending: false }),
      supabase.from('skills').select('*').order('id'),
      supabase.from('watch_logs').select('id, video_id, watched_on, response, imitated, note').eq('child_id', id).order('created_at', { ascending: false }).limit(60),
      supabase.from('teacch_assessments').select('id, assessed_at, answers, pass, emerging').eq('child_id', id).order('assessed_at'),
    ])
    if (!c.data) { setK(false); return }
    setK(c.data); setAs(a.data || []); setVids(v.data || []); setSkills(s.data || []); setLogs(w.data || []); setTa(t.data || [])
    loadPhotos()
  }
  const loadPhotos = async () => {
    const { data } = await supabase.storage.from('media').list(`children/${id}`, { limit: 12, sortBy: { column: 'created_at', order: 'desc' } })
    const files = (data || []).filter(f => f.name !== '.emptyFolderPlaceholder')
    if (!files.length) return setPhotos([])
    const { data: urls } = await supabase.storage.from('media').createSignedUrls(files.map(f => `children/${id}/${f.name}`), 600)
    setPhotos((urls || []).map((u, i) => ({ url: u.signedUrl, path: `children/${id}/${files[i].name}` })))
  }
  useEffect(() => { load() }, [id])

  if (k === false) return <Empty icon="kids" title="الملف غير موجود" action={<Link className="btn" to="/children">العودة للأطفال</Link>} />
  if (!k) return <div className="stack"><Skel h={120} r={24} /><Skel h={300} r={24} /></div>

  const last = as.at(-1), prev = as.at(-2), first = as[0]
  const recs = last ? recommendSkills(skills, last.answers, last) : []
  const top = last ? priorities(last)[0] : null
  const improvement = first && last && as.length > 1 && first.total ? Math.round(((first.total - last.total) / first.total) * 100) : null

  async function makeVideo(skill) {
    setBusySkill(skill.id)
    const { error } = await supabase.from('video_jobs').insert({
      child_id: k.id, skill_id: skill.id, status: 'scripting', priority: skill.axis === top?.n || skill.framework !== 'atec' ? 1 : 2,
      script: `فيديو «${skill.title}» بطولة ${k.full_name}. ${skill.description || ''}`.slice(0, 4000),
      scenes: draftScenes(k.full_name, skill),
    })
    setBusySkill(null)
    if (error) return toast(error.message, 'err')
    toast('أُضيف الفيديو إلى الاستوديو ✨'); load()
  }

  async function upload(e) {
    const files = [...e.target.files]; e.target.value = ''
    if (!files.length) return
    setUploading(true)
    let ok = 0
    try {
      for (const file of files) {
        try {
          const blob = await compress(file)
          if (!blob) throw new Error('bad image')
          const { error } = await supabase.storage.from('media').upload(`children/${k.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.webp`, blob, { contentType: 'image/webp' })
          if (error) toast(error.message, 'err'); else ok++
        } catch { toast(`تعذّرت قراءة الصورة ${file.name} (جرّب JPG أو PNG)`, 'err') }
      }
    } finally { setUploading(false) }
    if (ok) { toast('تم رفع الصور'); loadPhotos() }
  }
  async function removePhoto(p) {
    if (!confirm('حذف هذه الصورة؟')) return
    const { error } = await supabase.storage.from('media').remove([p.path])
    if (error) return toast(error.message, 'err')
    loadPhotos()
  }
  async function delAssessment(a) {
    if (!confirm(`حذف تقييم ${fmtDate(a.assessed_at)}؟`)) return
    const { error } = await supabase.from('assessments').delete().eq('id', a.id)
    if (error) return toast(error.message, 'err')
    toast('تم حذف التقييم'); load()
  }
  async function delChild() {
    if (!confirm(`حذف ملف ${k.full_name} نهائياً مع كل تقييماته وفيديوهاته؟ لا يمكن التراجع.`)) return
    const { error } = await supabase.from('children').delete().eq('id', k.id)
    if (error) return toast(error.message, 'err')
    toast('تم حذف الملف'); nav('/children')
  }

  return (
    <>
      <Link to="/children" className="crumb"><Icon name="back" size={16} />الأطفال</Link>
      <header className="child-hero" style={{ '--c': k.color }}>
        <KidFace child={k} size={96} />
        <div className="ch-info">
          <h1>{k.full_name}</h1>
          <p>{ageOf(k.birth_date)} · {k.gender === 'f' ? 'أنثى' : 'ذكر'} · وليّ الأمر: {k.parent_name || '—'} {k.parent_phone && <span dir="ltr">({k.parent_phone})</span>}</p>
          {k.notes && <p className="muted">{k.notes}</p>}
        </div>
        <div className="ch-actions">
          <Link className="btn" to={`/children/${k.id}/assess`}><Icon name="clip" />تقييم ATEC</Link>
          <Link className="btn ghost" to={`/children/${k.id}/teacch`}>🧩 ملف تيتش</Link>
          <button className="btn ghost" onClick={() => setEdit(true)}><Icon name="edit" />تعديل</button>
          <button className="icon-btn danger" onClick={delChild} aria-label="حذف الملف" title="حذف الملف"><Icon name="trash" /></button>
        </div>
      </header>

      {!last ? (
        <Empty icon="clip" title="لا يوجد تقييم ATEC بعد" text="ابدأ بالتقييم الأولي لتحديد الأولويات العلاجية وتفعيل المحرك الذكي."
          action={<Link className="btn" to={`/children/${k.id}/assess`}>بدء التقييم الأولي</Link>} />
      ) : (
        <>
          <section className="kpis small">
            <div className="kpi"><span className="kpi-l">الدرجة الكلية الحالية</span><b className="kpi-v">{last.total}<small> من 179</small></b></div>
            <div className="kpi"><span className="kpi-l">نسبة التحسّن منذ البداية</span><b className={'kpi-v ' + (improvement > 0 ? 'good' : '')}>{improvement == null ? '—' : `${improvement}%`}</b></div>
            <div className="kpi"><span className="kpi-l">المحور ذو الأولوية</span><b className="kpi-v sm" style={{ color: top.color }}>{top.emoji} {top.title}</b></div>
            <div className="kpi"><span className="kpi-l">فيديوهات جاهزة</span><b className="kpi-v">{vids.filter(v => v.status === 'ready').length}</b></div>
          </section>

          <section className="grid-2">
            <div className="card">
              <div className="card-h"><h2>تطوّر الدرجة الكلية</h2><span className="hint">أقل = أفضل</span></div>
              <Trend points={as.map(a => ({ v: a.total, label: fmtDate(a.assessed_at).replace(/\s\d{4}$/, '') }))} color={k.color} />
            </div>
            <div className="card center">
              <div className="card-h"><h2>المحاور: البداية مقابل الآن</h2></div>
              <Radar series={[{ label: 'البداية', color: '#ff8fb1', scores: first }, ...(as.length > 1 ? [{ label: 'الآن', color: '#26c6da', scores: last }] : [])]} />
              <div className="legend-inline"><span><i style={{ background: '#ff8fb1' }} />التقييم الأول</span>{as.length > 1 && <span><i style={{ background: '#26c6da' }} />آخر تقييم</span>}</div>
            </div>
          </section>

          <section className="grid-2">
            <div className="card">
              <div className="card-h"><h2>آخر تقييم مقارنة بالسابق</h2><span className="hint">{fmtDate(last.assessed_at)}</span></div>
              <AxisBars scores={last} compare={prev} />
            </div>
            <div className="card engine-card">
              <div className="card-h"><h2>✨ المحرك الذكي يقترح</h2><span className="hint">مبني على بنود ATEC الأشد</span></div>
              <ul className="rec-list">{recs.map(s => {
                const a = AXES[s.axis - 1]
                const exists = vids.some(v => v.skill?.id === s.id && v.status !== 'rejected')
                return (
                  <li key={s.id} style={{ '--c': a.color }}>
                    <SkillArt skill={s} size={46} />
                    <span className="rec-t"><b>{s.title}</b><small>{a.title} · البنود {s.atec_items.join('، ')}</small></span>
                    <span className="rec-m">{Math.round(s.score * 100)}%</span>
                    <button className="btn sm" disabled={exists || busySkill === s.id} onClick={() => makeVideo(s)}>{exists ? 'موجود' : busySkill === s.id ? <span className="spinner" /> : 'أنشئ فيديو'}</button>
                  </li>
                )
              })}</ul>
            </div>
          </section>
        </>
      )}

      <TeacchSection k={k} ta={ta} skills={skills} vids={vids} makeVideo={makeVideo} busySkill={busySkill} />
      <ScheduleEditor k={k} skills={skills} />

      <section className="grid-2">
        <div className="card">
          <div className="card-h"><h2>فيديوهات {k.full_name.split(' ')[0]}</h2><Link className="lnk" to="/videos">الاستوديو ←</Link></div>
          {vids.length ? <ul className="mini-list">{vids.map(v => (
            <li key={v.id}><Link to={`/videos?open=${v.id}`}><SkillArt skill={v.skill} size={40} /><span><b>{v.skill?.title || 'فيديو'}</b><small>{fmtDate(v.created_at)}</small></span><Badge color={STATUS[v.status].color}>{STATUS[v.status].label}</Badge></Link></li>
          ))}</ul> : <p className="muted">لا فيديوهات بعد — استعمل اقتراحات المحرك.</p>}
        </div>
        <div className="card">
          <div className="card-h"><h2>صور الطفل للتوليد</h2>
            <button className="btn sm ghost" onClick={() => fileRef.current.click()} disabled={uploading}>{uploading ? <span className="spinner" /> : <><Icon name="upload" size={16} />رفع صور</>}</button>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={upload} />
          </div>
          <p className="hint">صور واضحة للوجه والجسم من زوايا مختلفة. تُحفظ في مخزن خاص.</p>
          {photos.length ? <div className="photo-grid">{photos.map(p => (
            <figure key={p.path}><img src={p.url} alt="" loading="lazy" /><button className="icon-btn danger" onClick={() => removePhoto(p)} aria-label="حذف الصورة"><Icon name="trash" size={16} /></button></figure>
          ))}</div> : <button className="drop" onClick={() => fileRef.current.click()}><Icon name="upload" size={26} /><span>اضغط لرفع أول صور</span></button>}
        </div>
      </section>

      <section className="card">
        <div className="card-h"><h2>🏠 الممارسة في المنزل</h2><span className="hint">{k.parent_id ? 'يسجّلها وليّ الأمر من التطبيق' : 'اربط حساب وليّ الأمر من «تعديل»'}</span></div>
        <HomePractice logs={logs} vids={vids} />
      </section>

      {as.length > 0 && (
        <section className="card">
          <div className="card-h"><h2>سجل التقييمات</h2></div>
          <div className="table-wrap"><table className="tbl">
            <thead><tr><th>التاريخ</th>{AXES.map(a => <th key={a.n}>{a.emoji} {a.title}</th>)}<th>الكلية</th><th>المقيِّم</th><th>ملاحظة</th><th /></tr></thead>
            <tbody>{[...as].reverse().map(a => (
              <tr key={a.id}><td>{fmtDate(a.assessed_at)}</td>{AXES.map(x => <td key={x.n}>{a[x.key]}</td>)}<td><b>{a.total}</b></td>
                <td>{{ therapist: 'المعالج', parent: 'وليّ الأمر', joint: 'مشترك' }[a.rater]}</td><td className="muted">{a.note || '—'}</td>
                <td><button className="icon-btn" onClick={() => delAssessment(a)} aria-label="حذف التقييم"><Icon name="trash" size={16} /></button></td></tr>
            ))}</tbody>
          </table></div>
        </section>
      )}

      {edit && <ChildForm child={k} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); load() }} />}
    </>
  )
}

const FACES = ['😕', '🙂', '🤩']
function HomePractice({ logs, vids }) {
  if (!logs.length) return <p className="muted">لا توجد مشاهدات منزلية مسجّلة بعد.</p>
  const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (13 - i)); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })
  const per = Object.fromEntries(days.map(d => [d, logs.filter(l => l.watched_on === d)]))
  const imit = logs.filter(l => l.imitated).length
  const title = Object.fromEntries(vids.map(v => [v.id, v.skill]))
  return (
    <div className="home-prac">
      <div className="hp-stats"><span><b>{logs.length}</b>مشاهدة</span><span><b>{Math.round((imit / logs.length) * 100)}%</b>قلّد السلوك بعدها</span><span><b>{days.filter(d => per[d].length).length}/14</b>يوماً نشطاً</span></div>
      <div className="hp-days" aria-label="آخر 14 يوماً">{days.map(d => <i key={d} title={`${d}: ${per[d].length}`} style={{ '--n': Math.min(per[d].length, 3) }} />)}</div>
      <ul className="mini-list">{logs.filter(l => l.note).slice(0, 4).map(l => (
        <li key={l.id}><span className="vid-em">{FACES[l.response - 1]}</span><span><b>{title[l.video_id]?.title || 'فيديو'}</b><small>{fmtDate(l.watched_on)} · «{l.note}»</small></span></li>
      ))}</ul>
    </div>
  )
}

async function compress(file, max = 1600) {
  const img = await createImageBitmap(file)
  const s = Math.min(1, max / Math.max(img.width, img.height))
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * s), height: Math.round(img.height * s) })
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return new Promise(r => c.toBlob(r, 'image/webp', .85))
}
