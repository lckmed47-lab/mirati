import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import { STATUS, PIPELINE } from '../../lib/atec.js'
import { useAuth } from '../ctx.js'
import { Icon, Skel, Avatar, Badge, ago, useToast } from '../ui.jsx'
import { Trend, Donut, AxisBars } from '../charts.jsx'
import { KidFace, SkillArt } from '../art.jsx'

const MONTHS = ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']

export default function Overview() {
  const { profile, isAdmin } = useAuth()
  const toast = useToast()
  const [st, setSt] = useState(null)
  const [leads, setLeads] = useState(null)
  const [due, setDue] = useState(null)
  const [err, setErr] = useState('')

  const load = async () => {
    const [a, l, c] = await Promise.all([
      supabase.rpc('admin_stats'),
      supabase.from('leads').select('id, full_name, kind, wilaya, status, created_at').order('created_at', { ascending: false }).limit(5),
      supabase.from('children').select('id, full_name, color, gender, assessments(assessed_at, total)').order('assessed_at', { referencedTable: 'assessments', ascending: false }).limit(1, { referencedTable: 'assessments' }),
    ])
    if (a.error) return setErr(a.error.message)
    setSt(a.data); setLeads(l.data || [])
    const now = Date.now()
    setDue((c.data || []).map(k => ({ ...k, last: k.assessments?.[0] }))
      .filter(k => !k.last || now - new Date(k.last.assessed_at) > 80 * 864e5).slice(0, 5))
  }
  useEffect(() => { load() }, [])

  async function wipe() {
    if (!confirm('حذف كل البيانات التجريبية (الأطفال، تقييماتهم، فيديوهاتهم والطلبات التجريبية)؟ لا يمكن التراجع.')) return
    const { error } = await supabase.rpc('wipe_demo')
    if (error) return toast(error.message, 'err')
    toast('تم حذف البيانات التجريبية'); load()
  }

  const hour = new Date().getHours()
  const hello = hour < 12 ? 'صباح الخير' : hour < 18 ? 'مساء الخير' : 'مساء النور'
  const vids = st?.videos || {}
  const ready = vids.ready || 0, inPipe = PIPELINE.slice(0, 4).reduce((s, k) => s + (vids[k] || 0), 0)

  return (
    <>
      <header className="ph hero-ph">
        <div>
          <p className="kicker">{hello}، {profile?.full_name?.split(' ')[0]} 👋</p>
          <h1>لوحة القيادة العلاجية</h1>
          <p className="muted">نظرة فورية على الأطفال، تقييمات ATEC وخط إنتاج الفيديوهات.</p>
        </div>
        <div className="ph-actions">
          <Link className="btn ghost" to="/videos"><Icon name="film" />الاستوديو</Link>
          <Link className="btn" to="/children?new=1"><Icon name="plus" />طفل جديد</Link>
        </div>
      </header>
      {err && <p className="form-err">{err}</p>}

      <section className="kpis">
        <Kpi icon="kids" c="#7c6cf2" label="الأطفال المتابَعون" v={st?.children} to="/children" />
        <Kpi icon="clip" c="#26c6da" label="مشاهدات منزلية (7 أيام)" v={st?.views_7d} sub={st ? `${st.imitated_7d} مرة قلّد فيها السلوك` : ''} />
        <Kpi icon="film" c="#34c38f" label="فيديوهات جاهزة" v={st ? ready : undefined} sub={st ? `${inPipe} قيد الإنتاج` : ''} to="/videos" />
        <Kpi icon="inbox" c="#ff8a65" label="طلبات جديدة" v={st?.leads_new} sub={st ? `من ${st.leads} طلب` : ''} to="/leads" />
      </section>

      <section className="grid-2">
        <div className="card">
          <div className="card-h"><h2>متوسط الدرجة الكلية شهرياً</h2><span className="hint">أقل = أفضل</span></div>
          {st ? (st.monthly?.length ? <Trend points={st.monthly.map(m => ({ v: Math.round(m.avg_total), label: MONTHS[+m.month.slice(5) - 1] }))} /> : <p className="muted">لا توجد تقييمات بعد.</p>) : <Skel h={200} />}
        </div>
        <div className="card">
          <div className="card-h"><h2>خط إنتاج الفيديو</h2><Link to="/videos" className="lnk">فتح ←</Link></div>
          {st ? (
            <div className="donut-row">
              <Donut parts={Object.keys(STATUS).map(k => ({ k, v: vids[k] || 0, color: STATUS[k].color }))} label={Object.values(vids).reduce((s, v) => s + v, 0)} sub="فيديو" />
              <ul className="legend-list">{Object.entries(STATUS).map(([k, s]) => <li key={k}><i style={{ background: s.color }} />{s.label}<b>{vids[k] || 0}</b></li>)}</ul>
            </div>
          ) : <Skel h={170} />}
        </div>
      </section>

      <section className="grid-3">
        <div className="card">
          <div className="card-h"><h2>متوسط المحاور (آخر تقييم)</h2></div>
          {st ? <AxisBars scores={st.avg_axes} /> : <Skel h={180} />}
        </div>
        <div className="card">
          <div className="card-h"><h2>بحاجة لإعادة القياس</h2><span className="hint">+80 يوماً</span></div>
          {due ? (due.length ? <ul className="mini-list">{due.map(k => (
            <li key={k.id}><Link to={`/children/${k.id}/assess`}><KidFace child={k} size={38} /><span><b>{k.full_name}</b><small>{k.last ? `آخر تقييم ${ago(k.last.assessed_at)}` : 'لم يُقيَّم بعد'}</small></span><Icon name="back" size={16} /></Link></li>
          ))}</ul> : <p className="muted ok-line">✓ كل الأطفال مقيَّمون حديثاً</p>) : <Skel h={160} />}
        </div>
        <div className="card">
          <div className="card-h"><h2>آخر طلبات الانضمام</h2><Link to="/leads" className="lnk">الكل ←</Link></div>
          {leads ? (leads.length ? <ul className="mini-list">{leads.map(l => (
            <li key={l.id}><Link to="/leads"><Avatar name={l.full_name} color="#ff8a65" size={36} /><span><b>{l.full_name}</b><small>{{ parent: 'وليّ أمر', therapist: 'معالج', center: 'مركز', other: 'آخر' }[l.kind]} · {l.wilaya || '—'} · {ago(l.created_at)}</small></span>{l.status === 'new' && <Badge color="#ff8a65">جديد</Badge>}</Link></li>
          ))}</ul> : <p className="muted">لا طلبات بعد.</p>) : <Skel h={160} />}
        </div>
      </section>

      {isAdmin && (
        <section className="card demo-card">
          <div><b>🧪 البيانات التجريبية</b><p className="muted">المنصة تحتوي أطفالاً وتقييمات وفيديوهات تجريبية لتبدو حية. احذفها عند إضافة حالات حقيقية.</p></div>
          <button className="btn danger ghost" onClick={wipe}><Icon name="trash" />حذف البيانات التجريبية</button>
        </section>
      )}
    </>
  )
}

function Kpi({ icon, c, label, v, sub, to }) {
  const body = (
    <>
      <span className="kpi-ic" style={{ '--c': c }}><Icon name={icon} /></span>
      <span className="kpi-l">{label}</span>
      <b className="kpi-v">{v ?? <Skel h={34} w={60} />}</b>
      {sub && <small>{sub}</small>}
    </>
  )
  return to ? <Link to={to} className="kpi" style={{ '--c': c }}>{body}</Link> : <div className="kpi" style={{ '--c': c }}>{body}</div>
}
