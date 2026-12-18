import { useEffect, useRef, useState } from 'react'
import { supabase, APP_ID } from '../../lib/supabase.js'
import { SITE, isNative } from '../native.js'

// Accounts that signed in on this device (e-mail and first name only — never the password:
// the password is offered by the phone's own keychain / password manager).
const KNOWN = 'mirati-accounts'
const known = () => { try { return JSON.parse(localStorage.getItem(KNOWN)) || [] } catch { return [] } }
export function rememberAccount(email, name) {
  const list = known().filter(a => a.email !== email)
  localStorage.setItem(KNOWN, JSON.stringify([{ email, name: name || email.split('@')[0] }, ...list].slice(0, 4)))
}

export default function Login() {
  const [mode, setMode] = useState('in')
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [err, setErr] = useState(() => {
    const e = sessionStorage.getItem('mirati-auth-error') // cleared in the effect below (StrictMode runs this twice)
    return e ? 'رابط التأكيد منتهي أو مستعمل من قبل. إذا كنت أكّدت بريدك، سجّل الدخول مباشرة بكلمة المرور.' : ''
  })
  const [info, setInfo] = useState('')
  useEffect(() => { sessionStorage.removeItem('mirati-auth-error') }, [])
  const [busy, setBusy] = useState(false)
  const [accounts, setAccounts] = useState(known)
  const pwRef = useRef()
  function pick(a) { setMode('in'); setF(x => ({ ...x, email: a.email, password: '' })); setTimeout(() => pwRef.current?.focus(), 50) }
  function forget(a) { const l = known().filter(x => x.email !== a.email); localStorage.setItem(KNOWN, JSON.stringify(l)); setAccounts(l) }
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault(); setErr(''); setInfo('')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) return setErr('صيغة البريد الإلكتروني غير صحيحة.')
    if (mode === 'reset') {
      // e-mail a one-time link; it opens the app on a «new password» screen
      setBusy(true)
      const { error } = await supabase.auth.resetPasswordForEmail(f.email.trim(), { redirectTo: 'https://mirati.surge.sh/app/' })
      setBusy(false)
      if (error) return setErr(/rate limit|security purposes/i.test(error.message) ? 'أُرسلت رسالة قبل قليل. افتح بريدك (وSpam)، أو انتظر ساعة ثم أعد المحاولة.' : error.message)
      return setInfo('أرسلنا رابطاً إلى بريدك. افتحه على هذا الجهاز، ثم اختر كلمة مرور جديدة.')
    }
    if (f.password.length < 8) return setErr('كلمة المرور يجب أن تحتوي 8 أحرف على الأقل.')
    if (mode === 'up' && f.name.trim().length < 2) return setErr('اكتب اسمك الكامل.')
    setBusy(true)
    try {
      if (mode === 'in') {
        const { data, error } = await supabase.auth.signInWithPassword({ email: f.email, password: f.password })
        if (error) throw error
        rememberAccount(f.email.trim().toLowerCase(), data.user?.user_metadata?.full_name)
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: f.email, password: f.password,
          options: { data: { full_name: f.name.trim(), app: APP_ID }, emailRedirectTo: isNative ? 'https://mirati.surge.sh/app/' : location.origin + location.pathname },
        })
        if (error) throw error
        // Supabase answers an existing e-mail with a fake success and no identities
        if (data.user && !data.user.identities?.length) { setMode('in'); setInfo('هذا البريد مسجّل مسبقاً. أدخل كلمة المرور واضغط «دخول».'); return }
        if (!data.session) setInfo('أرسلنا رابط تأكيد إلى بريدك. افتحه، ثم ارجع هنا وسجّل الدخول.')
      }
    } catch (ex) {
      const m = ex.message || ''
      setErr(m.includes('Invalid login') ? 'البريد أو كلمة المرور غير صحيحة.'
        : m.includes('not confirmed') ? 'لم يتم تأكيد البريد بعد. افتح رابط التأكيد في بريدك.'
        : m.includes('already registered') ? 'هذا البريد مسجّل مسبقاً. سجّل الدخول.'
        : /rate limit|security purposes/i.test(m) ? (mode === 'up'
          ? 'إذا ضغطت «إنشاء» من قبل فحسابك أُنشئ غالباً: افتح رسالة التأكيد في بريدك (وفي مجلد Spam)، ثم سجّل الدخول من تبويب «دخول». لا تعد إنشاء الحساب.'
          : 'محاولات كثيرة. انتظر دقيقة ثم أعد المحاولة.') : m)
    } finally { setBusy(false) }
  }

  return (
    <div className="login">
      <div className="login-art" aria-hidden="true">
        <div className="orb o1" /><div className="orb o2" /><div className="orb o3" />
        <div className="login-quote">
          <span className="float-logo"><i className="ripple" /><i className="ripple r2" /><img src="../logo.png" alt="" width="96" height="96" /></span>
          <h2>كل طفل يستحق أن يرى<br /><span className="iri">أفضل نسخة من نفسه</span>.</h2>
          <p>لوحة تحكم الفريق العلاجي: الأطفال، تقييمات ATEC، واستوديو فيديوهات النمذجة الذاتية.</p>
        </div>
      </div>
      <form className="login-form" onSubmit={submit} noValidate method="post" action="#">
        <a href={SITE} className="back-link">← العودة للموقع</a>
        <h1>{mode === 'in' ? 'مرحباً بعودتك' : mode === 'reset' ? 'استعادة كلمة المرور' : 'إنشاء حساب للفريق'}</h1>
        <p className="muted">{mode === 'in' ? 'سجّل الدخول لمتابعة أطفالك.' : 'للأولياء والمعالجين. بعد التسجيل، يفعّل الفريق حسابك ويربطه بملف طفلك.'}</p>
        <div className="seg" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'in'} onClick={() => setMode('in')}>دخول</button>
          <button type="button" role="tab" aria-selected={mode === 'up'} onClick={() => setMode('up')}>حساب جديد</button>
        </div>
        {mode === 'in' && accounts.length > 0 && (
          <div className="known" aria-label="حسابات سابقة على هذا الجهاز">
            {accounts.map(a => (
              <div key={a.email} className={'known-acc' + (f.email === a.email ? ' on' : '')}>
                <button type="button" onClick={() => pick(a)}><span className="known-av">{a.name.trim()[0]}</span><span><b>{a.name}</b><small dir="ltr">{a.email}</small></span></button>
                <button type="button" className="known-x" onClick={() => forget(a)} aria-label={`إزالة ${a.name} من هذا الجهاز`}>×</button>
              </div>
            ))}
          </div>
        )}
        {mode === 'up' && <label className="fld"><span>الاسم الكامل</span><input name="name" value={f.name} onChange={set('name')} autoComplete="name" maxLength={120} /></label>}
        <label className="fld"><span>البريد الإلكتروني</span><input id="email" name="email" type="email" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} dir="ltr" value={f.email} onChange={set('email')} autoComplete="username" /></label>
        {mode !== 'reset' && <label className="fld"><span>كلمة المرور</span><input ref={pwRef} id="password" name="password" type="password" dir="ltr" value={f.password} onChange={set('password')} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} /></label>}
        {mode === 'in' && <button type="button" className="forgot" onClick={() => { setMode('reset'); setErr(''); setInfo('') }}>نسيت كلمة المرور؟</button>}
        {mode === 'reset' && <button type="button" className="forgot" onClick={() => { setMode('in'); setErr(''); setInfo('') }}>← العودة لتسجيل الدخول</button>}
        {err && <p className="form-err" role="alert">{err}</p>}
        {info && <p className="form-info" role="status">{info}</p>}
        <button type="submit" className="btn lg block" disabled={busy}>{busy ? <span className="spinner" /> : mode === 'in' ? 'دخول' : mode === 'reset' ? 'أرسل رابط إعادة التعيين' : 'إنشاء الحساب'}</button>
      </form>
    </div>
  )
}

