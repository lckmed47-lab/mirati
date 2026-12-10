import './landing.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { AXES } from '../lib/atec.js'
import { SUPABASE_URL, SUPABASE_KEY } from '../lib/config.js'

gsap.registerPlugin(ScrollTrigger)
document.documentElement.classList.add('js')
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches
const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
$('#year').textContent = new Date().getFullYear()

/* ───────── tiny REST client (no SDK needed on the landing) ───────── */
const H = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }
const rest = (path, opts = {}) => fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...opts, headers: { ...H, ...(opts.headers || {}) } })

/* ───────── aurora background ───────── */
;(() => {
  const c = $('#aurora'), ctx = c.getContext('2d')
  let w, h, dpr = Math.min(devicePixelRatio || 1, 2)
  const blobs = [
    { x: .2, y: .2, r: .45, c: [139, 124, 255], s: .00011 },
    { x: .8, y: .3, r: .4, c: [79, 209, 197], s: .00015 },
    { x: .6, y: .8, r: .5, c: [255, 143, 177], s: .00009 },
    { x: .3, y: .7, r: .35, c: [255, 179, 92], s: .00013 },
  ]
  const stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() }))
  const size = () => { w = c.width = innerWidth * dpr; h = c.height = innerHeight * dpr }
  size(); addEventListener('resize', size)
  let scrollY = 0; addEventListener('scroll', () => { scrollY = window.scrollY }, { passive: true })
  const draw = t => {
    ctx.clearRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'lighter'
    blobs.forEach((b, i) => {
      const x = (b.x + Math.sin(t * b.s + i) * .12) * w
      const y = (b.y + Math.cos(t * b.s * 1.3 + i) * .1) * h - (scrollY * .15 * dpr) % h * .3
      const r = b.r * Math.max(w, h)
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, `rgba(${b.c},.20)`); g.addColorStop(1, `rgba(${b.c},0)`)
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
    })
    ctx.globalCompositeOperation = 'source-over'
    stars.forEach(s => {
      const y = ((s.y * h - scrollY * s.z * .4 * dpr) % h + h) % h
      ctx.fillStyle = `rgba(255,255,255,${.15 + s.z * .5 * (0.6 + .4 * Math.sin(t * .002 + s.x * 40))})`
      ctx.beginPath(); ctx.arc(s.x * w, y, (s.z * 1.4 + .3) * dpr, 0, 7); ctx.fill()
    })
    if (!reduce) requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
})()

/* ───────── spotlight + nav ───────── */
if (fine) addEventListener('pointermove', e => {
  document.body.style.setProperty('--mx', e.clientX + 'px'); document.body.style.setProperty('--my', e.clientY + 'px')
}, { passive: true })
;(() => {
  const nav = $('#nav'), sticky = $('#stickyCta'); let last = 0
  addEventListener('scroll', () => {
    const y = scrollY
    nav.classList.toggle('scrolled', y > 30)
    nav.classList.toggle('hide', y > 500 && y > last)
    const joinTop = $('#join').getBoundingClientRect().top
    sticky.classList.toggle('show', y > innerHeight * .9 && joinTop > innerHeight)
    last = y
  }, { passive: true })
})()

/* ───────── word splitting (Arabic letters must stay joined → split by words only) ───────── */
function splitWords(el, cls = 'w') {
  const walk = node => {
    ;[...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment()
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return
          if (/^\s+$/.test(part)) return frag.append(part)
          const o = document.createElement('span'); o.className = cls
          if (cls === 'w') { const i = document.createElement('span'); i.textContent = part; o.append(i) } else o.textContent = part
          frag.append(o)
        })
        n.replaceWith(frag)
      } else if (n.nodeType === 1) {
        if (n.classList.contains('iri') || n.classList.contains('hl')) {
          const o = document.createElement('span'); o.className = cls
          n.replaceWith(o)
          if (cls === 'w') { const i = document.createElement('span'); i.append(n); o.append(i) } else o.append(n)
        } else walk(n)
      }
    })
  }
  walk(el)
}

