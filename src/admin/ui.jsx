import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

/* ───────── icons (inline, 24px stroke) ───────── */
const P = {
  home: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  kids: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 10a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a5 5 0 0 0-4-4.9',
  film: 'M4 4h16v16H4zM8 4v16M16 4v16M4 8h4M4 12h4M4 16h4M16 8h4M16 12h4M16 16h4',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5',
  chat: 'M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z',
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13L22 12v7a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-7z',
  users: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM3 22a9 9 0 0 1 18 0',
  plus: 'M12 5v14M5 12h14',
  out: 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l-5-5 5-5M5 12h12',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  x: 'M18 6 6 18M6 6l12 12',
  check: 'M20 6 9 17l-5-5',
  chart: 'M3 3v18h18M7 15l4-4 3 3 5-6',
  upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  play: 'M6 4l14 8-14 8z',
  spark: 'M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4zM19 3v4M21 5h-4',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  back: 'M9 18l6-6-6-6',
  clip: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  ext: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3',
}
export function Icon({ name, size = 20, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round" className={'ic ' + className} aria-hidden="true">
      <path d={P[name]} />
    </svg>
  )
}

/* ───────── toasts ───────── */
const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }) {
  const [list, setList] = useState([])
  const push = useCallback((msg, type = 'ok') => {
    const id = Math.random()
    setList(l => [...l, { id, msg, type }])
    setTimeout(() => setList(l => l.filter(t => t.id !== id)), 3800)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {list.map(t => <div key={t.id} className={'toast ' + t.type}><Icon name={t.type === 'ok' ? 'check' : 'x'} size={18} />{t.msg}</div>)}
      </div>
    </ToastCtx.Provider>
  )
}

/* ───────── modal ───────── */
export function Modal({ title, onClose, children, wide, footer }) {
  const ref = useRef()
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const prev = document.activeElement
    ref.current?.querySelector('input,select,textarea,button')?.focus()
    const k = e => e.key === 'Escape' && closeRef.current()
    addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { removeEventListener('keydown', k); document.body.style.overflow = ''; prev?.focus?.() }
  }, [])
  return (
    <div className="modal-bg" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <header><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="إغلاق"><Icon name="x" /></button></header>
        <div className="modal-body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </div>
  )
}

export function Avatar({ name, color = '#8b7cff', size = 40 }) {
  const init = (name || '؟').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join(' ')
  return <span className="avatar" style={{ '--c': color, width: size, height: size, fontSize: size * .36 }}>{init}</span>
}

export function Badge({ color = '#8b93a7', children }) {
  return <span className="badge" style={{ '--c': color }}><i />{children}</span>
}

export const Skel = ({ h = 16, w = '100%', r = 8 }) => <span className="skel" style={{ height: h, width: w, borderRadius: r }} />

export function Empty({ icon = 'spark', title, text, action }) {
  return (
    <div className="empty">
      <div className="empty-ic"><Icon name={icon} size={28} /></div>
      <h3>{title}</h3>{text && <p>{text}</p>}{action}
    </div>
  )
}

export function Field({ label, children, hint, error }) {
  return (
    <label className="fld">
      <span>{label}</span>
      {children}
      {error ? <small className="err">{error}</small> : hint && <small>{hint}</small>}
    </label>
  )
}

export const fmtDate = d => d ? new Date(d).toLocaleDateString('ar-DZ-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'
export const ago = d => {
  const s = (Date.now() - new Date(d)) / 1000
  if (s < 3600) return `منذ ${Math.max(1, Math.round(s / 60))} د`
  if (s < 86400) return `منذ ${Math.round(s / 3600)} س`
  return `منذ ${Math.round(s / 86400)} يوم`
}
export const ageOf = b => {
  if (!b) return '—'
  const m = Math.floor((Date.now() - new Date(b)) / (30.44 * 86400e3))
  return m < 24 ? `${m} شهراً` : `${Math.floor(m / 12)} سنوات`
}