/* Shown after the reset link from the e-mail: the user is signed in for this one purpose. */
export function NewPassword({ onDone }) {
  const [p1, setP1] = useState(''), [p2, setP2] = useState('')
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  async function save(e) {
    e.preventDefault(); setErr('')
    if (p1.length < 8) return setErr('كلمة المرور يجب أن تحتوي 8 أحرف على الأقل.')
    if (p1 !== p2) return setErr('كلمتا المرور غير متطابقتين.')
    setBusy(true)
    const { data, error } = await supabase.auth.updateUser({ password: p1 })
    setBusy(false)
    if (error) return setErr(error.message)
    if (data.user?.email) rememberAccount(data.user.email.toLowerCase(), data.user.user_metadata?.full_name)
    onDone()
  }
  return (
    <div className="wait"><form className="wait-card login-form" onSubmit={save} noValidate>
      <div className="wait-ic">🔑</div><h1>كلمة مرور جديدة</h1>
      <p className="muted">اختر كلمة مرور جديدة لحسابك (8 أحرف على الأقل). سيعرض عليك الهاتف حفظها.</p>
      <label className="fld"><span>كلمة المرور الجديدة</span><input type="password" dir="ltr" autoComplete="new-password" value={p1} onChange={e => setP1(e.target.value)} /></label>
      <label className="fld"><span>أعد كتابتها</span><input type="password" dir="ltr" autoComplete="new-password" value={p2} onChange={e => setP2(e.target.value)} /></label>
      {err && <p className="form-err" role="alert">{err}</p>}
      <button type="submit" className="btn lg block" disabled={busy}>{busy ? <span className="spinner" /> : 'حفظ والدخول'}</button>
    </form></div>
  )
}