/* ───────── hero intro ───────── */
const hero = $('.hero .display'); splitWords(hero)
if (!reduce) {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
  tl.from('.nav', { y: -40, opacity: 0, duration: 1 })
    .from('.hero .display .w > span', { yPercent: 110, rotate: 4, duration: 1.2, stagger: .07 }, .1)
    .to('.hero .reveal', { opacity: 1, y: 0, duration: 1, stagger: .1 }, .5)
    .from('.mirror', { y: 80, rotateY: -25, opacity: 0, duration: 1.6 }, .2)
    .from('.chip', { scale: .6, opacity: 0, duration: 1, stagger: .15, ease: 'back.out(1.8)' }, .9)
    .from('.halo', { scale: .3, opacity: 0, duration: 2 }, 0)
} else $$('.reveal').forEach(e => { e.style.opacity = 1; e.style.transform = 'none' })

/* ───────── generic reveals ───────── */
if (!reduce) {
  $$('section:not(.hero) .reveal').forEach(el => gsap.to(el, {
    opacity: 1, y: 0, duration: 1.1, ease: 'expo.out',
    scrollTrigger: { trigger: el, start: 'top 88%' },
  }))
  $$('.sec-head, .how-head').forEach(el => gsap.from(el.children, {
    y: 40, opacity: 0, duration: 1.1, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' },
  }))
  gsap.from('.axis-tab', { x: 40, opacity: 0, stagger: .08, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: '#atec', start: 'top 70%' } })
  gsap.from('.join-card', { y: 60, opacity: 0, scale: .96, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '#join', start: 'top 80%' } })
  // hero parallax out
  gsap.to('.hero-stage', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
  gsap.to('.hero-copy', { yPercent: 10, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
}

/* ───────── statement: words light up while scrolling ───────── */
;(() => {
  const el = $('.split-scroll'); splitWords(el, 'wd')
  const words = $$('.wd', el)
  if (reduce) return
  ScrollTrigger.create({
    trigger: el, start: 'top 80%', end: 'bottom 40%', scrub: true,
    onUpdate: s => words.forEach((w, i) => { w.style.opacity = i / words.length < s.progress * 1.1 ? 1 : .14 }),
  })
})()

/* ───────── counters ───────── */
function countTo(el, to) {
  const o = { v: 0 }
  if (reduce) { el.textContent = to; return }
  gsap.to(o, { v: to, duration: 2, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v) } })
}
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return
  const el = e.target; io.unobserve(el); el.dataset.done = 1; countTo(el, +el.dataset.count)
}), { threshold: .6 })
$$('[data-count]').forEach(el => io.observe(el))

/* ───────── how it works: step switching ───────── */
;(() => {
  const steps = $$('.step'), screens = $$('.screen')
  const set = i => {
    steps.forEach((s, j) => s.classList.toggle('active', i === j))
    screens.forEach((s, j) => s.classList.toggle('on', i === j))
  }
  steps.forEach((s, i) => s.addEventListener('click', () => set(i)))
  if (reduce) return
  const mm = gsap.matchMedia()
  mm.add('(min-width: 861px)', () => {
    ScrollTrigger.create({
      trigger: '.how-pin', start: 'center center', end: '+=1400', pin: true, scrub: true,
      onUpdate: s => set(Math.min(2, Math.floor(s.progress * 3))),
    })
  })
  mm.add('(max-width: 860px)', () => {
    steps.forEach((s, i) => ScrollTrigger.create({ trigger: s, start: 'top 60%', end: 'bottom 40%', onToggle: st => st.isActive && set(i) }))
  })
})()

