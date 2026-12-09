import { useState } from 'react'

// iPhone has no install prompt: show a 3-step "Add to Home Screen" guide in Safari only.
export default function IosInstall() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.Capacitor
  const standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches
  const [hidden, setHidden] = useState(() => localStorage.getItem('mirati-ios-hint') === '1')
  if (!ios || standalone || hidden) return null
  const close = () => { localStorage.setItem('mirati-ios-hint', '1'); setHidden(true) }
  return (
    <div className="ios-hint" role="dialog" aria-label="تثبيت التطبيق على الآيفون">
      <button className="ios-x" onClick={close} aria-label="إغلاق">×</button>
      <b>📲 ثبّت «مرآتي» على هاتفك</b>
      <ol>
        <li>اضغط زر المشاركة <span aria-hidden="true">⬆️</span> أسفل Safari</li>
        <li>اختر «إضافة إلى الشاشة الرئيسية»</li>
        <li>اضغط «إضافة» — وسيظهر التطبيق مع تطبيقاتك</li>
      </ol>
    </div>
  )
}
