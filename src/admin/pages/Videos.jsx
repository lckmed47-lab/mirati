import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { AXES, STATUS, PIPELINE, draftScenes } from '../../lib/atec.js'
import { Icon, Skel, Avatar, Modal, Field, useToast, ago } from '../ui.jsx'
import { KidFace, SkillArt } from '../art.jsx'
import { CartoonPlayer, hasCartoon } from '../cartoon.jsx'

const COLS = [...PIPELINE, 'rejected']
const PRI = { 1: ['عاجل', '#f46a6a'], 2: ['عادي', '#8b93a7'], 3: ['منخفض', '#b9bfcc'] }

export default function Videos() {
  const toast = useToast()
  const [jobs, setJobs] = useState(null)
  const [params, setParams] = useSearchParams()
  const [creating, setCreating] = useState(false)
  const [drag, setDrag] = useState(null)
  const [over, setOver] = useState(null)
  const [showRejected, setShowRejected] = useState(false)

  const load = () => supabase.from('video_jobs')
      .select('*, child:children(id, full_name, color, gender, parent_id), skill:skills(id, title, emoji, axis, duration_sec, description)')
    .order('priority').order('updated_at', { ascending: false })
    .then(({ data, error }) => error ? toast(error.message, 'err') : setJobs(data))
  useEffect(() => { load() }, [])

  async function move(job, status) {
    if (job.status === status) return
    setJobs(js => js.map(j => j.id === job.id ? { ...j, status } : j))
    const { error } = await supabase.from('video_jobs').update({ status }).eq('id', job.id)
    if (error) { toast(error.message, 'err'); load() } else if (status === 'ready') toast(job.child?.parent_id ? `«${job.skill?.title}» أُرسل لوليّ الأمر ✓` : `«${job.skill?.title}» جاهز، لكن الطفل غير مربوط بحساب وليّ أمر`, job.child?.parent_id ? 'ok' : 'err')
    else toast(`«${job.skill?.title}» → ${STATUS[status].label}`)
  }

  const openId = params.get('open')
  const open = jobs?.find(j => j.id === openId)
  const cols = showRejected ? COLS : PIPELINE

  return (
    <>
      <header className="ph">
        <div><h1>استوديو الفيديو</h1><p className="muted">خط إنتاج فيديوهات النمذجة الذاتية — اسحب البطاقات بين المراحل.</p></div>
        <div className="ph-actions">
          <button className="btn ghost" onClick={() => setShowRejected(s => !s)}>{showRejected ? 'إخفاء المرفوضة' : `المرفوضة (${jobs?.filter(j => j.status === 'rejected').length ?? 0})`}</button>
          <button className="btn" onClick={() => setCreating(true)}><Icon name="plus" />فيديو جديد</button>
        </div>
      </header>

      <div className="board" style={{ '--cols': cols.length }}>
        {cols.map(st => {
          const list = (jobs || []).filter(j => j.status === st)
          return (
            <section key={st} className={'col' + (over === st ? ' over' : '')} style={{ '--c': STATUS[st].color }}
              onDragOver={e => { e.preventDefault(); setOver(st) }} onDragLeave={() => setOver(null)}
              onDrop={() => { setOver(null); drag && move(drag, st) }} aria-label={STATUS[st].label}>
              <header><i />{STATUS[st].label}<b>{jobs ? list.length : ''}</b></header>
              <div className="col-body">
                {!jobs ? [1, 2].map(i => <Skel key={i} h={96} r={16} />) : list.map(j => (
                  <button key={j.id} className="job" draggable onDragStart={() => setDrag(j)} onDragEnd={() => setDrag(null)}
                    onClick={() => setParams({ open: j.id })} style={{ '--k': j.child?.color }}>
                    <span className="job-top"><SkillArt skill={j.skill} size={38} /><b>{j.skill?.title || 'بدون مهارة'}</b></span>
                    <span className="job-mid"><KidFace child={j.child} size={26} ring={false} />{j.child?.full_name}</span>
                    <span className="job-foot">
                      <span className="pri" style={{ '--p': PRI[j.priority][1] }}>{PRI[j.priority][0]}</span>
                      {j.video_path && <span title="ملف فيديو مرفوع">📎</span>}
                      {!j.video_path && hasCartoon(j.skill) && <span className="toon-tag" title="فيديو كرتوني جاهز يُولَّد تلقائياً">🎨 كرتوني</span>}
                      <small>{ago(j.updated_at)}</small>
                    </span>
                  </button>
                ))}
                {jobs && !list.length && <p className="col-empty">لا شيء هنا</p>}
              </div>
            </section>
          )
        })}
      </div>

      {open && <Studio job={open} onClose={() => setParams({}, { replace: true })} onChange={load} move={move} />}
      {creating && <NewJob onClose={() => setCreating(false)} onCreated={id => { setCreating(false); load().then(() => setParams({ open: id })) }} />}
    </>
  )
}

