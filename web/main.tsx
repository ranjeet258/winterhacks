import { useState, useEffect, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  MapPin,
  ArrowRight,
  Package,
  Plus,
  CirclePlay,
  ChevronDown,
  ChevronRight,
  Route,
  ClipboardList,
  Compass,
  Award,
  X,
  Check,
  MapPinned,
  ArrowUpRight,
  Share2,
  LocateFixed,
  Clock3,
  Map as MapIcon,
  HandHeart,
  MessagesSquare,
  AlertCircle,
  RefreshCw,
  Menu,
  Copy,
  Bike,
  Truck,
} from 'lucide-react'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/manrope'
import './styles.css'
import {
  free,
  unit,
  km,
  plan,
  dist,
  coarse,
  neighborhoods,
  delivered,
  type Post,
  type Action,
  type Run,
  type Board,
  type Point,
  type Route as Road,
} from '../shared/model'
import { useBoard, boardLink, demo, request } from './client'
import { PostForm, LocationField, PostSummary, type Area } from './Forms'
import { BoardMap } from './Map'
import { Garment } from './Art'
import { Verify, Code } from './Handoff'
import Recognition from './Recognition'

const label = (p: Post) =>
  p.kind === 'offer' ? 'Offer' : p.kind === 'ngo' ? 'NGO request' : 'Direct need'
const age = (v: number) => {
  const m = Math.floor(Math.max(0, Date.now() - v) / 60000)
  return m < 1 ? 'Just now' : m < 60 ? m + ' min ago' : Math.floor(m / 60) + 'h ago'
}
const byId = (b: Board, id: string) => b.posts.find((p) => p.id === id)!
type Screen = 'Explore' | 'My activity' | 'Certificates'
type Panel = 'donate' | 'need' | 'area' | 'post' | 'run' | 'award' | 'board' | 'edit' | 'invite' | 'how'
type Modal = { key: Panel; id?: string; returnId?: string }
const titles: Record<Panel, string> = {
  donate: 'Donate warm clothes',
  need: 'Report a need',
  area: 'Volunteer area',
  post: 'Post details',
  run: 'Your handoff',
  award: 'Your contribution',
  board: 'Choose your board',
  edit: 'Update request',
  invite: 'Invite a volunteer',
  how: 'How Raahat works',
}
const screens = [
  ['Explore', Compass],
  ['My activity', ClipboardList],
  ['Certificates', Award],
] as const

