// Web vs Capacitor (Android APK) helpers.
export const isNative = !!window.Capacitor?.isNativePlatform?.()
export const SITE = isNative ? 'https://mirati.surge.sh/' : '../'

let started = false // register listeners once, even if React runs the effect twice
export function setupPlatform(navigate) {
  if (started) return
  started = true
  if (!isNative && import.meta.env.PROD && 'serviceWorker' in navigator) {
    const reg = () => navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(() => {})
    // React effects often run after 'load' has already fired
    if (document.readyState === 'complete') reg(); else addEventListener('load', reg)
  }
  if (isNative) {
    import('@capacitor/app').then(({ App }) => {
      App.addListener('backButton', () => {
        const h = location.hash.replace(/^#/, '') || '/'
        if (h === '/' || h === '') App.exitApp(); else navigate(-1)
      })
    }).catch(() => {})
  }
}
