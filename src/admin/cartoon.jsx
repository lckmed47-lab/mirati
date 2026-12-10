import { useEffect, useRef } from 'react'
import { kidLook, skillKey } from './art.jsx'
import './cartoon.css'

/* ══════════════════════════════════════════════════════════════
   Cartoon self-modeling videos, generated live in SVG:
   the hero has the child's own name, colours and gender; Arabic narration (the phone's voice),
   captions, and a celebration at the end (party popper, confetti, applause).
   ══════════════════════════════════════════════════════════════ */

/* ───── drawing ───── */
function kid(c) {
  const girl = c.girl
  return `
  <g class="legs">
    <g class="legL"><rect x="-24" y="-82" width="18" height="76" rx="8" fill="${c.pants}"/><ellipse cx="-15" cy="-4" rx="15" ry="8" fill="${c.shoe}"/></g>
    <g class="legR"><rect x="6" y="-82" width="18" height="76" rx="8" fill="${c.pants}"/><ellipse cx="15" cy="-4" rx="15" ry="8" fill="${c.shoe}"/></g>
  </g>
  <g class="body-bob">
    ${girl ? `<path d="M-42 -80 L-34 -168 Q0 -180 34 -168 L42 -80 Z" fill="${c.shirt}"/>` : `<rect x="-38" y="-170" width="76" height="96" rx="22" fill="${c.shirt}"/>`}
    <path d="M-14 -168 q14 12 28 0" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="4" stroke-linecap="round"/>
    <rect x="-10" y="-186" width="20" height="22" rx="8" fill="${c.skin}"/>
    ${girl ? `<path d="M-50 -226 c0 -44 22 -62 50 -62 s50 18 50 62 v46 h-100z" fill="${c.hair}"/>` : ''}
    <circle cx="-48" cy="-226" r="10" fill="${c.skin}"/><circle cx="48" cy="-226" r="10" fill="${c.skin}"/>
    <ellipse cx="0" cy="-228" rx="46" ry="48" fill="${c.skin}"/>
    ${girl
      ? `<path d="M-48 -236 c0 -32 20 -50 48 -50 s48 18 48 50 c-14 -18 -30 -24 -48 -24 s-34 6 -48 24z" fill="${c.hair}"/><circle cx="-50" cy="-250" r="14" fill="${c.hair}"/><circle cx="50" cy="-250" r="14" fill="${c.hair}"/><circle cx="-50" cy="-250" r="5" fill="${c.shirt}"/><circle cx="50" cy="-250" r="5" fill="${c.shirt}"/>`
      : `<path d="M-46 -236 c-2 -32 18 -48 46 -48 s48 18 46 48 c-10 -10 -18 -12 -26 -12 l4 -10 c-12 6 -24 10 -40 10 c-12 0 -22 4 -30 12z" fill="${c.hair}"/>`}
    <g class="blink"><ellipse cx="-17" cy="-226" rx="6.5" ry="8" fill="#2a2238"/><ellipse cx="17" cy="-226" rx="6.5" ry="8" fill="#2a2238"/><circle cx="-15" cy="-229" r="2.4" fill="#fff"/><circle cx="19" cy="-229" r="2.4" fill="#fff"/></g>
    <circle cx="-30" cy="-208" r="8" fill="#ff8fa3" opacity=".45"/><circle cx="30" cy="-208" r="8" fill="#ff8fa3" opacity=".45"/>
    <path class="mouth-s" d="M-13 -206 q13 12 26 0" fill="none" stroke="#7a3d3d" stroke-width="5" stroke-linecap="round"/>
    <ellipse class="mouth-o" cx="0" cy="-203" rx="9" ry="10" fill="#7a3d3d"/>
    <g class="arm armL"><rect x="-54" y="-166" width="17" height="70" rx="8.5" fill="${c.shirt}"/><circle cx="-45.5" cy="-92" r="11" fill="${c.skin}"/></g>
    <g class="arm armR"><rect x="37" y="-166" width="17" height="70" rx="8.5" fill="${c.shirt}"/><circle cx="45.5" cy="-92" r="11" fill="${c.skin}"/></g>
  </g>`
}
function mom() {
  const skin = '#e0a983'
  return `
  <rect x="-26" y="-110" width="20" height="104" rx="9" fill="#3b4a7a"/><rect x="6" y="-110" width="20" height="104" rx="9" fill="#3b4a7a"/>
  <path d="M-52 -100 L-40 -238 Q0 -252 40 -238 L52 -100 Z" fill="#26a69a"/>
  <rect x="-60" y="-232" width="20" height="96" rx="10" fill="#26a69a"/><circle cx="-50" cy="-138" r="12" fill="${skin}"/>
  <g class="arm momArm"><rect x="40" y="-232" width="20" height="96" rx="10" fill="#26a69a"/><circle cx="50" cy="-138" r="12" fill="${skin}"/></g>
  <path d="M-52 -290 c0 -40 22 -60 52 -60 s52 20 52 60 v42 c-10 10 -30 16 -52 16 s-42 -6 -52 -16z" fill="#7e57c2"/>
  <ellipse cx="0" cy="-292" rx="38" ry="42" fill="${skin}"/>
  <g class="blink"><ellipse cx="-14" cy="-294" rx="5" ry="6.5" fill="#2a2238"/><ellipse cx="14" cy="-294" rx="5" ry="6.5" fill="#2a2238"/></g>
  <circle cx="-25" cy="-278" r="6" fill="#ff8fa3" opacity=".4"/><circle cx="25" cy="-278" r="6" fill="#ff8fa3" opacity=".4"/>
  <path d="M-11 -276 q11 10 22 0" fill="none" stroke="#7a3d3d" stroke-width="4.5" stroke-linecap="round"/>`
}
const glass = (lvl = 1) => `<path d="M-20 -48 h40 l-5 48 a6 6 0 0 1 -6 5 h-18 a6 6 0 0 1 -6 -5z" fill="rgba(255,255,255,.75)" stroke="#5aa9e6" stroke-width="3"/>
  <path d="M${-17 + 2 * (1 - lvl)} ${-44 + 40 * (1 - lvl)} h${34 - 4 * (1 - lvl)} l-4 ${40 * lvl} a4 4 0 0 1 -4 3 h-14 a4 4 0 0 1 -4 -3z" fill="#5ec8f2"/>`