function Sheet({
  title,
  children,
  close,
  error,
}: {
  title: string
  children: ReactNode
  close: () => void
  error: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      className={title === titles.how ? 'tourDialog' : undefined}
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="inside">
        <div className="dialogHead">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        <div className="stack body">{children}</div>
        {error && (
          <div className="danger" role="alert">
            {error}
          </div>
        )}
      </div>
    </dialog>
  )
}
function App() {
  const { q, mutation } = useBoard(),
    b = q.data
  const [screen, page] = useState<Screen>('Explore'),
    [filter, choose] = useState('All'),
    [showMap, toggle] = useState(false),
    [highlight, hover] = useState('')
  const [area, setArea] = useState<Area>(
    () => JSON.parse(localStorage.getItem('raahat.area.' + demo) || 'null') || neighborhoods[0],
  )
  const [radius, range] = useState<5 | 10>(() => (localStorage.getItem('raahat.km') === '10' ? 10 : 5))
  const [modal, set] = useState<Modal | null>(null),
    [error, fail] = useState(''),
    [notice, tell] = useState('')
  const [draft, draftArea] = useState(area),
    [lines, line] = useState<number[][]>([])
  const runId = b?.runs.find((r) => r.mine && !r.completed)?.id
  useEffect(() => {
    if (!runId || b?.runs.find((r) => r.id === runId)?.ack) line([])
  }, [runId, b?.runs.find((r) => r.id === runId)?.ack])
  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => tell(''), 4300)
    return () => clearTimeout(t)
  }, [notice])
  useEffect(() => {
    if (!b) return
    const active = b.runs.find((r) => r.id === runId)
    if (active?.ack) tell('Your route changed. Open your run to review the new stops.')
  }, [b?.runs.find((r) => r.id === runId)?.ack])
  function open(key: Panel, id?: string, returnId?: string) {
    fail('')
    set({ key, id, returnId })
    if (key === 'area') draftArea(area)
  }
  function close() {
    set(null)
    fail('')
  }
  function go(s: Screen) {
    close()
    page(s)
    window.scrollTo(0, 0)
  }
  if (!b)
    return (
      <main className="empty">
        <img width="50" src="/mark.svg" />
        <h2>{q.isError ? 'Unable to reach Raahat' : 'Opening your neighborhood…'}</h2>
        {q.isError && (
          <button className="primary" onClick={() => q.refetch()}>
            Retry
          </button>
        )}
      </main>
    )
  const stale = q.isError || !navigator.onLine
  const busy = mutation.isPending || stale
  function send(action: Action, done?: (next: Board) => void) {
    if (busy) return
    fail('')
    mutation.mutate(action, {
      onSuccess: (next) => {
        done?.(next)
      },
      onError: (e) => fail(e.message),
    })
  }
  const active = b.runs.find((r) => r.id === runId)
  const posts = b.posts.filter((p) => p.active && free(p) > 0 && km(coarse(area), p.location) <= radius)
  const kinds = (p: Post) => filter === 'All' || (filter === 'Offers') === (p.kind === 'offer')
  const filtered = posts.filter(kinds)
  const suggested = posts.find(
    (p) => p.kind === 'offer' && !p.mine && !plan(posts, p, coarse(area), radius).remaining,
  )
  const best = highlight
    ? posts.find((p) => p.id === highlight && p.kind === 'offer') || suggested
    : suggested
  const route = best
    ? [best, ...plan(posts, best, coarse(area), radius).stops.map((s) => byId(b, s.post))]
    : []
  const routePosts = active
    ? [byId(b, active.offer), ...active.stops.map((s) => byId(b, s.post))]
    : route
  const mapPosts = [...new Set([...filtered, ...(active ? routePosts : [])])]
  const p = b.posts.find((x) => x.id === modal?.id)
  const run = b.runs.find((x) => x.id === modal?.id)
  const cert = b.certificates.find((c) => c.id === modal?.id)
  function postCard(post: Post, activity = false) {
    return (
      <button
        key={post.id}
        className="post"
        onMouseEnter={() => hover(post.id)}
        onMouseLeave={() => hover('')}
        onFocus={() => hover(post.id)}
        onBlur={() => hover('')}
        onClick={() => open('post', post.id)}
      >
        <Garment name={post.item} />
        <span className="postInfo">
          <span className={'kind ' + post.kind}>
            {label(post)}
            {post.urgent && <em>Urgent</em>}
          </span>
          <strong>
            {unit(activity ? post.qty : free(post), post.item)} <small>· {post.size}</small>
          </strong>
          <span className="meta">
            <MapPin />
            {post.area}
            <b>·</b>
            {dist(km(area, post.location))}
          </span>
        </span>
        <span className="aside">
          {activity
            ? post.received && post.received === post.qty
              ? 'Received'
              : !post.active
                ? 'Closed'
                : post.reserved
                  ? 'Assigned'
                  : 'Open'
            : age(post.created)}
          <ChevronRight />
        </span>
      </button>
    )
  }
  const invites = (
    <button className="soft" onClick={() => open('invite')}>
      <Share2 /> Invite people
    </button>
  )
  return (
    <>
      <header>
        <div className="bar">
          <button className="brand" onClick={() => go('Explore')}>
            <img src="/mark.svg" alt="" />
            Raahat
          </button>
          <nav>
            {screens.map(([s, I]) => (
              <button key={s} className={screen === s ? 'active' : ''} onClick={() => go(s)}>
                <I />
                {s}
                {s === 'My activity' && active && <span className="dot" />}
              </button>
            ))}
          </nav>
          <div className="profile">
            <button className="mode" onClick={() => open('board')}>
              <span className={'dot ' + (demo ? 'amber' : '')} />
              {demo ? 'Demo board' : 'Community'}
              <ChevronDown />
            </button>
            <button className="tourLink" onClick={() => open('how')} aria-label="How Raahat works" title="Watch the 2 minute tour">
              <CirclePlay aria-hidden="true" />
              <span>2 min tour</span>
            </button>
          </div>
        </div>
      </header>
      <main>
        {stale && (
          <div className="danger">
            Connection lost. Updates paused. <button onClick={() => q.refetch()}>Retry</button>
          </div>
        )}
        {screen === 'Explore' ? (
          <>
            <div className="heading">
              <div>
                <h1>Explore nearby</h1>
                <div className="loc">
                  <button onClick={() => open('area')}>
                    <MapPin />
                    {area.name}
                    {neighborhoods.some((l) => l.name === area.name) ? ', Delhi' : ''}
                    <ChevronDown />
                  </button>
                  <span />
                  <div className="radius">
                    {([5, 10] as const).map((k) => (
                      <button
                        key={k}
                        aria-pressed={radius === k}
                        onClick={() => {
                          range(k)
                          localStorage.setItem('raahat.km', String(k))
                        }}
                      >
                        {k} km
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="actions">
                <button className="secondary" onClick={() => open('need')}>
                  <HandHeart />
                  Report a need
                </button>
                <button className="primary" onClick={() => open('donate')}>
                  <Plus />
                  Donate clothes
                </button>
              </div>
            </div>
            {active && (
              <button className="banner" onClick={() => open('run', active.id)}>
                <Bike />
                <b>
                  {active.ack
                    ? 'Route changed'
                    : active.picked
                      ? 'Delivery in progress'
                      : 'Pickup reserved'}
                </b>
                <span>{active.stops.length} stops · View run</span>
                <ArrowRight />
              </button>
            )}
            <div className="mobileSwitch seg">
              <button className={!showMap ? 'on' : ''} onClick={() => toggle(false)}>
                Posts
              </button>
              <button className={showMap ? 'on' : ''} onClick={() => toggle(true)}>
                Map
              </button>
            </div>
            <div className={'board ' + (showMap ? 'mobileMap' : 'mobilePosts')}>
              <BoardMap
                radius={radius}
                posts={mapPosts}
                center={area}
                highlight={highlight || suggested?.id || ''}
                links={active || filter !== 'Needs' ? routePosts.map((x) => x.location) : []}
                road={active ? lines : []}
                onSelect={(v) =>
                  active && routePosts.includes(v) ? open('run', active.id) : open('post', v.id)
                }
                suggestion={!active && filter !== 'Needs' ? suggested : undefined}
              />
              <section className="feed">
                <div className="feedTop">
                  <h2>
                    Nearby posts <small>{posts.length}</small>
                  </h2>
                  <span className="sync">
                    <span className={'dot ' + (stale ? 'amber' : '')} />
                    {stale ? 'Paused' : 'Live'}
                  </span>
                </div>
                <div className="filters">
                  {['All', 'Offers', 'Needs'].map((s) => (
                    <button key={s} className={s === filter ? 'chosen' : ''} onClick={() => choose(s)}>
                      {s !== 'All' && <i className={'dot ' + (s === 'Offers' ? 'amber' : '')} />}
                      {s}
                    </button>
                  ))}
                </div>
                <div className="scroll">
                  {filtered.length ? (
                    filtered.map((x) => postCard(x))
                  ) : (
                    <div className="empty">
                      <MapPinned />
                      <h3>No {filter === 'All' ? 'posts' : filter.toLowerCase()} in this area</h3>
                      <p>Try another neighborhood or start the chain.</p>
                      <button onClick={() => open('area')} className="soft">
                        Choose area
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </div>
          </>
        ) : (
          <>
            <div className="heading">
              <div>
                <h1>{screen}</h1>
                <p>
                  {screen === 'My activity'
                    ? 'Track your posts, pickups and handoffs on this device.'
                    : 'Recognition for confirmed handoffs.'}
                </p>
              </div>
              {invites}
            </div>
            {screen === 'My activity' ? (
              <div className="columns">
                <section className="box">
                  <h2>My posts</h2>
                  {b.posts.some((x) => x.mine) ? (
                    b.posts.filter((x) => x.mine).map((x) => postCard(x, true))
                  ) : (
                    <p>Offer clothing or report a local need to get started.</p>
                  )}
                  <div className="actions">
                    <button className="secondary" onClick={() => open('need')}>
                      Report a need
                    </button>
                    <button className="primary" onClick={() => open('donate')}>
                      Donate clothes
                    </button>
                  </div>
                </section>
                <section className="box">
                  <h2>Handoffs</h2>
                  {!b.runs.length && (
                    <p>Claim a pickup on Explore or wait for a volunteer to match your post.</p>
                  )}
                  {b.runs.map((r) => (
                    <button className="listRow" key={r.id} onClick={() => open('run', r.id)}>
                      <Truck />
                      <span>
                        <strong>{r.mine ? 'My run' : r.rider + ' · Volunteer'}</strong>
                        <small>
                          {byId(b, r.offer).area} ·{' '}
                          {r.completed
                            ? 'Complete'
                            : r.ack
                              ? 'Route changed'
                              : r.picked
                                ? 'In transit'
                                : 'Awaiting pickup'}
                        </small>
                      </span>
                      <ChevronRight />
                    </button>
                  ))}
                </section>
              </div>
            ) : (
              <div className="awards">
                {b.certificates.length === 0 ? (
                  <div className="box empty">
                    <Award />
                    <h3>Your certificates will appear here</h3>
                    <p>
                      Complete a handoff to unlock recognition. Donor and volunteer certificates appear
                      after the whole run.
                    </p>
                    <button className="soft" onClick={() => go('Explore')}>
                      Explore nearby
                    </button>
                  </div>
                ) : (
                  b.certificates.map((c) => (
                    <button key={c.id} className="box awardCard" onClick={() => open('award', c.id)}>
                      <Award />
                      <small>
                        {demo ? 'DEMO · ' : ''}
                        {c.role}
                      </small>
                      <h2>{c.name}</h2>
                      <p>
                        {unit(c.qty, c.item)} · {c.count} handoff{c.count === 1 ? '' : 's'}
                      </p>
                      <strong>
                        View certificate <ArrowUpRight />
                      </strong>
                    </button>
                  ))
                )}
              </div>
            )}
          </>
        )}
        <footer>
          <div>
            {demo ? (
              <>
                <b>Demo board</b> · Fictional posts and handoffs.{' '}
                <button onClick={() => open('board')}>Switch board</button>
              </>
            ) : (
              <>Community board · Approximate areas only</>
            )}
          </div>
          <button onClick={() => open('invite')}>
            <Share2 />
            Invite people
          </button>
        </footer>
      </main>
      {notice && !modal && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
      {modal && (
        <Sheet
          key={modal.key + modal.id}
          close={close}
          title={titles[modal.key]}
          error={stale ? 'Connection lost. Reconnect to continue.' : error}
        >
          {modal.key === 'area' && (
            <>
              <LocationField value={draft} onChange={draftArea} />
              <p>
                Both pickup and drop-off must be within your {radius} km area. Distances are
                straight-line estimates.
              </p>
              <button
                className="primary"
                disabled={
                  !draft.name.trim() || !(Math.abs(draft.lat) <= 85 && Math.abs(draft.lng) <= 180)
                }
                onClick={() => {
                  setArea(draft)
                  localStorage.setItem('raahat.area.' + demo, JSON.stringify(draft))
                  close()
                }}
              >
                Use this area
              </button>
            </>
          )}
          {modal.key === 'how' && (
            <>
              <video className="walkthrough" controls playsInline preload="none" poster="/tour.jpg"
                aria-label="Raahat donation walkthrough with app screens" src="/tour.mp4">
                <track kind="captions" src="/tour.vtt" srcLang="en" label="English" />
              </video>
              <h3>Give, report or volunteer</h3>
              <p>
                Offer a clean bag of one item and size. Anyone can also post a confirmed street need or
                an NGO request. Volunteers choose a radius and claim a matched pickup.
              </p>
              <p>
                Arrange public handoffs in My activity. The poster shows a one-time code to the volunteer
                only after checking the items. A person receiving clothing directly needs no phone.
              </p>
              <div className="info">
                Profiles are self-reported and tied to this browser. Meet in public. Never share
                recipient details. Keep this browser’s site data until your run is finished.
              </div>
              {demo ? (
                <div className="actions">
                  <button className="secondary" onClick={close}>Try the demo</button>
                  <a className="primary" href={boardLink('community')}>Open community</a>
                </div>
              ) : invites}
            </>
          )}
          {modal.key === 'board' && (
            <>
              <h3>Community</h3>
              <p>
                Real posts shared across browsers using this server. Test with consenting participants.
                Choose an area and use the same browser for your handoffs.
              </p>
              <a className="primary" href={boardLink('community')}>
                Open community board
              </a>
              <hr />
              <h3>Interactive demo</h3>
              <p>
                Sample posts in South Delhi. You can simulate partner codes and adjust sample requests
                during a run. Certificates are marked as demos.
              </p>
              <a className="secondary" href={boardLink('demo')}>
                Open demo board
              </a>
              <a className="textBtn" href={boardLink('reset')}>
                Start fresh demo
              </a>
            </>
          )}
          {modal.key === 'invite' && (
            <>
              <p>
                Send this {demo ? 'demo' : 'community'} board link. Open it on another device or browser
                profile to volunteer independently.
              </p>
              <input
                readOnly
                aria-label="Board link"
                onFocus={(e) => e.target.select()}
                value={boardLink(demo ? 'demo' : 'community')}
              />
              {location.hostname === '127.0.0.1' && (
                <p>
                  Local preview link works on this computer only. Deploy or use a LAN address for another
                  device.
                </p>
              )}
              <button
                className="primary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(boardLink(demo ? 'demo' : 'community'))
                    close()
                    tell('Board link copied')
                  } catch {
                    fail('Select and copy the link above.')
                  }
                }}
              >
                <Copy />
                Copy board link
              </button>
            </>
          )}
          {(modal.key === 'donate' || modal.key === 'need') && (
            <PostForm
              initial={p}
              area={area}
              busy={busy}
              vision={b.vision}
              offer={modal.key === 'donate'}
              submit={(data) =>
                send({ type: 'post', data }, () => {
                  go('My activity')
                  tell('Post added to your neighborhood')
                })
              }
            />
          )}
          {modal.key === 'post' && p && <Details {...{ p, b, area, radius, send, open, busy, line }} />}
          {modal.key === 'edit' && p && (
            <>
              <PostSummary p={p} />
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault()
                  send(
                    { type: 'edit', post: p.id, qty: Number(new FormData(e.currentTarget).get('qty')) },
                    () => {
                      if (modal.returnId) open('run', modal.returnId)
                      else close()
                      tell('Request updated')
                    },
                  )
                }}
              >
                <label>
                  Total items needed, including received
                  <input
                    min={p.received}
                    max="50"
                    required
                    type="number"
                    defaultValue={p.qty}
                    name="qty"
                  />
                </label>
                <p>
                  Any surplus will be matched to another request within the volunteer’s area. Set to{' '}
                  {p.received} to close.
                </p>
                <button className="primary" disabled={busy}>
                  Update request
                </button>
              </form>
            </>
          )}
          {modal.key === 'run' &&
            (run ? (
              <Handoff {...{ r: run, b, send, open, busy, close, go }} />
            ) : (
              <p>Run released or reservation expired.</p>
            ))}
          {modal.key === 'award' && cert && <Recognition record={cert} demo={demo} />}
        </Sheet>
      )}
    </>
  )
}
type Common = {
  b: Board
  send: (a: Action, done?: (b: Board) => void) => void
  open: (key: Panel, id?: string, returnId?: string) => void
  busy: boolean
}

