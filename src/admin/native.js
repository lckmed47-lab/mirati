// Web vs Capacitor (Android APK) helpers.
export const isNative = !!window.Capacitor?.isNativePlatform?.()
export const SITE = isNative ? 'https://mirati.surge.sh/' : '../'

export function setupPlatform(navigate) {
  if (!isNative && import.meta.env.PROD && 'serviceWorker' in navigator) {
    addEventListener('load', () => navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(() => {}))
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
