import { useEffect, useState } from 'react'
import { AXES } from '../lib/atec.js'

const useGrow = (deps) => {
  const [t, setT] = useState(0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setT(1); return }
    let raf, start
    setT(0)
    const step = ts => { start ??= ts; const p = Math.min(1, (ts - start) / 900); setT(1 - Math.pow(1 - p, 4)); if (p < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, deps) // eslint-disable-line
  return t
}

/* Radar of the four ATEC axes as % of each axis max. series: [{ label, color, scores }] */
export function Radar({ series, size = 280 }) {
  const t = useGrow([JSON.stringify(series)])
  const R = size / 2 - 44
  const pt = (i, v) => { const a = -Math.PI / 2 + i * Math.PI / 2; return [Math.cos(a) * R * v, Math.sin(a) * R * v] }
  const poly = vals => vals.map((v, i) => pt(i, v * t).join(',')).join(' ')
  return (
    <svg viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} className="radar" role="img" aria-label="مخطط المحاور الأربعة">
      {[.25, .5, .75, 1].map(l => <polygon key={l} points={[0, 1, 2, 3].map(i => pt(i, l).join(',')).join(' ')} className="grid" />)}
      {AXES.map((a, i) => {
        const [x, y] = pt(i, 1), [lx, ly] = pt(i, 1.2)
        return <g key={a.n}><line x1="0" y1="0" x2={x} y2={y} className="grid" />
          <text x={i === 1 ? x + 6 : i === 3 ? x - 6 : lx} y={ly} textAnchor={i === 1 ? 'start' : i === 3 ? 'end' : 'middle'} dominantBaseline="middle">{a.title}</text></g>
      })}
      {series.map(s => (
        <polygon key={s.label} points={poly(AXES.map(a => (s.scores?.[a.key] ?? 0) / a.max))}
          fill={s.color} fillOpacity=".2" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" />
      ))}
    </svg>
  )
}

/* Line chart of ATEC totals over time (lower is better) */
export function Trend({ points, height = 200, color = '#7c6cf2' }) {
  const t = useGrow([points.length])
  if (!points.length) return null
  const W = 600, H = height, pad = 30
  const max = Math.max(...points.map(p => p.v), 20) * 1.15
  const xs = i => points.length === 1 ? W / 2 : pad + (i * (W - pad * 2)) / (points.length - 1)
  const ys = v => H - pad - (v / max) * (H - pad * 2)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${xs(i)},${ys(p.v)}`).join(' ')
  const len = 2000
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="trend-chart" role="img" aria-label="تطور الدرجة الكلية">
      <defs><linearGradient id="tfill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".28" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      {[0, .25, .5, .75, 1].map(f => <line key={f} x1={pad} x2={W - pad} y1={pad + f * (H - pad * 2)} y2={pad + f * (H - pad * 2)} className="grid" />)}
      <path d={`${d} L${xs(points.length - 1)},${H - pad} L${xs(0)},${H - pad} Z`} fill="url(#tfill)" opacity={t} />
      <path d={d} fill="none" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - t)} />
      {points.map((p, i) => (
        <g key={i} opacity={t}>
          <circle cx={xs(i)} cy={ys(p.v)} r="6" fill="#fff" stroke={color} strokeWidth="3" />
          <text x={xs(i)} y={ys(p.v) - 14} textAnchor="middle" className="val">{p.v}</text>
          <text x={xs(i)} y={H - 8} textAnchor="middle" className="lbl">{p.label}</text>
        </g>
      ))}
    </svg>
  )
}

export function Donut({ parts, size = 170, label, sub }) {
  const t = useGrow([JSON.stringify(parts)])
  const total = parts.reduce((s, p) => s + p.v, 0) || 1
  const r = size / 2 - 14, C = 2 * Math.PI * r
  let acc = 0
  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="16" />
        {parts.map(p => {
          const frac = (p.v / total) * t, off = acc; acc += frac
          return <circle key={p.k} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.color} strokeWidth="16"
            strokeDasharray={`${Math.max(0, frac * C - 3)} ${C}`} strokeDashoffset={-off * C} transform={`rotate(-90 ${size / 2} ${size / 2})`} strokeLinecap="round" />
        })}
      </svg>
      <div className="donut-c"><b>{label}</b><small>{sub}</small></div>
    </div>
  )
}

export function AxisBars({ scores, compare }) {
  const t = useGrow([JSON.stringify(scores)])
  return (
    <div className="axis-bars">
      {AXES.map(a => {
        const v = scores?.[a.key] ?? 0, p = v / a.max, c = compare?.[a.key]
        const diff = c != null ? v - c : null
        return (
          <div key={a.n} className="ab" style={{ '--c': a.color }}>
            <div className="ab-top"><span>{a.emoji} {a.title}</span>
              <span><b>{v}</b><small> من {a.max}</small>{diff != null && diff !== 0 && <em dir="ltr" className={diff < 0 ? 'good' : 'bad'}>{diff > 0 ? '+' : ''}{diff}</em>}</span></div>
            <div className="ab-track"><i style={{ width: `${p * 100 * t}%` }} />{c != null && <s style={{ insetInlineStart: `${(c / a.max) * 100}%` }} title="التقييم السابق" />}</div>
          </div>
        )
      })}
    </div>
  )
}

export function Spark({ values, color = '#7c6cf2', w = 90, h = 30 }) {
  if (!values?.length) return null
  const max = Math.max(...values), min = Math.min(...values), rng = max - min || 1
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${values.length === 1 ? w / 2 : (i * w) / (values.length - 1)},${h - 3 - ((v - min) / rng) * (h - 6)}`).join(' ')
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="spark" aria-hidden="true"><path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
}
