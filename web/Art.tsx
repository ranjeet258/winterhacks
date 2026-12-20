import { useId } from 'react'
export function Garment({ name }: { name: string }) {
  const id = 'cloth' + useId().replace(/[^a-z0-9]/gi, '')
  const colors: Record<string, string[]> = {
    Jacket: ['#d7e4ee', '#426687', '#1a344f'],
    Sweater: ['#fae7c8', '#eba442', '#a35519'],
    Blanket: ['#d5e9e3', '#549b93', '#19554e'],
    'Winter cap': ['#f6dbd6', '#dc785e', '#922e29'],
    Scarf: ['#eadcf0', '#b38fc8', '#60336e'],
  }
  const [bg, c, d] = colors[name] || colors.Jacket
  return (
    <svg className="cloth" aria-hidden="true" viewBox="0 0 90 90" style={{ background: bg }}>
      <defs>
        <linearGradient id={id} x1="0" x2=".86" y1="0" y2="1">
          <stop stopColor={c} />
          <stop offset="1" stopColor={d} />
        </linearGradient>
      </defs>
      <ellipse cx="45" cy="77" rx="26" ry="3" opacity=".09" />
      <g stroke={d} strokeWidth="1" strokeLinejoin="round" fill={'url(#' + id + ')'}>
        {name === 'Jacket' ? (
          <>
            <path d="M33 21Q29 6 45 8Q61 6 57 21L49 31H40Z" />
            <path fill={d} d="M35 19Q43 10 55 19L45 29Z" />
            <path d="M33 21L22 24Q19 27 18 35L13 65L23 68L28 44L27 74H63L62 44L67 68L77 65L72 35Q71 27 68 24L57 21L45 27Z" />
            <path d="M28 31L27 71M62 31L63 71M13 63L24 66M66 66L77 63M28 70H62M29 20L45 26L61 20L58 27L45 32L32 27Z" />
            {[32, 41, 50, 59].map((y) => (
              <path
                key={y}
                d={
                  'M28 ' +
                  y +
                  ' q8 2 16 1 M46 ' +
                  (y + 1) +
                  ' q8 1 16 -1 M16 ' +
                  (y + 1) +
                  ' l10 3 M64 ' +
                  (y + 4) +
                  ' l10 -3'
                }
                fill="none"
                opacity=".7"
              />
            ))}
            <path stroke="#abc7d5" d="M45 26V74M31 61L38 55M59 61L52 55M52 37H57" />
          </>
        ) : name === 'Sweater' ? (
          <>
            <path d="M34 18Q45 26 56 18L69 25L81 64L70 69L60 44L62 74H28L30 44L20 69L9 64L21 25Z" />
            <path d="M34 18Q45 35 56 18L54 14Q45 17 36 14Z" fill={d} />
            <path d="M28 68H62M11 59L22 63M68 63L79 59" />
            {[31, 42, 53].map((y) => (
              <path
                key={y}
                d={'M29 ' + y + ' l5 5 5 -5 6 5 6 -5 5 5 5 -5'}
                fill="none"
                stroke="#ffe4af"
                strokeWidth="2"
              />
            ))}
          </>
        ) : name === 'Blanket' ? (
          <>
            {[0, 1, 2].map((i) => (
              <g key={i} transform={'translate(0 ' + -i * 12 + ')'}>
                <path d="M17 57L48 46L75 52Q82 58 75 65L41 76L16 70Q10 63 17 57Z" />
                <path fill={c} d="M17 57L48 46L75 52L42 64Z" />
                <path
                  fill="none"
                  stroke="#c9e3cc"
                  strokeWidth="2"
                  d="M68 64L42 72Q38 70 42 68L75 57M30 61L29 72M24 60L23 71"
                />
              </g>
            ))}
          </>
        ) : name === 'Winter cap' ? (
          <>
            <circle cx="45" cy="16" r="9" />
            <path d="M19 62Q20 22 45 22T71 62Z" />
            <rect x="16" y="54" width="58" height="18" rx="5" />
            {[25, 33, 41, 49, 57, 65].map((x) => (
              <path key={x} stroke="#ffe4d0" d={'M' + x + ' 57v11'} />
            ))}
          </>
        ) : (
          <>
            <path d="M19 26Q41 5 68 22L56 43L70 68L50 76L43 46L37 72H20L31 37Z" />
            <path
              d="M22 28Q36 42 65 26M25 61H39M51 66L65 59"
              stroke="#fbecd5"
              fill="none"
              strokeWidth="3"
            />
          </>
        )}
      </g>
    </svg>
  )
}
export function Scooter() {
  return (
    <svg viewBox="0 0 130 94" aria-hidden="true" className="bike">
      <ellipse cx="65" cy="84" rx="58" ry="5" fill="#c7d7cd" />
      {[33, 102].map((x) => (
        <g key={x}>
          <circle cx={x} cy="72" r="14" fill="#163746" />
          <circle cx={x} cy="72" r="7" fill="#fff9e6" />
          <circle cx={x} cy="72" r="4" fill="#92aab3" />
        </g>
      ))}
      <path d="M10 68Q10 48 33 48H57L68 63H80L87 38H97L104 61Q88 62 82 75H54L49 68Z" fill="#f1692d" />
      <path d="M86 67Q99 48 118 65L117 68H86" fill="#ff8a42" />
      <rect x="19" y="43" width="42" height="8" rx="4" fill="#173747" />
      <rect x="12" y="21" width="29" height="23" rx="3" fill="#d99440" />
      <path d="M25 21V44" stroke="#ffde9f" strokeWidth="6" />
      <path d="M48 40Q47 51 69 49L64 64L74 67L81 47Q80 39 57 36" fill="#15364b" />
      <path d="M45 43Q44 22 58 18L68 20L78 33L91 34L90 39H75L66 34L65 44Z" fill="#088774" />
      <path d="M60 14L63 22L69 23Q77 20 73 9Z" fill="#ad5435" />
      <path d="M54 15Q56 -2 70 3Q77 5 78 12L67 13L64 18Z" fill="#f26934" />
      <path d="M57 18Q44 12 41 17L33 13" fill="none" stroke="#f26934" strokeWidth="4" />
      <path d="M88 34L99 34L101 42L88 44Z" fill="#df5120" />
      <circle cx="101" cy="38" r="4" fill="#f8ce72" />
    </svg>
  )
}