function Studio({ job, onClose, onChange, move }) {
  const toast = useToast()
  const [scenes, setScenes] = useState(job.scenes?.length ? job.scenes : draftScenes(job.child?.full_name, job.skill))
  const [script, setScript] = useState(job.script || '')
  const [notes, setNotes] = useState(job.notes || '')
  const [priority, setPriority] = useState(job.priority)
  const [videoUrl, setVideoUrl] = useState(null)
  const [busy, setBusy] = useState(false)
  const [up, setUp] = useState(0)
  const fileRef = useRef()
  const idx = PIPELINE.indexOf(job.status)

  useEffect(() => {
    let live = true
    setVideoUrl(null)
    if (job.video_path) supabase.storage.from('media').createSignedUrl(job.video_path, 3600).then(({ data }) => { if (live) setVideoUrl(data?.signedUrl) })
    return () => { live = false }
  }, [job.video_path])

  async function save(extra = {}, { close = true } = {}) {
    setBusy(true)
    const { error } = await supabase.from('video_jobs').update({ scenes, script, notes: notes || null, priority, ...extra }).eq('id', job.id)
    setBusy(false)
    if (error) return toast(error.message, 'err')
    if (extra.status === 'ready') toast(job.child?.parent_id ? 'أُرسل الفيديو لوليّ الأمر ✓ سيظهر في تطبيقه' : 'الفيديو جاهز، لكن هذا الطفل غير مربوط بحساب وليّ أمر بعد (ملف الطفل ← تعديل)', job.child?.parent_id ? 'ok' : 'err')
    else toast(extra.status ? `نُقل إلى «${STATUS[extra.status].label}»` : 'تم الحفظ')
    onChange()
    if (close) onClose()
  }
  async function uploadVideo(e) {
    const f = e.target.files[0]; e.target.value = ''
    if (!f) return
    if (f.size > 50 * 1024 * 1024) return toast('الحد الأقصى 50 ميغابايت', 'err')
    setUp(1)
    const ext = (f.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '')
    const path = `videos/${job.id}-${Date.now()}.${ext}` // new name each time, so a replaced video is never served from the old URL
    const old = job.video_path
    const { error } = await supabase.storage.from('media').upload(path, f, { upsert: true, contentType: f.type })
    setUp(0)
    if (error) return toast(error.message, 'err')
    await save({ video_path: path, status: job.status === 'generating' || job.status === 'scripting' || job.status === 'requested' ? 'review' : job.status }, { close: false })
    if (old && old !== path) supabase.storage.from('media').remove([old])
  }
  async function del() {
    if (!confirm('حذف هذا الفيديو من خط الإنتاج؟')) return
    if (job.video_path) await supabase.storage.from('media').remove([job.video_path])
    const { error } = await supabase.from('video_jobs').delete().eq('id', job.id)
    if (error) return toast(error.message, 'err')
    toast('تم الحذف'); onClose(); onChange()
  }
  const total = scenes.reduce((s, x) => s + (+x.sec || 0), 0)
  const axis = AXES[(job.skill?.axis || 1) - 1]

  return (
    <Modal wide title={`${job.skill?.emoji || '🎬'} ${job.skill?.title || 'فيديو'} — ${job.child?.full_name}`} onClose={onClose}
      footer={<>
        <button className="icon-btn danger" onClick={del} aria-label="حذف"><Icon name="trash" /></button>
        <span className="grow" />
        {job.status !== 'rejected' && job.status !== 'ready' && <button className="btn ghost danger" onClick={() => { move(job, 'rejected'); onClose() }}>رفض</button>}
        <button className="btn ghost" onClick={() => save()} disabled={busy}>حفظ</button>
        {idx >= 0 && idx < PIPELINE.length - 2 && <button className="btn ghost" onClick={() => save({ status: PIPELINE[idx + 1] })} disabled={busy}>نقل إلى «{STATUS[PIPELINE[idx + 1]].label}» ←</button>}
        {idx >= 0 && idx < PIPELINE.length - 1 && <button className="btn" onClick={() => save({ status: 'ready' })} disabled={busy}>✓ إرسال لوليّ الأمر</button>}
        {job.status === 'rejected' && <button className="btn" onClick={() => { move(job, 'scripting'); onClose() }}>إعادة فتح</button>}
      </>}>
      <ol className="pipe">
        {PIPELINE.map((s, i) => <li key={s} className={i < idx ? 'done' : i === idx ? 'cur' : ''} style={{ '--c': STATUS[s].color }}><span>{i < idx ? '✓' : i + 1}</span>{STATUS[s].label}</li>)}
      </ol>
      {job.status === 'rejected' && <p className="form-err">هذا الفيديو مرفوض. {job.notes}</p>}

      <div className="studio">
        <div className="studio-l">
          <Player scenes={scenes} child={job.child} skill={job.skill} videoUrl={videoUrl} />
          <div className="upl">
            <button className="btn ghost block" onClick={() => fileRef.current.click()} disabled={!!up}>
              {up ? <><span className="spinner" />جارٍ الرفع…</> : <><Icon name="upload" size={18} />{job.video_path ? 'استبدال ملف الفيديو' : 'رفع الفيديو المولَّد (MP4)'}</>}
            </button>
            <input ref={fileRef} type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={uploadVideo} />
            <small className="hint">بعد توليد المقطع بأداة الذكاء الاصطناعي، ارفعه هنا ليراجعه المعالج ثم يصبح جاهزاً للطفل.</small>
          </div>
        </div>
        <div className="studio-r">
          <div className="card-h"><h3>السيناريو المصوَّر</h3><span className="hint">{scenes.length} مشاهد · {total} ثانية</span></div>
          <ol className="scene-list">
            {scenes.map((s, i) => (
              <li key={i}>
                <span className="sc-n" style={{ background: axis.color }}>{i + 1}</span>
                <textarea rows={2} value={s.t} aria-label={`المشهد ${i + 1}`} onChange={e => setScenes(sc => sc.map((x, j) => j === i ? { ...x, t: e.target.value } : x))} />
                <label className="sec"><input type="number" min="2" max="120" dir="ltr" value={s.sec} aria-label="المدة بالثواني" onChange={e => setScenes(sc => sc.map((x, j) => j === i ? { ...x, sec: +e.target.value } : x))} /><small>ث</small></label>
                <button className="icon-btn" onClick={() => setScenes(sc => sc.filter((_, j) => j !== i))} aria-label="حذف المشهد" disabled={scenes.length < 2}><Icon name="x" size={16} /></button>
              </li>
            ))}
          </ol>
          <div className="row-btns">
            <button className="btn sm ghost" onClick={() => setScenes(sc => [...sc, { t: 'مشهد جديد', sec: 6 }])}><Icon name="plus" size={16} />مشهد</button>
            <button className="btn sm ghost" onClick={() => { setScenes(draftScenes(job.child?.full_name, job.skill)); toast('أُعيدت صياغة المشاهد تلقائياً') }}><Icon name="spark" size={16} />صياغة تلقائية</button>
          </div>
          <Field label="نص التوجيه (Prompt) لمحرك التوليد"><textarea rows={4} value={script} onChange={e => setScript(e.target.value)} maxLength={4000} /></Field>
          <button className="btn sm ghost" onClick={() => { navigator.clipboard?.writeText(buildPrompt(job, scenes)); toast('نُسخ النص الكامل للتوليد') }}><Icon name="clip" size={16} />نسخ برومبت كامل للتوليد</button>
          <div className="row2">
            <Field label="الأولوية"><select value={priority} onChange={e => setPriority(+e.target.value)}><option value={1}>عاجل</option><option value={2}>عادي</option><option value={3}>منخفض</option></select></Field>
            <Field label="ملاحظات المعالج"><input value={notes} onChange={e => setNotes(e.target.value)} maxLength={1000} /></Field>
          </div>
        </div>
      </div>
    </Modal>
  )
}