/* ───────── 3D tilt + magnetic ───────── */
if (fine && !reduce) {
  $$('.tilt').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5
      el.style.transform = `perspective(900px) rotateY(${x * 14}deg) rotateX(${-y * 12}deg)`
      el.style.setProperty('--px', `${(x + .5) * 100}%`); el.style.setProperty('--py', `${(y + .5) * 100}%`)
    })
    el.addEventListener('pointerleave', () => { el.style.transform = '' })
  })
  $$('.magnetic').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect()
      gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * .25, y: (e.clientY - r.top - r.height / 2) * .35, duration: .4 })
    })
    el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: .7, ease: 'elastic.out(1,.4)' }))
  })
  // hero mirror follows the pointer
  const m = $('.mirror'), stage = $('.hero-stage')
  addEventListener('pointermove', e => {
    const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5
    m.style.transform = `rotateY(${x * 16}deg) rotateX(${-y * 10}deg)`
    $$('.chip', stage).forEach((c, i) => { c.style.translate = `${x * (20 + i * 14)}px ${y * (16 + i * 10)}px` })
  }, { passive: true })
}

/* ───────── ATEC tabs + radar ───────── */
;(() => {
  const tabs = $('#axisTabs'), panel = $('#axisPanel')
  AXES.forEach((a, i) => {
    const b = document.createElement('button')
    b.className = 'axis-tab'; b.role = 'tab'; b.id = `tab${a.n}`; b.style.setProperty('--c', a.color)
    b.setAttribute('aria-controls', 'axisPanel'); b.setAttribute('aria-selected', i === 0)
    b.innerHTML = `<span class="e">${a.emoji}</span><span>${a.title}<small>البنود ${a.from} – ${a.to}</small></span>`
    b.onclick = () => show(i); tabs.append(b)
  })
  tabs.addEventListener('keydown', e => {
    const all = $$('.axis-tab', tabs), i = all.indexOf(document.activeElement)
    if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); all[(i + 1) % 4].focus(); show((i + 1) % 4) }
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); all[(i + 3) % 4].focus(); show((i + 3) % 4) }
  })
  function show(i) {
    const a = AXES[i]
    $$('.axis-tab', tabs).forEach((t, j) => { t.setAttribute('aria-selected', i === j); t.tabIndex = i === j ? 0 : -1 })
    panel.setAttribute('aria-labelledby', `tab${a.n}`)
    panel.style.setProperty('--c', a.color)
    panel.innerHTML = `<span class="big">${a.emoji}</span><span class="range">المحور ${a.n} · البنود ${a.from}–${a.to} · الحد الأقصى ${a.max}</span>
      <h3>${a.title} <small class="muted" style="font-size:.5em">${a.sub}</small></h3>
      <div class="blk"><h4>الأعراض المستهدفة</h4><p>${a.targets}</p></div>
      <div class="blk"><h4>آلية التدخل بالنمذجة الذاتية</h4><p>${a.intervention}</p></div>
      <div class="scale">${a.scale.map(([l, v]) => `<span>${l} = <b>${v}</b></span>`).join('')}</div>`
    if (!reduce) gsap.from(panel.children, { y: 18, opacity: 0, stagger: .05, duration: .6, ease: 'expo.out' })
  }
  show(0)

  // radar: before vs after (illustrative)
  const svg = $('#radar'), R = 120, before = [.78, .7, .66, .55], after = [.48, .4, .42, .3]
  const pt = (i, v) => { const ang = -Math.PI / 2 + i * Math.PI / 2; return [Math.cos(ang) * R * v, Math.sin(ang) * R * v] }
  const poly = vals => vals.map((v, i) => pt(i, v).join(',')).join(' ')
  let html = ''
  ;[.25, .5, .75, 1].forEach(l => { html += `<polygon points="${poly([l, l, l, l])}" fill="none" stroke="rgba(255,255,255,.1)"/>` })
  AXES.forEach((a, i) => {
    const [x, y] = pt(i, 1), [lx, ly] = pt(i, 1.22)
    html += `<line x1="0" y1="0" x2="${x}" y2="${y}" stroke="rgba(255,255,255,.1)"/>
      <text x="${i === 1 ? x + 8 : i === 3 ? x - 8 : lx}" y="${ly}" text-anchor="${i === 1 ? 'start' : i === 3 ? 'end' : 'middle'}" dominant-baseline="middle">${a.emoji} ${a.title}</text>`
  })
  html += `<polygon class="pb" points="${poly([0, 0, 0, 0])}" fill="rgba(255,143,177,.22)" stroke="#ff8fb1" stroke-width="2"/>
    <polygon class="pa" points="${poly([0, 0, 0, 0])}" fill="rgba(79,209,197,.28)" stroke="#4fd1c5" stroke-width="2.5"/>`
  svg.innerHTML = html
  const anim = (sel, vals, delay) => {
    const o = { t: 0 }, el = $(sel, svg)
    gsap.to(o, { t: 1, duration: reduce ? 0 : 1.6, delay, ease: 'expo.out', onUpdate: () => el.setAttribute('points', poly(vals.map(v => v * o.t))) })
  }
  ScrollTrigger.create({ trigger: svg, start: 'top 80%', once: true, onEnter: () => { anim('.pb', before, 0); anim('.pa', after, .5) } })
})()

