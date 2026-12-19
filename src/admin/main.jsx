import { StrictMode, Component, useEffect, useState } from 'react'
import { AuthCtx, useAuth, NavCounts } from './ctx.js'
import { createRoot } from 'react-dom/client'
import { HashRouter, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { Icon, ToastProvider, Avatar, useToast } from './ui.jsx'
import Login, { NewPassword } from './pages/Login.jsx'
import Overview from './pages/Overview.jsx'
import Children from './pages/Children.jsx'
import ChildDetail from './pages/ChildDetail.jsx'
import AssessmentForm from './pages/AssessmentForm.jsx'
import TeacchForm from './pages/TeacchForm.jsx'
import Videos from './pages/Videos.jsx'
import Skills from './pages/Skills.jsx'
import Leads from './pages/Leads.jsx'
import Users from './pages/Users.jsx'
import Requests from './pages/Requests.jsx'
import ParentApp from './parent/ParentApp.jsx'
import { SITE, setupPlatform } from './native.js'
import './admin.css'
import './glass.css'


function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(null)
  const [profileFor, setProfileFor] = useState(null) // user id whose profile has been fetched

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    let live = true
    if (!session?.user) { setProfile(null); setProfileFor(null); return }
    supabase.from('profiles').select('id, full_name, role, created_at').eq('id', session.user.id).maybeSingle()
      .then(({ data }) => { if (live) { setProfile(data); setProfileFor(session.user.id) } })
    return () => { live = false }
  }, [session?.user?.id])

  const profileLoading = !!session?.user && profileFor !== session.user.id
  const value = { session, profile, profileLoading, isAdmin: profile?.role === 'admin', signOut: () => supabase.auth.signOut() }
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

const NAV = [
  { to: '/', icon: 'home', label: 'نظرة عامة', end: true },
  { to: '/children', icon: 'kids', label: 'الأطفال' },
  { to: '/videos', icon: 'film', label: 'استوديو الفيديو' },
  { to: '/skills', icon: 'book', label: 'مكتبة المهارات' },
  { to: '/requests', icon: 'chat', label: 'رسائل الأولياء', badge: 'requests' },
  { to: '/leads', icon: 'inbox', label: 'طلبات الانضمام', badge: 'leads' },
  { to: '/users', icon: 'users', label: 'الفريق', admin: true },
]


function Shell({ children }) {
  const { profile, isAdmin, signOut, session } = useAuth()
  const [open, setOpen] = useState(false)
  const [counts, setCounts] = useState({ leads: 0, requests: 0 })
  const loc = useLocation()
  const refresh = () => Promise.all([
    supabase.from('leads').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    supabase.from('parent_requests').select('id', { count: 'exact', head: true }).eq('status', 'new'),
  ]).then(([l, r]) => setCounts({ leads: l.count || 0, requests: r.count || 0 }))
  useEffect(() => { refresh() }, [])
  // live: a parent's message or a home viewing shows up without reloading
  const toast = useToast()
  useEffect(() => {
    const ch = supabase.channel('team-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'mirati', table: 'parent_requests' }, ({ new: r }) => {
        toast(r.kind === 'video' ? '🎬 طلب فيديو جديد من وليّ أمر' : '💬 ملاحظة جديدة من وليّ أمر'); refresh()
        window.dispatchEvent(new Event('mirati:requests'))
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'mirati', table: 'watch_logs' }, () => window.dispatchEvent(new Event('mirati:watch')))
      .subscribe()
    const vis = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', vis)
    return () => { supabase.removeChannel(ch); document.removeEventListener('visibilitychange', vis) }
  }, []) // eslint-disable-line
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [loc.pathname])
  return (
    <NavCounts.Provider value={{ ...counts, refresh }}>
      <div className={'shell' + (open ? ' nav-open' : '')}>
        <aside className="side">
          <a className="side-brand" href={SITE}><img src="../logo.png" alt="" width="36" height="36" /><span><b>مرآتي</b><small>لوحة التحكم</small></span></a>
          <nav aria-label="القائمة الرئيسية">
            {NAV.filter(n => !n.admin || isAdmin).map(n => (
              <NavLink key={n.to} to={n.to} end={n.end} className="side-link">
                <Icon name={n.icon} /><span>{n.label}</span>
                {n.badge && counts[n.badge] > 0 && <em>{counts[n.badge]}</em>}
              </NavLink>
            ))}
          </nav>
          <div className="side-card">
            <span className="glow" />
            <b>✨ نصيحة</b>
            <p>أعد تطبيق ATEC كل 3 أشهر لقياس أثر الفيديوهات بدقة.</p>
          </div>
          <div className="side-user">
            <Avatar name={profile?.full_name} size={38} />
            <span><b>{profile?.full_name || session?.user?.email}</b><small>{{ admin: 'مدير', therapist: 'معالج' }[profile?.role] || ''}</small></span>
            <button className="icon-btn dark" onClick={signOut} aria-label="تسجيل الخروج" title="تسجيل الخروج"><Icon name="out" /></button>
          </div>
        </aside>
        <div className="scrim" onClick={() => setOpen(false)} />
        <div className="main">
          <div className="topbar-m">
            <button className="icon-btn" onClick={() => setOpen(true)} aria-label="فتح القائمة"><Icon name="menu" /></button>
            <b>مرآتي</b>
            <a className="icon-btn" href={SITE} aria-label="الصفحة الرئيسية"><Icon name="ext" /></a>
          </div>
          <div className="page" key={loc.pathname}>{children}</div>
        </div>
      </div>
    </NavCounts.Provider>
  )
}

