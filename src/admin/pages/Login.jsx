import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { SITE, isNative } from '../native.js'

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
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault(); setErr(''); setInfo('')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) return setErr('صيغة البريد الإلكتروني غير صحيحة.')
    if (f.password.length < 8) return setErr('كلمة المرور يجب أن تحتوي 8 أحرف على الأقل.')
    if (mode === 'up' && f.name.trim().length < 2) return setErr('اكتب اسمك الكامل.')
    setBusy(true)
    try {
      if (mode === 'in') {
        const { error } = await supabase.auth.signInWithPassword({ email: f.email, password: f.password })
        if (error) throw error
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: f.email, password: f.password,
          options: { data: { full_name: f.name.trim() }, emailRedirectTo: isNative ? 'https://mirati.surge.sh/app/' : location.origin + location.pathname },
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
      <form className="login-form" onSubmit={submit} noValidate>
        <a href={SITE} className="back-link">← العودة للموقع</a>
        <h1>{mode === 'in' ? 'مرحباً بعودتك' : 'إنشاء حساب للفريق'}</h1>
        <p className="muted">{mode === 'in' ? 'سجّل الدخول لمتابعة أطفالك.' : 'للأولياء والمعالجين. بعد التسجيل، يفعّل الفريق حسابك ويربطه بملف طفلك.'}</p>
        <div className="seg" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'in'} onClick={() => setMode('in')}>دخول</button>
          <button type="button" role="tab" aria-selected={mode === 'up'} onClick={() => setMode('up')}>حساب جديد</button>
        </div>
        {mode === 'up' && <label className="fld"><span>الاسم الكامل</span><input value={f.name} onChange={set('name')} autoComplete="name" maxLength={120} /></label>}
        <label className="fld"><span>البريد الإلكتروني</span><input type="email" dir="ltr" value={f.email} onChange={set('email')} autoComplete="email" /></label>
        <label className="fld"><span>كلمة المرور</span><input type="password" dir="ltr" value={f.password} onChange={set('password')} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} /></label>
        {err && <p className="form-err" role="alert">{err}</p>}
        {info && <p className="form-info" role="status">{info}</p>}
        <button className="btn lg block" disabled={busy}>{busy ? <span className="spinner" /> : mode === 'in' ? 'دخول' : 'إنشاء الحساب'}</button>
      </form>
    </div>
  )
}