const star = (x, y, s = 1, c = '#ffd54f') => `<path class="sparkle" transform="translate(${x} ${y}) scale(${s})" d="M0 -14 l4 9 10 1 -8 7 3 10 -9 -5 -9 5 3 -10 -8 -7 10 -1z" fill="${c}"/>`
const hero = (x, y) => `<g id="hero" class="mover" style="transform: translate(${x}px, ${y}px)"><g transform="scale(.8)"><g class="kid-in"></g></g></g>`

/* ───── the films ─────  say: [boy, girl] — {n} is the child's name */
const FILMS = {
  water: {
    stage: () => `
      <defs><linearGradient id="wsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4e0"/><stop offset="1" stop-color="#ffe0c2"/></linearGradient></defs>
      <rect width="360" height="560" fill="url(#wsky)"/>
      <rect x="200" y="70" width="120" height="96" rx="10" fill="#bfe8ff" stroke="#fff" stroke-width="8"/><path d="M260 70 v96 M200 118 h120" stroke="#fff" stroke-width="6"/>
      <circle cx="235" cy="96" r="14" fill="#ffe082"/>
      <rect y="470" width="360" height="90" fill="#e8c9a6"/><rect y="466" width="360" height="8" fill="#d6b08a"/>
      <rect x="22" y="360" width="120" height="14" rx="5" fill="#a1887f"/><rect x="30" y="374" width="12" height="96" fill="#8d6e63"/><rect x="122" y="374" width="12" height="96" fill="#8d6e63"/>
      <g id="tglass" class="pop" transform="translate(80 360)">${glass(1)}</g>
      <g id="mom" class="mover" style="transform: translate(282px, 476px)"><g transform="scale(.82)">${mom()}</g></g>
      ${hero(80, 486)}
      <g id="think" class="pop" style="opacity:0"><circle cx="128" cy="210" r="7" fill="#fff"/><circle cx="146" cy="186" r="11" fill="#fff"/>
        <ellipse cx="190" cy="140" rx="54" ry="44" fill="#fff"/><g transform="translate(190 168) scale(1.1)">${glass(1)}</g></g>
      <g id="say" class="pop" style="opacity:0"><path d="M150 210 l-18 30 34 -16z" fill="#fff"/><rect x="118" y="120" width="130" height="92" rx="30" fill="#fff"/>
        <text x="183" y="182" text-anchor="middle" font-family="Alexandria" font-weight="900" font-size="40" fill="#5b7cfa">ماء!</text></g>
      <g id="hold" class="pop" style="opacity:0"></g>
      <g id="stars" class="pop" style="opacity:0">${star(60, 90, 1.4)}${star(300, 220, 1.1, '#ff8fa3')}${star(170, 60, 1.2, '#7c6cf2')}${star(40, 300, 1, '#26c6da')}</g>`,
    scenes: [
      { say: ['هذا {n}. {n} عطشان، ويريد أن يشرب الماء.', 'هذه {n}. {n} عطشى، وتريد أن تشرب الماء.'], min: 4200, run: s => { s.q('#think').style.opacity = 1 } },
      { say: ['يذهب {n} إلى ماما.', 'تذهب {n} إلى ماما.'], min: 3200, run: s => { s.q('#think').style.opacity = 0; s.hero.style.transform = 'translate(185px, 486px)'; s.walk(1800) } },
      { say: ['ينظر {n} إلى ماما، ويقول بصوت واضح: ماء!', 'تنظر {n} إلى ماما، وتقول بصوت واضح: ماء!'], min: 4200, run: s => { s.q('#say').style.opacity = 1; s.talk(2200) } },
      { say: ['ماما تبتسم، وتعطي {n} كأس الماء.', 'ماما تبتسم، وتعطي {n} كأس الماء.'], min: 3800, run: s => {
          s.q('#say').style.opacity = 0; s.q('#tglass').style.opacity = 0
          const h = s.q('#hold'); h.innerHTML = `<g transform="translate(232 352)">${glass(1)}</g>`; h.style.opacity = 1
          s.q('.momArm').style.transform = 'rotate(-55deg)'; s.q('.armR').style.transform = 'rotate(-70deg)' } },
      { say: ['يشرب {n} الماء… مممم، لذيذ!', 'تشرب {n} الماء… مممم، لذيذ!'], min: 3800, run: s => {
          s.q('.momArm').style.transform = ''
          s.q('#hold').innerHTML = `<g transform="translate(182 330) rotate(-28) scale(.85)">${glass(.35)}</g>`; s.q('.armR').style.transform = 'rotate(128deg)' } },
      { say: ['أحسنت يا {n}! طلبت الماء بكلمة.', 'أحسنتِ يا {n}! طلبتِ الماء بكلمة.'], min: 4500, party: true, run: s => {
          s.q('#hold').style.opacity = 0; s.q('.armR').style.transform = 'rotate(-135deg)'; s.q('.armL').style.transform = 'rotate(135deg)'
          s.q('#stars').style.opacity = 1; s.q('.kid-in').classList.add('jump') } },
    ],
  },
  soap: {
    stage: () => `
      <defs><pattern id="tiles" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#e9f8ff"/><path d="M40 0H0V40" fill="none" stroke="#c8e9f7" stroke-width="2"/></pattern></defs>
      <rect width="360" height="560" fill="url(#tiles)"/>
      <rect x="196" y="60" width="128" height="150" rx="16" fill="#fff" stroke="#b3dff2" stroke-width="6"/><path d="M220 90 l30 -12 M220 112 l52 -22" stroke="#e1f5fe" stroke-width="6" stroke-linecap="round"/>
      <rect y="486" width="360" height="74" fill="#b3e5fc"/>
      <g transform="translate(0 64)">
        <path d="M200 300 h140 v26 q-70 34 -140 0z" fill="#fff" stroke="#90caf9" stroke-width="4"/><rect x="250" y="324" width="40" height="164" fill="#e3f2fd" stroke="#90caf9" stroke-width="4"/>
        <path d="M262 300 v-34 h26 a8 8 0 0 1 8 8 v8" fill="none" stroke="#90a4ae" stroke-width="9" stroke-linecap="round"/>
        <g id="tap" class="pop" transform="translate(262 262)"><rect x="-8" y="-10" width="16" height="10" rx="3" fill="#ff8a65"/></g>
        <path id="stream" class="fade stream" d="M296 290 v28" stroke="#4fc3f7" stroke-width="8" stroke-linecap="round" stroke-dasharray="8 4" style="opacity:0"/>
        <g id="soap" class="pop" transform="translate(216 288)"><rect x="-16" y="-12" width="32" height="18" rx="7" fill="#f8bbd0"/></g>
      </g>
      <g id="towel" class="pop" style="opacity:0"><rect x="40" y="200" width="54" height="80" rx="8" fill="#ffcc80"/><path d="M40 222 h54 M40 258 h54" stroke="#ffb74d" stroke-width="5"/></g>
      ${hero(100, 500)}
      <g id="bubbles" class="fade" style="opacity:0"></g>
      <g id="stars" class="pop" style="opacity:0">${star(60, 120, 1.4)}${star(300, 380, 1.1, '#ff8fa3')}${star(170, 70, 1.2, '#7c6cf2')}${star(36, 330, 1, '#26c6da')}</g>`,
    scenes: [
      { say: ['هذا {n}. لعب {n} في الحديقة، ويداه متّسختان.', 'هذه {n}. لعبت {n} في الحديقة، ويداها متّسختان.'], min: 4500, run: s => { s.dirt(true); s.q('.armR').style.transform = 'rotate(40deg)'; s.q('.armL').style.transform = 'rotate(-40deg)' } },
      { say: ['يذهب {n} إلى المغسلة، ويفتح الصنبور.', 'تذهب {n} إلى المغسلة، وتفتح الصنبور.'], min: 3800, run: s => {
          s.q('.armR').style.transform = ''; s.q('.armL').style.transform = ''; s.hero.style.transform = 'translate(205px, 500px)'; s.walk(1800)
          s.later(1900, () => { s.q('#stream').style.opacity = 1; s.q('#tap').setAttribute('transform', 'translate(262 262) rotate(70)') }) } },
      { say: ['يضع {n} الصابون، ويفرك يديه جيّداً.', 'تضع {n} الصابون، وتفرك يديها جيّداً.'], min: 4600, run: s => {
          s.q('#soap').style.opacity = 0; s.q('.armR').style.transform = 'rotate(55deg)'; s.q('.armL').style.transform = 'rotate(-55deg)'
          s.q('.armR').classList.add('rub'); s.q('.armL').classList.add('rub'); s.bubbles(true) } },
      { say: ['يشطف يديه بالماء… الأوساخ تختفي!', 'تشطف يديها بالماء… الأوساخ تختفي!'], min: 4000, run: s => { s.dirt(false) } },
      { say: ['يغلق الصنبور، ويجفّف يديه بالمنشفة.', 'تغلق الصنبور، وتجفّف يديها بالمنشفة.'], min: 4000, run: s => {
          s.q('#stream').style.opacity = 0; s.bubbles(false); s.q('#tap').setAttribute('transform', 'translate(262 262)')
          s.q('.armR').classList.remove('rub'); s.q('.armL').classList.remove('rub'); s.q('#towel').style.opacity = 1
          s.hero.style.transform = 'translate(140px, 500px)'; s.walk(1800) } },
      { say: ['برافو يا {n}! يداك نظيفتان ولامعتان.', 'برافو يا {n}! يداكِ نظيفتان ولامعتان.'], min: 4600, party: true, run: s => {
          s.q('#towel').style.opacity = 0; s.q('.armR').style.transform = 'rotate(-135deg)'; s.q('.armL').style.transform = 'rotate(135deg)'
          s.q('#stars').style.opacity = 1; s.q('.kid-in').classList.add('jump'); s.shine() } },
    ],
  },
}
/** Is there a cartoon film for this skill? */
export const hasCartoon = skill => !!FILMS[skillKey(skill)]
export const CARTOON_SECONDS = { water: 24, soap: 26 }

