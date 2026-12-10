// Hand-drawn SVG art: a friendly cartoon face for every child, and a little scene for every skill.
// Everything is deterministic (same child → same face), tiny, and needs no image files.

const hash = s => { let h = 2166136261; for (const c of String(s || '')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
const SKIN = ['#f7d7c4', '#efc3a4', '#e0a983', '#c98d66', '#a8714f', '#f3cdb0']
const HAIR = ['#2b1d16', '#4a2f22', '#6b4226', '#1f1a2e', '#8a5a2b', '#3a2a20']
const girlish = g => g === 'f'
// the same skin / hair / shirt as the child's face, so the cartoon hero looks like their avatar
export function kidLook(child) {
  const seed = hash(child?.id || child?.full_name)
  return { skin: SKIN[seed % SKIN.length], hair: HAIR[(seed >> 3) % HAIR.length], shirt: child?.color || '#7c6cf2', girl: girlish(child?.gender) }
}

/* ───────── child face ───────── */
export function KidFace({ child, size = 48, ring = true }) {
  const seed = hash(child?.id || child?.full_name)
  const skin = SKIN[seed % SKIN.length], hair = HAIR[(seed >> 3) % HAIR.length]
  const shirt = child?.color || '#7c6cf2'
  const girl = girlish(child?.gender)
  const style = (seed >> 6) % 3
  const uid = 'k' + seed.toString(36)
  return (
    <span className={'kidface' + (ring ? ' kf-ring' : '')} style={{ width: size, height: size, '--c': shirt }} aria-hidden="true">
      <svg viewBox="0 0 100 100" width={size} height={size}>
        <defs>
          <radialGradient id={uid} cx="50%" cy="35%" r="70%"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor={shirt} stopOpacity=".35" /></radialGradient>
          <clipPath id={uid + 'c'}><circle cx="50" cy="50" r="50" /></clipPath>
        </defs>
        <g clipPath={`url(#${uid}c)`}>
          <rect width="100" height="100" fill={`url(#${uid})`} />
          {/* long hair behind the head */}
          {girl && style !== 2 && <path d="M24 46c0-20 12-30 26-30s26 10 26 30v30H24z" fill={hair} />}
          {/* body */}
          <path d="M18 104c2-18 15-26 32-26s30 8 32 26z" fill={shirt} />
          <path d="M40 79c3 5 17 5 20 0" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="3" strokeLinecap="round" />
          <rect x="44" y="66" width="12" height="13" rx="5" fill={skin} />
          {/* ears + head */}
          <circle cx="27" cy="50" r="6" fill={skin} /><circle cx="73" cy="50" r="6" fill={skin} />
          <ellipse cx="50" cy="48" rx="23" ry="24" fill={skin} />
          {/* hair on top */}
          {girl ? (
            style === 0 ? <><path d="M26 46c0-16 10-25 24-25s24 9 24 25c-8-8-14-11-24-11S33 38 26 46z" fill={hair} /><circle cx="22" cy="40" r="7" fill={hair} /><circle cx="78" cy="40" r="7" fill={hair} /><circle cx="22" cy="40" r="2.5" fill={shirt} /><circle cx="78" cy="40" r="2.5" fill={shirt} /></>
            : style === 1 ? <path d="M26 48c0-17 10-27 24-27s24 10 24 27c-4-6-9-10-14-11-6 5-14 7-22 6-5 0-9 2-12 5z" fill={hair} />
            : <><circle cx="50" cy="20" r="9" fill={hair} /><path d="M27 46c0-15 10-24 23-24s23 9 23 24c-6-8-13-12-23-12s-17 4-23 12z" fill={hair} /><path d="M44 25h12" stroke={shirt} strokeWidth="4" strokeLinecap="round" /></>
          ) : (
            style === 0 ? <path d="M27 44c-1-15 9-23 23-23 15 0 25 9 23 23-5-5-9-6-13-6l2-5c-6 3-12 5-20 5-6 0-11 2-15 6z" fill={hair} />
            : style === 1 ? <g fill={hair}><circle cx="34" cy="32" r="8" /><circle cx="45" cy="26" r="8" /><circle cx="57" cy="26" r="8" /><circle cx="67" cy="32" r="8" /><circle cx="29" cy="41" r="6" /><circle cx="72" cy="41" r="6" /></g>
            : <path d="M27 45c0-16 10-24 23-24s23 8 23 24l-6-7-4 5-5-8-6 6-5-7-5 7-5-6-5 7z" fill={hair} />
          )}
          {/* face */}
          <g className="kf-eyes"><ellipse cx="41" cy="50" rx="3.2" ry="3.8" fill="#2a2238" /><ellipse cx="59" cy="50" rx="3.2" ry="3.8" fill="#2a2238" />
            <circle cx="42.2" cy="48.6" r="1.1" fill="#fff" /><circle cx="60.2" cy="48.6" r="1.1" fill="#fff" /></g>
          {girl && <><path d="M36 45l-2-2M38 44l-1-3" stroke="#2a2238" strokeWidth="1.2" strokeLinecap="round" /><path d="M64 45l2-2M62 44l1-3" stroke="#2a2238" strokeWidth="1.2" strokeLinecap="round" /></>}
          <circle cx="34" cy="58" r="4.5" fill="#ff8fa3" opacity=".45" /><circle cx="66" cy="58" r="4.5" fill="#ff8fa3" opacity=".45" />
          <path d="M43 59c4 5 10 5 14 0" fill="none" stroke="#7a3d3d" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      </svg>
    </span>
  )
}

/* ───────── skill scenes (64×64) ───────── */
const S = {
  water: <><path d="M20 22h24l-3 30a4 4 0 0 1-4 4H27a4 4 0 0 1-4-4z" fill="#fff" fillOpacity=".7" stroke="#5aa9e6" strokeWidth="2.5" /><path d="M23 34h18l-2 18a3 3 0 0 1-3 3H28a3 3 0 0 1-3-3z" fill="#5ec8f2" /><path d="M48 10c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z" fill="#3fa9f5" /><circle cx="30" cy="42" r="2" fill="#fff" fillOpacity=".8" /></>,
  food: <><ellipse cx="32" cy="38" rx="22" ry="16" fill="#fff" stroke="#e6e1f5" strokeWidth="2" /><ellipse cx="32" cy="37" rx="14" ry="9" fill="#ffe0b2" /><circle cx="27" cy="35" r="4" fill="#ff8a65" /><circle cx="36" cy="38" r="3.5" fill="#81c784" /><circle cx="33" cy="33" r="3" fill="#ffd54f" /><path d="M10 14v14m-3-14v8a3 3 0 0 0 6 0v-8" stroke="#9aa0ae" strokeWidth="2" strokeLinecap="round" fill="none" /><path d="M55 14c-3 0-4 5-4 10h4v14" stroke="#9aa0ae" strokeWidth="2.4" strokeLinecap="round" fill="none" /></>,
  ball: <><ellipse cx="32" cy="56" rx="16" ry="3" fill="#000" fillOpacity=".12" /><circle cx="32" cy="32" r="20" fill="#fff" stroke="#2a2238" strokeWidth="2" /><path d="M32 22l8 6-3 9h-10l-3-9z" fill="#2a2238" /><path d="M32 12v10M40 28l9-3M37 37l6 8M27 37l-6 8M24 28l-9-3" stroke="#2a2238" strokeWidth="2" /></>,
  wave: <><path d="M22 54c-6-8-8-16-4-26 1-3 5-3 6 0l3 8V14c0-3 5-3 5 0v18-22c0-3 5-3 5 0v22-18c0-3 5-3 5 0v20-12c0-3 5-3 5 0v18c0 10-4 18-12 18H30z" fill="#ffd2a8" stroke="#e0a983" strokeWidth="1.5" /><path d="M52 8c4 3 6 7 6 12M48 4c6 3 10 10 10 18" stroke="#8b7bff" strokeWidth="2.5" strokeLinecap="round" fill="none" /></>,
  hug: <><path d="M32 54S10 41 10 26a11 11 0 0 1 22-3 11 11 0 0 1 22 3c0 15-22 28-22 28z" fill="#ff7aa2" /><path d="M20 24a6 6 0 0 1 6-6" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".7" /><circle cx="50" cy="12" r="3" fill="#ffd54f" /><circle cx="12" cy="50" r="2" fill="#ffd54f" /></>,
  clap: <><path d="M18 48 10 30c-1-3 3-5 5-2l6 10-8-17c-1-3 3-5 5-2l9 16" fill="#ffd2a8" stroke="#e0a983" strokeWidth="1.5" strokeLinejoin="round" /><path d="M46 48l8-18c1-3-3-5-5-2l-6 10 8-17c1-3-3-5-5-2l-9 16" fill="#ffd2a8" stroke="#e0a983" strokeWidth="1.5" strokeLinejoin="round" /><path d="M32 8v8M22 12l3 6M42 12l-3 6" stroke="#ffb300" strokeWidth="2.5" strokeLinecap="round" /><path d="M20 52c4 4 20 4 24 0" stroke="#8b7bff" strokeWidth="3" strokeLinecap="round" fill="none" /></>,
  shirt: <><path d="M22 12h20l12 8-6 9-5-3v28H21V26l-5 3-6-9z" fill="#7c9cff" stroke="#5b7cfa" strokeWidth="2" strokeLinejoin="round" /><path d="M26 12c2 5 10 5 12 0" fill="#fff" fillOpacity=".7" /><path d="M24 36h16" stroke="#fff" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round" /><path d="M48 46l4 4 8-9" stroke="#34c38f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" /></>,
  draw: <><rect x="8" y="8" width="40" height="40" rx="6" fill="#fff" stroke="#e6e1f5" strokeWidth="2" /><circle cx="26" cy="28" r="11" fill="#ffd54f" fillOpacity=".6" stroke="#ff8a65" strokeWidth="3" /><path d="M40 56l14-26 5 3-14 26-6 2z" fill="#ff7043" /><path d="M54 30l5 3 2-4-5-3z" fill="#ffccbc" /></>,
  feel: <><circle cx="18" cy="24" r="11" fill="#ffd54f" /><circle cx="15" cy="22" r="1.5" fill="#2a2238" /><circle cx="21" cy="22" r="1.5" fill="#2a2238" /><path d="M13 27c3 3 7 3 10 0" stroke="#2a2238" strokeWidth="1.8" fill="none" strokeLinecap="round" /><circle cx="46" cy="22" r="11" fill="#81d4fa" /><circle cx="43" cy="20" r="1.5" fill="#2a2238" /><circle cx="49" cy="20" r="1.5" fill="#2a2238" /><ellipse cx="46" cy="27" rx="2.5" ry="3" fill="#2a2238" /><circle cx="32" cy="46" r="11" fill="#a5d6a7" /><circle cx="29" cy="44" r="1.5" fill="#2a2238" /><circle cx="35" cy="44" r="1.5" fill="#2a2238" /><path d="M28 50h8" stroke="#2a2238" strokeWidth="1.8" strokeLinecap="round" /></>,
  carrot: <><path d="M20 50 46 20c3-3 8 2 5 5L22 52c-2 2-4 0-2-2z" fill="#ff8a3d" /><path d="M30 38l4 3M36 31l4 3M26 44l3 2" stroke="#e65100" strokeWidth="1.6" strokeLinecap="round" /><path d="M48 18c0-6 4-10 8-10-1 5-3 8-6 10 5-2 9 0 10 4-4 1-8 0-12-2" fill="#66bb6a" /><circle cx="14" cy="16" r="3" fill="#ffd54f" /><path d="M10 26l3-2M18 8l-1 3" stroke="#ffb300" strokeWidth="2" strokeLinecap="round" /></>,
  spoon: <><rect x="34" y="20" width="20" height="30" rx="5" fill="#fff" stroke="#5aa9e6" strokeWidth="2.5" /><rect x="37" y="30" width="14" height="17" rx="3" fill="#ffcc80" /><ellipse cx="18" cy="18" rx="7" ry="9" fill="#cfd8dc" stroke="#90a4ae" strokeWidth="2" /><path d="M18 27v27" stroke="#90a4ae" strokeWidth="4" strokeLinecap="round" /><path d="M8 58h48" stroke="#e6e1f5" strokeWidth="3" strokeLinecap="round" /></>,
  calm: <><path d="M14 50c0-20 14-36 38-40-2 24-16 40-36 40z" fill="#81c784" /><path d="M16 48C26 38 34 28 46 16" stroke="#fff" strokeOpacity=".7" strokeWidth="2" fill="none" strokeLinecap="round" /><path d="M6 26c4-3 8-3 12 0s8 3 12 0" stroke="#4fc3f7" strokeWidth="2.5" fill="none" strokeLinecap="round" /><path d="M34 58c4-3 8-3 12 0s8 3 12 0" stroke="#4fc3f7" strokeWidth="2.5" fill="none" strokeLinecap="round" /></>,
  soap: <><rect x="14" y="30" width="36" height="22" rx="8" fill="#f8bbd0" /><rect x="18" y="33" width="20" height="5" rx="2.5" fill="#fff" fillOpacity=".6" /><circle cx="22" cy="20" r="7" fill="#e1f5fe" stroke="#81d4fa" strokeWidth="1.5" /><circle cx="38" cy="14" r="5" fill="#e1f5fe" stroke="#81d4fa" strokeWidth="1.5" /><circle cx="50" cy="24" r="4" fill="#e1f5fe" stroke="#81d4fa" strokeWidth="1.5" /><circle cx="20" cy="18" r="1.8" fill="#fff" /></>,
  toys: <><rect x="8" y="34" width="48" height="22" rx="4" fill="#ffb74d" /><path d="M8 40h48" stroke="#f57c00" strokeWidth="2" /><circle cx="26" cy="22" r="10" fill="#a1887f" /><circle cx="18" cy="14" r="4" fill="#a1887f" /><circle cx="34" cy="14" r="4" fill="#a1887f" /><circle cx="23" cy="21" r="1.5" fill="#2a2238" /><circle cx="29" cy="21" r="1.5" fill="#2a2238" /><ellipse cx="26" cy="25" rx="3" ry="2" fill="#d7ccc8" /><rect x="40" y="18" width="12" height="12" rx="2" fill="#4fc3f7" /><text x="46" y="27.5" textAnchor="middle" fontSize="9" fontWeight="800" fill="#fff">A</text></>,
  star: <><path d="M32 8l7 15 16 2-12 11 3 16-14-8-14 8 3-16L9 25l16-2z" fill="#ffd54f" stroke="#ffb300" strokeWidth="2" strokeLinejoin="round" /></>,
}
const BY_EMOJI = { '💧': 'water', '🍽️': 'food', '🍽': 'food', '⚽': 'ball', '👋': 'wave', '🤗': 'hug', '👏': 'clap', '👕': 'shirt', '🖍️': 'draw', '🖍': 'draw', '😊': 'feel', '🥕': 'carrot', '🥄': 'spoon', '🌿': 'calm', '🧼': 'soap', '🧸': 'toys' }
const BY_WORD = [[/ماء|اشرب|شرب/, 'water'], [/طعام|أكل|آكل/, 'food'], [/كرة|أمر/, 'ball'], [/ألوّح|وداع|تحية|مرحب/, 'wave'], [/أحيّي|حضن|عناق/, 'hug'], [/أقلّد|تصفيق/, 'clap'], [/ملابس|أرتدي|ألبس/, 'shirt'], [/قلم|أرسم|رسم|أكتب/, 'draw'], [/مشاعر|وجه/, 'feel'], [/جديد|جزر|خضار/, 'carrot'], [/ملعقة|آداب/, 'spoon'], [/أهدأ|هدوء|تنفس|روتين/, 'calm'], [/أغسل|صابون|يدي|أسنان|نظاف/, 'soap'], [/ألعاب|أرتّب|ترتيب/, 'toys']]
export function skillKey(skill) {
  if (!skill) return 'star'
  return BY_EMOJI[skill.emoji] || BY_WORD.find(([re]) => re.test(skill.title || ''))?.[1] || null
}
const AXIS_C = ['#7c6cf2', '#26c6da', '#f06292', '#ffb300']

export function SkillArt({ skill, size = 48 }) {
  const key = skillKey(skill)
  const c = AXIS_C[((skill?.axis || 1) - 1) % 4]
  return (
    <span className="skillart" style={{ width: size, height: size, '--c': c }} aria-hidden="true">
      {key ? <svg viewBox="0 0 64 64" width={size * .78} height={size * .78}>{S[key]}</svg> : <span style={{ fontSize: size * .5 }}>{skill?.emoji || '🎬'}</span>}
    </span>
  )
}

/* ───────── adult face (team, parents, leads) ─────────
   No gender is stored for adults, so the styles stay neutral: hair shape, glasses and colours vary by name. */
export function AdultFace({ name, color = '#8b7cff', size = 40, ring = false }) {
  const seed = hash(name)
  const skin = SKIN[(seed >> 2) % SKIN.length], hair = HAIR[(seed >> 5) % HAIR.length]
  const style = (seed >> 8) % 4, glasses = (seed >> 11) % 3 === 0
  const uid = 'a' + seed.toString(36) + size
  return (
    <span className={'kidface adultface' + (ring ? ' kf-ring' : '')} style={{ width: size, height: size, '--c': color }} aria-hidden="true">
      <svg viewBox="0 0 100 100" width={size} height={size}>
        <defs>
          <linearGradient id={uid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor={color} stopOpacity=".35" /></linearGradient>
          <clipPath id={uid + 'c'}><circle cx="50" cy="50" r="50" /></clipPath>
        </defs>
        <g clipPath={`url(#${uid}c)`}>
          <rect width="100" height="100" fill={`url(#${uid})`} />
          <path d="M12 106c2-20 18-30 38-30s36 10 38 30z" fill={color} />
          <path d="M38 77l12 10 12-10" fill="#fff" fillOpacity=".85" />
          <rect x="43" y="60" width="14" height="18" rx="6" fill={skin} />
          <circle cx="29" cy="45" r="5" fill={skin} /><circle cx="71" cy="45" r="5" fill={skin} />
          <ellipse cx="50" cy="42" rx="21" ry="24" fill={skin} />
          {style === 0 && <path d="M29 38c0-14 9-21 21-21s21 7 21 21c-4-5-10-8-16-8l1-4c-7 3-15 5-23 6z" fill={hair} />}
          {style === 1 && <path d="M28 42c-1-16 9-25 22-25s23 9 22 25c-3-9-12-13-22-13-6 0-12 2-16 6l-2 7z" fill={hair} />}
          {style === 2 && <g fill={hair}><circle cx="35" cy="27" r="7" /><circle cx="45" cy="22" r="7" /><circle cx="56" cy="22" r="7" /><circle cx="66" cy="27" r="7" /><circle cx="30" cy="35" r="5" /><circle cx="71" cy="35" r="5" /></g>}
          {style === 3 && <path d="M29 40c0-15 9-23 21-23s21 8 21 23v2c-5-6-12-9-21-9s-16 3-21 9z" fill={hair} />}
          <ellipse cx="42" cy="44" rx="2.6" ry="3" fill="#2a2238" /><ellipse cx="58" cy="44" rx="2.6" ry="3" fill="#2a2238" />
          <path d="M37 38h8M55 38h8" stroke={hair} strokeWidth="2" strokeLinecap="round" />
          {glasses && <g fill="none" stroke="#2a2238" strokeWidth="1.8"><circle cx="42" cy="44" r="6" /><circle cx="58" cy="44" r="6" /><path d="M48 44h4" /></g>}
          <path d="M44 54c3 3 9 3 12 0" fill="none" stroke="#7a3d3d" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      </svg>
    </span>
  )
}
