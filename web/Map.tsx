import { useEffect, useState, useMemo, useRef, lazy, Suspense } from 'react'
import {
  Plus,
  Minus,
  LocateFixed,
  HandHeart,
  Package,
  Map as MapIcon,
  MapPinned,
  ArrowUpRight,
  Check,
} from 'lucide-react'
import { type Post, type Point, neighborhoods, unit } from '../shared/model'
import { Scooter } from './Art'
const Streets = lazy(() => import('./Streets'))
function City() {
  return (
    <svg className="city" viewBox="0 0 800 640" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        {[-26, 14, 43, -9].map((deg, i) => (
          <pattern
            key={i}
            id={'b' + i}
            width={102 + i * 13}
            height={69 + i * 11}
            patternUnits="userSpaceOnUse"
            patternTransform={'rotate(' + deg + ')'}
          >
            <rect width="100%" height="100%" fill="#fffef9" />
            <rect x="2" y="2" width={98 + i * 13} height={65 + i * 11} rx="6" fill="#ecebe3" />
            <path
              d="M0 31H152M25 31V0M62 30V0M40 33V96M78 33V86M0 58H120M96 0V110"
              strokeWidth="2.5"
              stroke="#fffef9"
              fill="none"
            />
            <path
              d="M7 5H19V24H9ZM30 6H51V16H44V26H30ZM69 4H90V22H69ZM7 38H33V50H7ZM49 38H71V53H48Z"
              fill="#e6e4dc"
            />
          </pattern>
        ))}
        <pattern id="park" width="20" height="21" patternUnits="userSpaceOnUse">
          <rect width="100%" height="100%" fill="#cfe4c7" />
          <circle cx="5" cy="5" r="2.6" fill="#c6dfbc" />
          <circle cx="14" cy="17" r="2.1" fill="#c1dcb8" />
        </pattern>
        <g id="streets" fill="none">
          <path d="M-5 254Q83 217 166 228C300 247 317 279 444 266S604 182 824 193M-20 470Q113 422 197 424T383 445Q491 428 540 494T826 509M91 -20L153 174Q174 245 234 355L322 660M415 -10Q489 120 450 210Q411 290 429 430L456 684M630 -20L653 195Q653 273 609 359T526 665" />
        </g>
      </defs>
      <rect width="800" height="640" fill="url(#b0)" />
      <path d="M91 0H445L450 270H211Z" fill="url(#b1)" />
      <path d="M0 252L184 223L288 507L0 582Z" fill="url(#b3)" />
      <path d="M449 198L800 124V480L547 479L425 378Z" fill="url(#b2)" />
      <path
        d="M0 0H67L96 104L31 156L0 132ZM218 69L304 81L286 174L216 168L195 120ZM360 0L377 66L433 54L424 0ZM26 320L82 295L124 356L55 394ZM302 411L319 332Q394 316 419 368L398 409ZM145 539L249 491L293 630L160 655ZM525 92L576 58L608 138L531 167ZM546 332L576 305L621 339L591 388ZM657 424L768 337L787 418L757 482L717 490ZM520 615L611 551L627 640Z"
        fill="url(#park)"
      />
      <path
        d="M224 87L260 161L288 109M34 333L101 338L71 373M314 392L381 345L412 374M669 421L735 431L760 381"
        stroke="#f9fcf2"
        strokeWidth="3"
        fill="none"
      />
      <path
        d="M805 -15Q696 79 763 166T750 339Q720 359 753 420T741 669"
        fill="none"
        stroke="#d2e7de"
        strokeWidth="61"
      />
      <path
        d="M805 -15Q696 79 763 166T750 339Q720 359 753 420T741 669"
        fill="none"
        stroke="#a8d7e6"
        strokeWidth="33"
      />
      <path
        d="M-10 114L320 326L700 686M-5 390L256 279L509 359L842 134M-33 588L538 258L584 58"
        fill="none"
        stroke="#fff"
        strokeWidth="7"
      />
      <use href="#streets" stroke="#dcd7c8" strokeWidth="15" />
      <use href="#streets" stroke="#fffefa" strokeWidth="12" />
      <use href="#streets" stroke="#fae5af" strokeWidth="6" />
      <path d="M-19 583L110 429Q227 279 385 295T821 68" fill="none" stroke="#c6c7c7" strokeWidth="4" />
      <path
        d="M-19 583L110 429Q227 279 385 295T821 68"
        fill="none"
        stroke="white"
        strokeWidth="2"
        strokeDasharray="4 5"
      />
    </svg>
  )
}
export type Geo = {
  posts: Post[]
  center: Point
  highlight: string
  links: Point[]
  onSelect: (p: Post) => void
  road: number[][]
  zoom: number
}
export function LocalMap({ posts, center, links, highlight, onSelect, road, zoom }: Geo) {
  const [w, setW] = useState(650),
    [h, setH] = useState(550)
  const [delta, setDelta] = useState([0, 0])
  const start = useRef<number[]>([])
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const o = new ResizeObserver(([e]) => {
      setW(e.contentRect.width)
      setH(e.contentRect.height)
    })
    o.observe(ref.current!)
    return () => o.disconnect()
  }, [])
  useEffect(() => setDelta([0, 0]), [zoom, center.lat, center.lng])
  const scale = Math.min(w / 7.6, h / 7.2) * 2 ** zoom
  function xy(p: Point) {
    return [
      w / 2 + (p.lng - center.lng) * 111 * Math.cos((center.lat * Math.PI) / 180) * scale + delta[0],
      h * 0.5 + (center.lat - p.lat) * 111 * scale + delta[1],
    ]
  }
  const labels = neighborhoods.map((p) => ({ p, pt: xy(p) }))
  const pins = posts.map((p) => ({ p, pt: xy(p.location) }))
  return (
    <div
      className="local"
      ref={ref}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) return
        start.current = [e.clientX - delta[0], e.clientY - delta[1]]
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId) && start.current.length)
          setDelta([e.clientX - start.current[0], e.clientY - start.current[1]])
      }}
    >
      <div
        className="plate"
        style={{
          transform:
            'translate(' +
            delta[0] +
            'px,' +
            delta[1] +
            'px) scale(' +
            Math.max(0.85, 2 ** (zoom * 0.5)) +
            ')',
        }}
      >
        <City />
      </div>
      {labels.map(
        ({ p, pt: [x, y] }, i) =>
          zoom >= 0 &&
          x > 62 &&
          x < w - 62 &&
          y > 34 &&
          y < h - 40 &&
          ![11, 12, 15, 17].includes(i) && (
            <span key={p.name} style={{ left: x, top: y + (i % 2 ? -4 : 29) }} className="town">
              {p.name}
            </span>
          ),
      )}
      <svg className="line" width="100%" height="100%">
        {['#fff9eb', '#ee642c'].map((s, i) => (
          <polyline
            key={s}
            points={links.map((p) => xy(p).join(',')).join(' ')}
            fill="none"
            stroke={s}
            strokeWidth={i ? 4 : 8}
            strokeDasharray={i ? '7 6' : ''}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      <span className="locator" style={{ left: w / 2 + delta[0], top: h * 0.5 + delta[1] }} />
      {pins.map(({ p, pt: [x, y] }, i) => {
        const same = pins.filter((v) => v.pt[0] === x && v.pt[1] === y)
        const offset = (same.findIndex((v) => v.p === p) - (same.length - 1) / 2) * 34
        return (
          <button
            key={p.id}
            style={{ left: x + offset, top: y }}
            aria-label={p.area + ' ' + unit(p.qty, p.item)}
            title={p.area + ' · ' + unit(p.qty, p.item)}
            className={'pin ' + p.kind + (highlight === p.id ? ' bright' : '')}
            onClick={() => onSelect(p)}
          >
            {p.kind === 'offer' ? <Package /> : <HandHeart />}
          </button>
        )
      })}
    </div>
  )
}
export function BoardMap({
  suggestion,
  radius,
  ...props
}: Omit<Geo, 'zoom'> & { suggestion?: Post; radius: number }) {
  const [zoom, z] = useState(0),
    [street, show] = useState(false),
    [key, k] = useState(0)
  const geo = { ...props, zoom: zoom - (radius === 10 ? 1.35 : 0) }
  return (
    <section className="map">
      {street ? (
        <Suspense fallback={<div className="pad">Loading map…</div>}>
          <Streets key={key} {...geo} fallback={() => show(false)} />
        </Suspense>
      ) : (
        <LocalMap key={key} {...geo} />
      )}
      <button className="toggleMap" onClick={() => show(!street)}>
        <MapIcon size={16} />
        {street ? 'Area sketch' : 'Street map'}
      </button>
      <div className="zoom">
        <button aria-label="Zoom in" onClick={() => z(Math.min(4, zoom + 1))}>
          <Plus />
        </button>
        <button aria-label="Zoom out" onClick={() => z(Math.max(-3, zoom - 1))}>
          <Minus />
        </button>
        <button
          aria-label="Recenter map"
          onClick={() => {
            z(0)
            k(key + 1)
          }}
        >
          <LocateFixed />
        </button>
      </div>
      {suggestion && (
        <button className="suggestion" onClick={() => props.onSelect(suggestion)}>
          <Scooter />
          <span>
            <small>Suggested pickup</small>
            <b>
              {unit(suggestion.qty, suggestion.item)} · {suggestion.area}
            </b>
          </span>
          <i>
            <ArrowUpRight />
          </i>
        </button>
      )}
      {!street && <em>Area sketch · approximate</em>}
    </section>
  )
}