function buildPrompt(job, scenes) {
  return [
    `Video self-modeling clip for a child with autism. The hero is the child in the reference photos (${job.child?.full_name}).`,
    `Target skill: ${job.skill?.title}. ${job.skill?.description || ''}`,
    'Style: calm, bright, familiar home setting, no sudden sounds, slow camera, the child always succeeds.',
    ...scenes.map((s, i) => `Scene ${i + 1} (${s.sec}s): ${s.t}`),
  ].join('\n')
}

/* The real uploaded video; else the cartoon film when the skill has one; else the animated storyboard */
export function Player(p) {
  if (!p.videoUrl && hasCartoon(p.skill)) return <CartoonPlayer child={p.child} skill={p.skill} onDone={p.onDone} />
  return <StoryPlayer {...p} />
}
function StoryPlayer({ scenes, child, skill, videoUrl, onDone }) {
  const [i, setI] = useState(-1)
  const [t0, setT0] = useState(0)
  const [prog, setProg] = useState(0)
  const total = scenes.reduce((s, x) => s + (+x.sec || 0), 0) || 1
  useEffect(() => {
    if (i < 0) return
    let raf
    const tick = () => {
      const el = (performance.now() - t0) / 1000 * 4 // 4× speed preview
      let acc = 0, cur = scenes.length
      for (let j = 0; j < scenes.length; j++) { acc += +scenes[j].sec || 0; if (el < acc) { cur = j; break } }
      setProg(Math.min(1, el / total))
      if (cur >= scenes.length) { setI(-2); onDone?.(); return }
      setI(cur); raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [t0]) // eslint-disable-line
  const play = () => { setT0(performance.now()); setI(0) }

  if (videoUrl) return <div className="player"><video src={videoUrl} controls playsInline onEnded={() => onDone?.()} /></div>
  const sc = scenes[i]
  return (
    <div className="player sb" style={{ '--k': child?.color }}>
      <div className="sb-stage">
        {i >= 0 && sc ? (
          <div className="sb-scene" key={i}>
            <div className="sb-hero"><KidFace child={child} size={96} /><span className="sb-em"><SkillArt skill={skill} size={46} /></span></div>
            <p>{sc.t}</p>
          </div>
        ) : (
          <button className="sb-play" onClick={play} aria-label="معاينة السيناريو">
            <span><Icon name="play" size={30} /></span>
            <b>{i === -2 ? 'إعادة المعاينة' : 'معاينة السيناريو'}</b><small>عرض تقريبي للمشاهد قبل التوليد</small>
          </button>
        )}
      </div>
      <div className="sb-bar">{scenes.map((s, j) => <i key={j} style={{ flex: +s.sec || 1 }} className={j < i || i === -2 ? 'done' : j === i ? 'cur' : ''} />)}</div>
      {i >= 0 && <div className="sb-prog" style={{ width: `${prog * 100}%` }} />}
    </div>
  )
}

function NewJob({ onClose, onCreated }) {
  const toast = useToast()
  const [kids, setKids] = useState([])
  const [skills, setSkills] = useState([])
  const [f, setF] = useState({ child_id: '', skill_id: '', priority: 2 })
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    supabase.from('children').select('id, full_name').order('full_name').then(({ data }) => setKids(data || []))
    supabase.from('skills').select('*').order('axis').then(({ data }) => setSkills(data || []))
  }, [])
  async function create() {
    if (!f.child_id || !f.skill_id) return toast('اختر الطفل والمهارة', 'err')
    setBusy(true)
    const child = kids.find(k => k.id === f.child_id), skill = skills.find(s => s.id === +f.skill_id)
    const { data, error } = await supabase.from('video_jobs').insert({
      child_id: f.child_id, skill_id: skill.id, priority: +f.priority, status: 'scripting',
      script: `فيديو «${skill.title}» بطولة ${child.full_name}. ${skill.description || ''}`.slice(0, 4000),
      scenes: draftScenes(child.full_name, skill),
    }).select('id').single()
    setBusy(false)
    if (error) return toast(error.message, 'err')
    toast('أُنشئ الفيديو وصيغ السيناريو تلقائياً ✨'); onCreated(data.id)
  }
  return (
    <Modal title="فيديو جديد" onClose={onClose} footer={<><button className="btn ghost" onClick={onClose}>إلغاء</button><button className="btn" onClick={create} disabled={busy}>{busy ? <span className="spinner" /> : 'إنشاء وصياغة السيناريو'}</button></>}>
      <div className="form-grid">
        <Field label="الطفل"><select value={f.child_id} onChange={e => setF({ ...f, child_id: e.target.value })}><option value="">— اختر —</option>{kids.map(k => <option key={k.id} value={k.id}>{k.full_name}</option>)}</select></Field>
        <Field label="المهارة">
          <select value={f.skill_id} onChange={e => setF({ ...f, skill_id: e.target.value })}>
            <option value="">— اختر —</option>
            {AXES.map(a => <optgroup key={a.n} label={`${a.emoji} ${a.title}`}>{skills.filter(s => s.axis === a.n).map(s => <option key={s.id} value={s.id}>{s.emoji} {s.title}</option>)}</optgroup>)}
          </select>
        </Field>
        <Field label="الأولوية"><select value={f.priority} onChange={e => setF({ ...f, priority: e.target.value })}><option value={1}>عاجل</option><option value={2}>عادي</option><option value={3}>منخفض</option></select></Field>
        <p className="hint">💡 لاقتراحات مبنية على تقييم ATEC للطفل، افتح ملفه واستعمل «المحرك الذكي».</p>
      </div>
    </Modal>
  )
}