/* ───── sound ───── */
let AC
const ac = () => (AC ||= new (window.AudioContext || window.webkitAudioContext)())
function noise(sec) { const a = ac(), b = a.createBuffer(1, a.sampleRate * sec, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b }
function chime() {
  const a = ac(), t = a.currentTime
  ;[659, 988].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f
    g.gain.setValueAtTime(0, t + i * .09); g.gain.linearRampToValueAtTime(.08, t + i * .09 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + i * .09 + .7)
    o.connect(g).connect(a.destination); o.start(t + i * .09); o.stop(t + i * .09 + .8) })
}
function applause(sec = 3.4) {
  const a = ac(), t0 = a.currentTime, buf = noise(.05)
  for (let i = 0; i < sec * 55; i++) {
    const t = t0 + Math.random() * sec, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain()
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 1800; f.Q.value = 1.2
    const env = Math.min(1, (t - t0) / .4) * Math.min(1, (t0 + sec - t) / 1.2)
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime((.18 + Math.random() * .22) * env, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + .045)
    s.connect(f).connect(g).connect(a.destination); s.start(t)
  }
}
function popper() {
  const a = ac(), t = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain()
  s.buffer = noise(.25); f.type = 'lowpass'; f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(300, t + .2)
  g.gain.setValueAtTime(.6, t); g.gain.exponentialRampToValueAtTime(.0001, t + .22); s.connect(f).connect(g).connect(a.destination); s.start(t)
  ;[523, 659, 784, 1047].forEach((fr, i) => { const o = a.createOscillator(), og = a.createGain(), tt = t + .15 + i * .11; o.type = 'triangle'; o.frequency.value = fr
    og.gain.setValueAtTime(.0001, tt); og.gain.linearRampToValueAtTime(.12, tt + .02); og.gain.exponentialRampToValueAtTime(.0001, tt + .5); o.connect(og).connect(a.destination); o.start(tt); o.stop(tt + .55) })
}
let VOICE = null
const hasTTS = typeof window !== 'undefined' && 'speechSynthesis' in window
function pickVoice() { const vs = speechSynthesis.getVoices(); VOICE = vs.find(v => /^ar/i.test(v.lang) && /maged|majed|tarik|hamed|laila|zariyah/i.test(v.name)) || vs.find(v => /^ar/i.test(v.lang)) || null }
if (hasTTS) { pickVoice(); speechSynthesis.addEventListener?.('voiceschanged', pickVoice) }
function speak(text) {
  return new Promise(res => {
    if (!hasTTS) return setTimeout(res, 600 + text.length * 70)
    const u = new SpeechSynthesisUtterance(text); u.lang = VOICE?.lang || 'ar-SA'; if (VOICE) u.voice = VOICE; u.rate = .88; u.pitch = 1.15
    let done = false; const fin = () => { if (!done) { done = true; res() } }
    u.onend = fin; u.onerror = fin; setTimeout(fin, 1500 + text.length * 110)
    speechSynthesis.speak(u)
  })
}
function confetti(cv) {
  const ctx = cv.getContext('2d'), dpr = devicePixelRatio || 1
  cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr
  const W = cv.width, H = cv.height, cols = ['#ff8fa3', '#ffd54f', '#7c6cf2', '#26c6da', '#66bb6a', '#ff8a65'], P = []
  const burst = (x, dir) => { for (let i = 0; i < 90; i++) { const a = (-Math.PI / 2) + dir * (.25 + Math.random() * .6), v = (9 + Math.random() * 11) * dpr
    P.push({ x, y: H * .95, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: (3 + Math.random() * 5) * dpr, c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - .5) * .4, sh: i % 3 }) } }
  burst(W * .08, 1); burst(W * .92, -1)
  let t = 0
  ;(function frame() {
    ctx.clearRect(0, 0, W, H); t++
    for (const p of P) { p.vy += .32 * dpr; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.rot += p.vr
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c
      if (p.sh === 0) ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); else if (p.sh === 1) { ctx.beginPath(); ctx.arc(0, 0, p.r * .7, 0, 7); ctx.fill() } else { ctx.beginPath(); ctx.moveTo(0, -p.r); ctx.lineTo(p.r, p.r); ctx.lineTo(-p.r, p.r); ctx.fill() }
      ctx.restore() }
    if (t < 220 && cv.isConnected) requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H)
  })()
}