/* ───────── live data: stats + skills ───────── */
let SKILLS = []
;(async () => {
  try {
    const [st, sk] = await Promise.all([
      rest('rpc/public_stats', { method: 'POST', body: '{}' }).then(r => r.ok ? r.json() : null),
      rest('skills?select=id,axis,title,description,emoji,atec_items,duration_sec&order=id').then(r => r.ok ? r.json() : []),
    ])
    if (st) $$('[data-live]').forEach(el => { el.dataset.count = st[el.dataset.live]; if (el.dataset.done) countTo(el, st[el.dataset.live]) })
    if (sk?.length) {
      SKILLS = sk
      const track = $('#marquee')
      const items = sk.map(s => `<span>${h(s.emoji)} ${h(s.title)}</span>`).join('')
      track.innerHTML = items + items
      renderRecs()
    }
  } catch { /* offline: static fallback stays */ }
})()
if (!$('#marquee').dataset.dup) { const t = $('#marquee'); t.innerHTML += t.innerHTML; t.dataset.dup = 1 }

/* ───────── engine: sliders → recommended skills ───────── */
const FALLBACK = [
  { axis: 1, title: 'أطلب الماء بكلمة واضحة', emoji: '💧', description: 'ربط الفعل الحركي بالكلمة.' },
  { axis: 2, title: 'أبتسم وألوّح للوداع', emoji: '👋', description: 'الألفة البصرية تدفع للمحاكاة.' },
  { axis: 3, title: 'أرتدي ملابسي وحدي', emoji: '👕', description: 'تسلسل مصوّر خطوة بخطوة.' },
  { axis: 4, title: 'أجرّب طعاماً جديداً', emoji: '🥕', description: 'إطار مألوف يقلّل مقاومة التغيير.' },
]
const vals = { 1: 18, 2: 14, 3: 22, 4: 20 }
;(() => {
  const box = $('#sliders')
  AXES.forEach(a => {
    const d = document.createElement('div'); d.className = 'sl'; d.style.setProperty('--c', a.color)
    d.innerHTML = `<label for="sl${a.n}"><span>${a.emoji} ${a.title}</span><output id="o${a.n}"></output></label>
      <input type="range" id="sl${a.n}" min="0" max="${a.max}" value="${vals[a.n]}" aria-describedby="h${a.n}" />
      <small id="h${a.n}">أعلى = أعراض أشد في هذا المحور</small>`
    const inp = $('input', d), out = $('output', d)
    const upd = () => {
      vals[a.n] = +inp.value; out.textContent = `${inp.value} من ${a.max}`
      inp.style.setProperty('--p', `${(inp.value / a.max) * 100}%`)
    }
    upd(); let tm
    inp.addEventListener('input', () => { upd(); clearTimeout(tm); tm = setTimeout(renderRecs, 120) })
    box.append(d)
  })
  renderRecs()
})()