function Gate() {
  const { session, profile, profileLoading, signOut } = useAuth()
  const [recovery, setRecovery] = useState(() => sessionStorage.getItem('mirati-recovery') === '1')
  useEffect(() => { const { data } = supabase.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') setRecovery(true) }); return () => data.subscription.unsubscribe() }, [])
  if (session === undefined || (session && profileLoading)) return <div className="boot"><div className="boot-logo"><img src="../logo.png" alt="" width="64" height="64" /></div></div>
  if (!session) return <Login />
  if (recovery) return <NewPassword onDone={() => { sessionStorage.removeItem('mirati-recovery'); setRecovery(false) }} />
  if (profile?.role === 'parent') return <ParentApp />
  if (!profile || !['admin', 'therapist'].includes(profile.role)) {
    return (
      <div className="wait">
        <div className="wait-card">
          <div className="wait-ic">⏳</div>
          <h1>حسابك بانتظار الموافقة</h1>
          <p>تم إنشاء حسابك بنجاح. سيفعّل الفريق حسابك قريباً: كوليّ أمر (مع ربطه بملف طفلك) أو كمعالج.</p>
          <button className="btn ghost" onClick={signOut}>تسجيل الخروج</button>
        </div>
      </div>
    )
  }
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/children" element={<Children />} />
        <Route path="/children/:id" element={<ChildDetail />} />
        <Route path="/children/:id/assess" element={<AssessmentForm />} />
        <Route path="/children/:id/teacch" element={<TeacchForm />} />
        <Route path="/videos" element={<Videos />} />
        <Route path="/skills" element={<Skills />} />
        <Route path="/requests" element={<Requests />} />
        <Route path="/leads" element={<Leads />} />
        <Route path="/users" element={profile.role === 'admin' ? <Users /> : <Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  )
}

function Platform() {
  const navigate = useNavigate()
  useEffect(() => { setupPlatform(navigate) }, []) // eslint-disable-line
  return null
}

class Boundary extends Component {
  state = { err: null }
  static getDerivedStateFromError(err) { return { err } }
  render() {
    if (this.state.err) return (
      <div className="wait"><div className="wait-card"><div className="wait-ic">😕</div><h1>حدث خطأ غير متوقع</h1>
        <p>{String(this.state.err.message || this.state.err)}</p>
        <button className="btn" onClick={() => { this.setState({ err: null }); location.reload() }}>أعد المحاولة</button></div></div>
    )
    return this.props.children
  }
}

// An e-mail confirmation link lands here with the session (or an error) in the URL hash.
// Let Supabase read it before the hash router touches the hash.
const authHash = /access_token=|error_description=/.test(location.hash)
// a password-reset link: after signing in, ask for the new password first
if (/type=recovery/.test(location.hash)) sessionStorage.setItem('mirati-recovery', '1')
if (/error_description=/.test(location.hash)) {
  const msg = new URLSearchParams(location.hash.slice(1)).get('error_description')
  sessionStorage.setItem('mirati-auth-error', msg || 'link error')
}
;(authHash ? supabase.auth.getSession().catch(() => {}) : Promise.resolve()).then(() => {
  if (authHash) history.replaceState(null, '', location.pathname + '#/')
  renderApp()
})

function renderApp() {
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Boundary>
      <ToastProvider>
        <AuthProvider>
          <HashRouter><Platform /><Gate /></HashRouter>
        </AuthProvider>
      </ToastProvider>
    </Boundary>
  </StrictMode>
)
}
