import { randomBytes, randomInt } from 'node:crypto'
import {
  coarse,
  delivered,
  free,
  km,
  neighborhoods,
  plan,
  unit,
  type Action,
  type Board,
  type Certificate,
  type Input,
  type Point,
  type Post,
  type Run,
} from '../shared/model'
export const uid = () => randomBytes(9).toString('hex')
export class Problem extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message)
  }
}
export function ensure(ok: unknown, message: string, status = 400): asserts ok {
  if (!ok) throw new Problem(message, status)
}
type StoredPost = Post & { owner: string; name: string; meeting: string }
export type StoredRun = Run & {
  owner: string
  center: Point
  radius: number
  tries: number
  locked: number
}
export type Room = {
  id: string
  rev: number
  demo: boolean
  posts: StoredPost[]
  runs: StoredRun[]
  actions: string[]
  expires: number
}
export const findPost = (b: Room, id: string) => {
  const p = b.posts.find((x) => x.id === id)
  ensure(p, 'Post unavailable', 404)
  return p
}
export function addPost(b: Room, p: Input, owner: string, now: number) {
  const { hours, confirmed, ...data } = p
  b.posts.unshift({
    ...data,
    id: uid(),
    owner,
    location: coarse(p.location),
    mine: false,
    created: now,
    until: now + hours * 3600000,
    received: 0,
    reserved: 0,
    active: true,
    urgent: p.kind === 'offer' ? false : p.urgent,
  })
}
export function create(id: string, demo: boolean, now = Date.now()): Room {
  const b: Room = {
    id,
    rev: 1,
    demo,
    posts: [],
    runs: [],
    actions: [],
    expires: demo ? Math.floor(now / 1000) + 172800 : 0,
  }
  if (demo) {
    const samples: [Input['kind'], Input['item'], Input['size'], number, number, string, boolean][] = [
      ['offer', 'Jacket', 'Adult M', 5, 5, 'Green Park donor', false],
      ['ngo', 'Jacket', 'Adult M', 5, 7, 'Seva Hall', true],
      ['street', 'Jacket', 'Adult M', 3, 1, 'Udaan outreach', false],
      ['offer', 'Blanket', 'One size', 4, 3, 'Kabir Sen', false],
      ['street', 'Blanket', 'One size', 4, 4, 'Meera Rao', true],
      ['offer', 'Sweater', 'Child M', 6, 6, 'Mohit Arora', false],
      ['ngo', 'Sweater', 'Child M', 6, 2, 'Winter desk', false],
      ['offer', 'Winter cap', 'One size', 8, 12, 'Ash Roy', false],
      ['ngo', 'Winter cap', 'One size', 8, 15, 'Care desk', false],
    ]
    samples.forEach(([kind, item, size, qty, index, name, urgent], i) => {
      const loc = neighborhoods[index]
      addPost(
        b,
        {
          kind,
          item,
          size,
          qty,
          area: loc.name,
          location: loc,
          name,
          urgent,
          meeting: 'Sample collection desk near the main gate. Demo only.',
          confirmed: true,
          hours: 48,
        },
        'sample-' + i,
        now - (i + 1) * 180000,
      )
      b.posts[0].id = 'sample-' + i
    })
    b.posts.reverse()
  }
  return b
}
function note(r: Run, msg: string) {
  r.updates = [msg, ...r.updates].slice(0, 10)
}
function clearStops(b: Room, r: StoredRun) {
  for (const s of r.stops) findPost(b, s.post).reserved -= s.qty
  r.stops = []
  delete r.code
}
function release(b: Room, r: StoredRun) {
  clearStops(b, r)
  const p = findPost(b, r.offer)
  p.reserved = 0
  b.runs = b.runs.filter((v) => v !== r)
}
export function replan(b: Room, r: StoredRun, now: number, ack = true) {
  const old = JSON.stringify(r.stops)
  clearStops(b, r)
  const o = findPost(b, r.offer),
    last = r.receipts.at(-1)
  const result = plan(
    b.posts.filter((p) => p.owner !== r.owner),
    o,
    r.center,
    r.radius,
    last ? findPost(b, last.post).location : o.location,
    o.qty - delivered(r),
    r.receipts.map((x) => x.post),
    now,
  )
  r.stops = result.stops
  for (const s of r.stops) findPost(b, s.post).reserved += s.qty
  if (old !== JSON.stringify(r.stops)) {
    r.ack = ack
    const itinerary = r.stops.map((s) => s.qty + ' to ' + findPost(b, s.post).area).join(', ')
    note(
      r,
      (ack ? 'Route updated · ' : 'Assigned · ') +
        itinerary +
        (result.remaining ? ' · ' + result.remaining + ' unassigned' : ''),
    )
  }
}
export function sweep(b: Room, now: number) {
  let changed = false
  for (const r of [...b.runs]) {
    if (!r.picked && (r.created + 1800000 <= now || findPost(b, r.offer).until <= now)) {
      release(b, r)
      changed = true
    }
  }
  for (const p of b.posts)
    if (p.active && p.until <= now) {
      p.active = false
      changed = true
    }
  if (changed)
    for (const r of b.runs)
      if (!r.completed && r.stops.some((s) => !findPost(b, s.post).active)) replan(b, r, now)
  const cutoff = now - 48 * 3600000
  const kept = b.runs.filter((r) => !r.completed || r.completed > cutoff)
  const refs = new Set(
    kept.flatMap((r) => [r.offer, ...r.receipts.map((s) => s.post), ...r.stops.map((s) => s.post)]),
  )
  const posts = b.posts.filter((p) => refs.has(p.id) || p.until > cutoff)
  changed ||= kept.length !== b.runs.length || posts.length !== b.posts.length
  b.posts = posts
  b.runs = kept
  return changed
}
const sample = (b: Room, p: StoredPost) => b.demo && p.owner.startsWith('sample-')
export function routePlan(b: Room, a: Extract<Action, { type: 'claim' }>, who: string, now: number) {
  const p = findPost(b, a.offer)
  ensure(
    p.kind === 'offer' && p.active && p.until > now && free(p) === p.qty,
    'This pickup is no longer available.',
    409,
  )
  ensure(p.owner !== who, 'Another volunteer must collect your offer.', 403)
  ensure(!b.runs.some((r) => !r.completed && r.owner === who), 'Finish your current run first.')
  ensure(a.capacity >= p.qty, 'This bag exceeds your capacity.')
  const center = coarse(a.center)
  ensure(km(center, p.location) <= a.radius, 'Pickup outside your chosen area.')
  const result = plan(
    b.posts.filter((n) => n.owner !== who),
    p,
    center,
    a.radius,
    p.location,
    p.qty,
    [],
    now,
  )
  ensure(result.remaining === 0, 'There is not enough matching demand nearby for this whole bag.')
  return result
}
export function apply(b: Room, a: Action, who: string, now = Date.now()) {
  if (a.type === 'post') {
    ensure(b.posts.length < 120, 'This neighborhood board is at capacity. Please try later.')
    addPost(b, a.data, who, now)
    if (a.data.kind !== 'offer')
      for (const r of b.runs)
        if (
          !r.completed &&
          delivered(r) + r.stops.reduce((n, s) => n + s.qty, 0) < findPost(b, r.offer).qty
        )
          replan(b, r, now)
    return
  }
  if (a.type === 'edit') {
    const p = findPost(b, a.post)
    ensure(p.owner === who || sample(b, p), 'Only the poster can update this.', 403)
    ensure(p.active, 'This post is closed.')
    ensure(p.kind !== 'offer' || !p.reserved, 'This bag is with a volunteer.')
    ensure(a.qty >= p.received, 'Cannot reduce a request below the amount received.')
    ensure(p.kind !== 'offer' || a.qty === 0, 'Withdraw and repost to change a bag.')
    p.qty = a.qty
    p.active = a.qty > p.received
    for (const r of b.runs)
      if (
        !r.completed &&
        (r.stops.some((s) => s.post === p.id) ||
          delivered(r) + r.stops.reduce((n, s) => n + s.qty, 0) < findPost(b, r.offer).qty)
      )
        replan(b, r, now)
    return
  }
  if (a.type === 'claim') {
    routePlan(b, a, who, now)
    const p = findPost(b, a.offer)
    p.reserved = p.qty
    const r: StoredRun = {
      id: uid(),
      offer: p.id,
      mine: false,
      owner: who,
      rider: a.name,
      radius: a.radius,
      center: coarse(a.center),
      created: now,
      picked: 0,
      completed: 0,
      ack: false,
      receipts: [],
      stops: [],
      messages: [],
      updates: [],
      contacts: {},
      tries: 0,
      locked: 0,
    }
    replan(b, r, now, false)
    b.runs.unshift(r)
    return
  }
  const r = b.runs.find((x) => x.id === a.run)
  ensure(r && !r.completed, 'This run is no longer active.', 409)
  const rider = r.owner === who
  if (a.type === 'release') {
    ensure(rider && !r.picked, 'Only uncollected bags can be released.', 403)
    release(b, r)
    return
  }
  if (a.type === 'ack') {
    ensure(rider, 'Only the assigned volunteer can accept.', 403)
    r.ack = false
    return
  }
  const p = findPost(b, a.post)
  const stop = r.stops.find((s) => s.post === p.id)
  const linked = p.id === r.offer || !!stop
  ensure(linked, 'This stop has changed.', 409)
  if (a.type === 'message') {
    ensure(rider || p.owner === who, 'Private conversation', 403)
    r.messages.push({ post: p.id, at: now, fromRider: rider, body: a.body })
    r.messages = r.messages.slice(-20)
    return
  }
  const pickup = !r.picked
  ensure(!r.ack, 'Please acknowledge the updated route first.')
  ensure(pickup ? p.id === r.offer : r.stops[0]?.post === p.id, 'This is not the next handoff.')
  ensure(
    !pickup || (r.stops.length > 0 && r.stops.reduce((n, s) => n + s.qty, 0) === p.qty),
    'Wait until the entire bag is matched.',
  )
  ensure(now >= r.locked, 'Please wait before trying another code.', 429)
  if (a.type === 'issue') {
    ensure(p.owner === who || sample(b, p), 'Only this handoff partner can issue a code.', 403)
    if (!r.code || r.code.until <= now)
      r.code = { post: p.id, value: String(randomInt(100000, 1000000)), until: now + 600000 }
    return
  }
  ensure(rider, 'Only the assigned volunteer can use the code.', 403)
  ensure(r.code && r.code.post === p.id && r.code.until > now, 'Ask the poster for a fresh code.')
  if (a.code !== r.code.value) {
    r.tries++
    if (r.tries >= 5) {
      r.locked = now + 60000
      r.tries = 0
      delete r.code
    }
    return 'Incorrect code. Check with the handoff partner.'
  }
  delete r.code
  r.tries = 0
  if (pickup) {
    r.picked = now
    note(r, 'Collected at ' + p.area)
    return
  }
  ensure(stop, 'Missing stop')
  r.receipts.push({ ...stop, at: now })
  r.stops.shift()
  p.reserved -= stop.qty
  p.received += stop.qty
  if (p.received === p.qty) p.active = false
  const offer = findPost(b, r.offer)
  offer.reserved -= stop.qty
  offer.received += stop.qty
  note(r, unit(stop.qty, p.item) + ' received · ' + p.area)
  if (offer.received === offer.qty) {
    offer.active = false
    r.completed = now
    note(r, 'All handoffs confirmed')
  }
}
export function view(b: Room, who: string): Board {
  const certificates: Certificate[] = [],
    runs: Run[] = []
  for (const r of b.runs) {
    const mine = r.owner === who,
      offer = findPost(b, r.offer)
    const involved = [offer, ...[...r.stops, ...r.receipts].map((s) => findPost(b, s.post))]
    const partner = involved.some((p) => p.owner === who)
    if (!mine && !partner) continue
    const contacts = Object.fromEntries(
      involved
        .filter(
          (p) => !r.completed && (mine || p.owner === who) && !r.receipts.some((x) => x.post === p.id),
        )
        .map((p) => [p.id, p.name + ' · ' + p.meeting]),
    )
    const code = r.code && findPost(b, r.code.post)
    const { owner, center, radius, tries, locked, code: hidden, ...data } = r
    runs.push({
      ...data,
      mine,
      contacts,
      code: code && (code.owner === who || sample(b, code)) ? hidden : undefined,
      messages: r.messages.filter((m) => mine || findPost(b, m.post).owner === who),
    })
    const cert = (
      id: string,
      name: string,
      role: Certificate['role'],
      qty: number,
      count: number,
      at: number,
    ) => certificates.push({ id: r.id + id, name, role, qty, count, at, item: offer.item })
    if (r.completed && mine) cert('V', r.rider, 'Volunteer', offer.qty, r.receipts.length, r.completed)
    if (r.completed && (offer.owner === who || (mine && sample(b, offer))))
      cert('D', offer.name, 'Donor', offer.qty, r.receipts.length, r.completed)
    for (const s of r.receipts) {
      const p = findPost(b, s.post)
      if (p.owner === who || (mine && sample(b, p)))
        cert(p.id, p.name, p.kind === 'ngo' ? 'NGO' : 'Outreach', s.qty, 1, s.at!)
    }
  }
  return {
    posts: b.posts.map(({ name, owner, meeting, ...p }) => ({ ...p, mine: owner === who })),
    runs,
    certificates,
    rev: b.rev,
    demo: b.demo,
    confirmed: b.runs.reduce((n, r) => n + delivered(r), 0),
    cloud: false,
    routing: false,
    vision: false,
  }
}