function Details({
  b,
  p,
  area,
  radius,
  open,
  send,
  busy,
  line,
}: Common & { p: Post; area: Area; radius: 5 | 10; line: (l: number[][]) => void }) {
  const match = plan(b.posts, p, coarse(area), radius)
  const [name, set] = useState(localStorage.getItem('raahat.rider') || ''),
    [capacity, cap] = useState(p.qty),
    [budget, minutes] = useState(60),
    [end, to] = useState(0)
  const [road, roadSet] = useState<Road>(),
    [wait, loading] = useState(false),
    [error, err] = useState('')
  const signature = JSON.stringify(match.stops)
  useEffect(() => {
    roadSet(undefined)
    err('')
  }, [end, signature])
  const linked = b.runs.filter(
    (r) => r.offer === p.id || [...r.receipts, ...r.stops].some((s) => s.post === p.id),
  )
  const offer = p.kind === 'offer'
  const stops = match.stops.map((s) => byId(b, s.post))
  const suggested = b.posts.filter(
    (o) =>
      o.kind === 'offer' &&
      o.active &&
      free(o) > 0 &&
      km(o.location, coarse(area)) <= radius &&
      plan(b.posts, o, coarse(area), radius).stops.some((s) => s.post === p.id),
  )
  const position = [area, p.location, ...stops.map((s) => s.location), neighborhoods[end]]
  async function roads() {
    loading(true)
    try {
      roadSet(await request<Road>('route', { points: position.map(coarse) }))
    } catch {
      err('Road estimate unavailable. Check travel time yourself.')
    } finally {
      loading(false)
    }
  }
  return (
    <>
      <PostSummary p={p} />
      <div className="between">
        <span>
          {p.received} received · {p.reserved} assigned
        </span>
        <small>
          {p.active
            ? 'Open for ' + Math.max(1, Math.ceil((p.until - Date.now()) / 3600000)) + 'h'
            : 'Closed'}
        </small>
      </div>
      {linked.map((r) => (
        <button className="secondary" key={r.id} onClick={() => open('run', r.id)}>
          View handoff · {r.rider}
          <ArrowRight />
        </button>
      ))}
      {p.active && (p.mine || (b.demo && p.id.startsWith('sample-'))) && !offer && (
        <button className="secondary" onClick={() => open('edit', p.id)}>
          Update request
        </button>
      )}
      {p.mine && offer && p.active && !p.reserved && (
        <button
          className="secondary"
          disabled={busy}
          onClick={() => send({ type: 'edit', post: p.id, qty: 0 }, () => open('post', p.id))}
        >
          Withdraw donation
        </button>
      )}
      {!offer &&
        p.active &&
        free(p) > 0 &&
        (p.mine ? (
          <p>
            Your report is open to nearby volunteers. A different volunteer must make the delivery so you
            can confirm the handoff.
          </p>
        ) : (
          <>
            <h3>Compatible pickups</h3>
            {suggested.length ? (
              suggested.map((o) => (
                <button className="listRow" key={o.id} onClick={() => open('post', o.id)}>
                  <Package />
                  {o.area} · {unit(o.qty, o.item)}
                  <ChevronRight />
                </button>
              ))
            ) : (
              <p>No matching clothing yet. Check again soon or offer this size.</p>
            )}
            <button className="primary" onClick={() => open('donate', p.id)}>
              Donate clothes
            </button>
          </>
        ))}
      {offer && free(p) > 0 && p.active && (
        <>
          <h3>Suggested route</h3>
          <div className="stops">
            {[p, ...stops].map((v, i) => (
              <div className="stop" key={v.id}>
                <i>{i + 1}</i>
                <div>
                  <b>{v.area}</b>
                  <small>
                    {i ? label(v) : 'Pickup'} · {unit(i ? match.stops[i - 1].qty : v.qty, v.item)}
                    {v.urgent ? ' · Urgent' : ''}
                  </small>
                </div>
              </div>
            ))}
          </div>
          <p>
            Matched by item, size, urgency and proximity within {radius} km. {dist(match.distance)}{' '}
            between handoffs, straight line.
          </p>
          {p.mine ? (
            <div className="info">Your donation is waiting for a volunteer.</div>
          ) : match.remaining ? (
            <div className="info">
              {match.remaining} unmatched. We need enough requests for the full bag before pickup. Try
              expanding your radius.
            </div>
          ) : b.runs.some((r) => r.mine && !r.completed) ? (
            <p>Finish your active run first.</p>
          ) : (
            <>
              <label>
                Volunteer name or alias
                <input
                  value={name}
                  maxLength={55}
                  placeholder="Your first name"
                  onChange={(e) => set(e.target.value)}
                />
              </label>
              <div className="pair">
                <label>
                  Item capacity
                  <input
                    min="1"
                    max="50"
                    type="number"
                    value={capacity || ''}
                    onChange={(e) => cap(+e.target.value)}
                  />
                </label>
                {b.routing && (
                  <label>
                    Detour limit (min)
                    <input
                      type="number"
                      value={budget || ''}
                      onChange={(e) => minutes(+e.target.value)}
                    />
                  </label>
                )}
              </div>
              {b.routing && (
                <>
                  <label>
                    Final destination
                    <select value={end} disabled={wait} onChange={(e) => to(+e.target.value)}>
                      {neighborhoods.map((a, i) => (
                        <option key={a.name} value={i}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button className="soft" disabled={wait} onClick={roads}>
                    {wait ? 'Checking…' : 'Estimate driving detour'}
                  </button>
                  {road && (
                    <p>
                      {road.minutes} min total driving · {road.extra} min extra, excluding stops.{' '}
                      {road.extra > budget ? 'Over your time limit.' : ''}
                    </p>
                  )}
                  {error && <p>{error}</p>}
                </>
              )}
              {capacity < p.qty && <p>Capacity must cover the whole bag.</p>}
              <button
                className="primary"
                disabled={
                  busy ||
                  wait ||
                  name.trim().length < 2 ||
                  capacity < p.qty ||
                  (!!road && road.extra > budget)
                }
                onClick={() =>
                  send(
                    {
                      type: 'claim',
                      offer: p.id,
                      center: coarse(area),
                      radius,
                      name,
                      capacity,
                      minutes: budget,
                      end: coarse(neighborhoods[end]),
                    },
                    (next) => {
                      localStorage.setItem('raahat.rider', name)
                      line(road?.points || [])
                      open('run', next.runs.find((r) => r.mine && !r.completed)!.id)
                    },
                  )
                }
              >
                <Bike />
                Claim pickup
              </button>
              <p>
                Pickup held for 30 minutes or until the offer closes. Arrange the meeting with the donor.
              </p>
            </>
          )}
        </>
      )}
    </>
  )
}
function Handoff({
  b,
  r,
  open,
  send,
  busy,
  close,
  go,
}: Common & { r: Run; close: () => void; go: (s: Screen) => void }) {
  const offer = byId(b, r.offer),
    next = !r.picked ? offer : r.stops.length ? byId(b, r.stops[0].post) : undefined
  const pending = offer.qty - delivered(r) - r.stops.reduce((n, s) => n + s.qty, 0)
  const qty = r.picked ? r.stops[0]?.qty : offer.qty
  const canIssue = next && (next.mine || (b.demo && next.id.startsWith('sample-')))
  const blocked = r.ack || (!r.picked && pending > 0)
  const [confirm, ask] = useState(false)
  return (
    <>
      <PostSummary p={offer} />
      <div className="info">
        <strong>
          {r.completed
            ? 'Run complete'
            : r.ack
              ? 'Route changed'
              : r.picked
                ? 'In transit'
                : 'Pickup reserved'}{' '}
          · {r.rider}
        </strong>
        <br />
        {r.updates[0]}
      </div>
      <div className="stops">
        {[...r.receipts, ...r.stops].map((s) => {
          const p = byId(b, s.post)
          return (
            <div className="stop" key={p.id}>
              <i>{s.at ? <Check size={15} /> : s.qty}</i>
              <div>
                <b>{p.area}</b>
                <small>
                  {unit(s.qty, p.item)} · {s.at ? 'Received' : label(p)}
                </small>
              </div>
              {!s.at && (p.mine || (b.demo && p.id.startsWith('sample-'))) && (
                <button className="textBtn" onClick={() => open('edit', p.id, r.id)}>
                  Edit need
                </button>
              )}
            </div>
          )
        })}
      </div>
      {pending > 0 && (
        <div className="info">
          {pending} unassigned.{' '}
          {r.picked
            ? 'Keep the surplus with you. New compatible requests will be matched automatically.'
            : 'Wait for a matching need or release the bag.'}
        </div>
      )}
      {r.ack && r.mine && (
        <button className="primary" disabled={busy} onClick={() => send({ type: 'ack', run: r.id })}>
          Accept updated route
        </button>
      )}
      {!!r.completed && (
        <button className="primary" onClick={() => go('Certificates')}>
          <Award />
          See certificates
        </button>
      )}
      {next && !blocked && (
        <>
          <h3>
            {r.picked ? 'Deliver to ' : 'Pick up at '}
            {next.area} · {qty}
          </h3>
          {canIssue && (
            <div className="stack info">
              <b>{next.mine ? 'Your handoff' : 'Simulate partner · Demo'}</b>
              <p>Check {unit(qty, offer.item)} in person before showing a code.</p>
              {r.code && r.code.until > Date.now() ? (
                <Code value={r.code.value} />
              ) : (
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => send({ type: 'issue', run: r.id, post: next.id })}
                >
                  Show handoff code
                </button>
              )}
            </div>
          )}
          {r.mine && (
            <Verify
              key={next.id}
              confirm={(code) => send({ type: 'verify', run: r.id, post: next.id, code })}
              busy={busy}
              label={r.picked ? 'Confirm delivery' : 'Confirm pickup'}
            />
          )}
          {!r.mine && !canIssue && <p>The volunteer is coordinating an earlier handoff.</p>}
        </>
      )}
      {!r.completed &&
        Object.entries(r.contacts).map(([id, contact]) => (
          <details key={id}>
            <summary>
              <MessagesSquare size={17} /> {byId(b, id).area} · Coordinate
            </summary>
            <p>{contact}</p>
            {r.messages
              .filter((m) => m.post === id)
              .map((m, i) => (
                <p key={i}>
                  <strong>{m.fromRider ? r.rider : 'Poster'}:</strong> {m.body}
                </p>
              ))}
            <form
              className="actions"
              onSubmit={(e) => {
                e.preventDefault()
                const f = e.currentTarget
                send(
                  { type: 'message', post: id, run: r.id, body: String(new FormData(f).get('body')) },
                  () => f.reset(),
                )
              }}
            >
              <input required placeholder="Suggest a public meeting…" name="body" maxLength={180} />
              <button disabled={busy} className="secondary">
                Send
              </button>
            </form>
          </details>
        ))}
      {r.mine && !r.picked && (
        <button
          disabled={busy}
          className="textBtn"
          onClick={() => (confirm ? send({ type: 'release', run: r.id }, close) : ask(true))}
        >
          {confirm ? 'Confirm release' : 'Release pickup'}
        </button>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={new QueryClient()}>
    <App />
  </QueryClientProvider>,
)
