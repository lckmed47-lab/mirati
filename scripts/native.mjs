// Builds dist-native/ for Capacitor: the app page becomes the root index.html (no landing page inside the APK).
import { cpSync, rmSync, readFileSync, writeFileSync } from 'node:fs'
rmSync('dist-native', { recursive: true, force: true })
cpSync('dist/assets', 'dist-native/assets', { recursive: true })
cpSync('dist/icons', 'dist-native/icons', { recursive: true })
cpSync('dist/favicon.svg', 'dist-native/favicon.svg')
const html = readFileSync('dist/app/index.html', 'utf8')
  .replaceAll('"../', '"./')
  .replace(/<link rel="manifest"[^>]*>\s*/, '')
writeFileSync('dist-native/index.html', html)
console.log('dist-native ready')