function renderRecs() {
  const pool = SKILLS.length ? SKILLS : FALLBACK
  const ratio = Object.fromEntries(AXES.map(a => [a.n, vals[a.n] / a.max]))
  const total = Object.values(vals).reduce((s, v) => s + v, 0)
  $('#engineTotal').textContent = `الدرجة الكلية ${total} من 179`
  const perAxis = {}
  const picks = pool
    .map((s, i) => ({ ...s, sc: ratio[s.axis] - i * .0001 }))
    .sort((a, b) => b.sc - a.sc)
    .filter(s => (perAxis[s.axis] = (perAxis[s.axis] || 0) + 1) <= 2)
    .slice(0, 4)
  $('#recs').innerHTML = picks.map(s => {
    const a = AXES[s.axis - 1]
    return `<li style="--c:${a.color}"><span class="em">${h(s.emoji)}</span><div><h4>${h(s.title)}</h4><p>${a.title} · ${h((s.description || '').slice(0, 70))}…</p></div><span class="match">${Math.round(ratio[s.axis] * 100)}%</span></li>`
  }).join('')
}

// escape text that comes from the database before putting it in innerHTML
function h(v) { return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]) }

/* ───────── join form → Supabase leads ───────── */
;(() => {
  const f = $('#joinForm'), err = $('#formError'), btn = $('#joinBtn')
  f.addEventListener('submit', async e => {
    e.preventDefault(); err.textContent = ''
    const d = Object.fromEntries(new FormData(f))
    const name = (d.full_name || '').trim(), email = (d.email || '').trim(), phone = (d.phone || '').trim()
    $$('input', f).forEach(i => i.removeAttribute('aria-invalid'))
    if (name.length < 2) { f.full_name.setAttribute('aria-invalid', 'true'); f.full_name.focus(); err.textContent = 'اكتب اسمك الكامل من فضلك.'; return }
    if (!email && !phone) { f.email.setAttribute('aria-invalid', 'true'); f.email.focus(); err.textContent = 'نحتاج البريد الإلكتروني أو رقم الهاتف للتواصل معك.'; return }
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { f.email.setAttribute('aria-invalid', 'true'); f.email.focus(); err.textContent = 'صيغة البريد الإلكتروني غير صحيحة.'; return }
    btn.classList.add('loading'); btn.disabled = true
    try {
      const r = await rest('leads', {
        method: 'POST', headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ full_name: name, email: email || null, phone: phone || null, kind: d.kind, wilaya: (d.wilaya || '').trim() || null, message: (d.message || '').trim() || null }),
      })
      if (!r.ok) throw new Error(await r.text())
      $('#success').hidden = false
      if (!reduce) confetti()
    } catch {
      err.textContent = 'تعذّر الإرسال الآن. تحقّق من الاتصال وحاول مجدداً.'
    } finally { btn.classList.remove('loading'); btn.disabled = false }
  })
})()

function confetti() {
  const colors = ['#8b7cff', '#4fd1c5', '#ffb35c', '#ff8fb1', '#fff']
  const host = $('.join-card')
  for (let i = 0; i < 60; i++) {
    const p = document.createElement('i')
    Object.assign(p.style, { position: 'absolute', left: '50%', top: '45%', width: '8px', height: '14px', borderRadius: '3px', background: colors[i % 5], zIndex: 5, pointerEvents: 'none' })
    host.append(p)
    gsap.to(p, { x: (Math.random() - .5) * 700, y: (Math.random() - .8) * 500, rotate: Math.random() * 720, opacity: 0, duration: 1.6 + Math.random(), ease: 'expo.out', onComplete: () => p.remove() })
  }
}