/* ───── player ───── */
const PLAY = '<svg width="34" height="34" viewBox="0 0 24 24" fill="#fff"><path d="M6 4l14 8-14 8z"/></svg>'
const AGAIN = '<svg width="34" height="34" viewBox="0 0 24 24" fill="#fff"><path d="M12 5V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z"/></svg>'

function mountCartoon(screen, { child, skill, onDone }) {
  const film = FILMS[skillKey(skill)]
  const look = kidLook(child)
  const c = { ...look, pants: look.girl ? '#5b4fc7' : '#2f3a63', shoe: look.girl ? '#ffd54f' : '#ff8a65' }
  const name = (child?.full_name || '').trim().split(/\s+/)[0] || (look.girl ? 'سلمى' : 'يوسف')
  let run = 0, timers = []
  const later = (ms, fn) => timers.push(setTimeout(fn, ms))
  function build(label) {
    timers.forEach(clearTimeout); timers = []
    screen.innerHTML = `<svg class="cartoon-scene" viewBox="0 0 360 560" preserveAspectRatio="xMidYMid slice">${film.stage()}</svg>
      <canvas class="cartoon-fx"></canvas><div class="cartoon-bar">${film.scenes.map(() => '<i><b></b></i>').join('')}</div><p class="cartoon-cap"></p>
      <button class="cartoon-start" type="button" aria-label="تشغيل الفيديو"><span>${label === 'again' ? AGAIN : PLAY}</span>${label === 'again' ? 'شاهد مرة أخرى<small>التكرار يرسّخ المهارة ✨</small>' : `شاهد ${name} ينجح<small>اضغط للتشغيل مع الصوت</small>`}</button>`
    screen.querySelector('.kid-in').innerHTML = kid(c)
    screen.querySelector('.cartoon-start').onclick = play
  }
  function stage() {
    const q = s => screen.querySelector(s), hero = q('#hero')
    return { q, hero, later,
      walk: ms => { hero.classList.add('walk'); later(ms, () => hero.classList.remove('walk')) },
      talk: ms => { hero.classList.add('talk'); later(ms, () => hero.classList.remove('talk')) },
      dirt: on => {
        if (on) [['.armL', -45.5], ['.armR', 45.5]].forEach(([a, x]) => q(a).insertAdjacentHTML('beforeend', `<g class="mud fade">${[[0, 0, 5], [-5, -6, 3.5], [5, 4, 3], [-3, 6, 3]].map(([dx, dy, r]) => `<circle cx="${x + dx}" cy="${-92 + dy}" r="${r}" fill="#6d4c41"/>`).join('')}</g>`))
        else screen.querySelectorAll('.mud').forEach(m => { m.style.opacity = 0 }) },
      bubbles: on => { const g = q('#bubbles'); g.innerHTML = Array.from({ length: 12 }, (_, i) => `<circle class="bubble" style="animation-delay:${i * .22}s" cx="${180 + (i % 6) * 14}" cy="${350 + (i % 3) * 8}" r="${5 + (i % 4) * 3}" fill="rgba(255,255,255,.8)" stroke="#81d4fa" stroke-width="1.5"/>`).join(''); g.style.opacity = on ? 1 : 0 },
      shine: () => { [['.armL', -45.5], ['.armR', 45.5]].forEach(([a, x]) => q(a).insertAdjacentHTML('beforeend', star(x, -92, .9, '#fff'))) },
    }
  }
  async function play() {
    const me = ++run; build()
    try { ac().resume() } catch { /* no audio */ }
    if (hasTTS) { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance('')) } // unlocks the voice on iPhone (inside the tap)
    screen.querySelector('.cartoon-start').classList.add('hide')
    const s = stage(), cap = screen.querySelector('.cartoon-cap'), bars = screen.querySelectorAll('.cartoon-bar b')
    for (let i = 0; i < film.scenes.length; i++) {
      if (me !== run) return
      const sc = film.scenes[i], text = sc.say[c.girl ? 1 : 0].replaceAll('{n}', name)
      try { chime() } catch { /* no audio */ }
      sc.run(s)
      cap.textContent = text; cap.classList.add('on')
      bars[i].style.transition = `width ${sc.min}ms linear`; requestAnimationFrame(() => { bars[i].style.width = '100%' })
      if (sc.party) { try { popper(); later(250, () => applause()) } catch { /* no audio */ } confetti(screen.querySelector('.cartoon-fx')) }
      await Promise.all([speak(text), new Promise(r => later(sc.min, r))])
      if (me !== run) return
      cap.classList.remove('on'); await new Promise(r => later(350, r))
    }
    if (me !== run) return
    onDone?.()
    const st = screen.querySelector('.cartoon-start')
    st.innerHTML = `<span>${AGAIN}</span>شاهد مرة أخرى<small>التكرار يرسّخ المهارة ✨</small>`
    st.onclick = play; st.classList.remove('hide')
  }
  build()
  return () => { run++; timers.forEach(clearTimeout); if (hasTTS) speechSynthesis.cancel(); screen.innerHTML = '' }
}

/** React wrapper: <CartoonPlayer child={…} skill={…} onDone={…} /> */
export function CartoonPlayer({ child, skill, onDone }) {
  const ref = useRef()
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => mountCartoon(ref.current, { child, skill, onDone: () => done.current?.() }), [child?.id, child?.full_name, child?.gender, child?.color, skill?.id, skill?.emoji]) // eslint-disable-line
  return <div className="player cartoon" ref={ref} />
}
