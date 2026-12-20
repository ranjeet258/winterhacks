import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { apply, create, sweep, view, type Room } from '../api/drive'
import { handler } from '../api/service'
import { neighborhoods, km, type Action, type Input } from '../shared/model'

const center = neighborhoods[0]
const claim = {
  type: 'claim',
  offer: 'sample-0',
  name: 'Asha',
  capacity: 6,
  minutes: 15,
  center,
  radius: 5,
} as const
const get = () => {
  const b = create('test', true)
  apply(b, claim, 'rider')
  const r = b.runs[0]
  function hand(post: string) {
    apply(b, { type: 'issue', run: r.id, post }, 'poster')
    apply(b, { type: 'verify', run: r.id, post, code: r.code!.value }, 'rider')
  }
  return { b, r, hand }
}
test('one bag, two desks, role-specific receipts and no duplicate claims', () => {
  const { b, r, hand } = get()
  assert.throws(() => apply(b, claim, 'second'))
  assert.equal(r.stops.length, 1)
  assert.equal(view(b, 'other').runs.length, 0)
  hand('sample-0')
  apply(b, { type: 'issue', run: r.id, post: 'sample-1' }, 'poster')
  const old = r.code!.value
  apply(b, { type: 'edit', post: 'sample-1', qty: 2 }, 'poster')
  assert.equal(r.ack, true)
  assert.deepEqual(
    r.stops.map((s) => s.qty),
    [2, 3],
  )
  assert.throws(() => apply(b, { type: 'release', run: r.id }, 'rider'))
  apply(b, { type: 'ack', run: r.id }, 'rider')
  assert.throws(() => apply(b, { type: 'verify', run: r.id, post: 'sample-1', code: old }, 'rider'))
  hand('sample-1')
  assert.deepEqual(
    view(b, 'rider').certificates.map((c) => c.qty),
    [2],
  )
  assert.throws(() => hand('sample-1'))
  hand('sample-2')
  assert.equal(view(b, 'rider').confirmed, 5)
  assert.deepEqual(
    view(b, 'rider').certificates.map((c) => c.qty),
    [5, 5, 2, 3],
  )
  assert.throws(() => hand('sample-2'))
})
test('radius, capacity, incompatible needs and claim expiry', () => {
  const b = create('t', true)
  assert.ok(km(center, b.posts[7].location) > 5)
  assert.throws(() => apply(b, { ...claim, offer: 'sample-7', capacity: 10 }, 'v'))
  assert.throws(() => apply(b, { ...claim, capacity: 4 }, 'v'))
  apply(b, { ...claim, offer: 'sample-7', capacity: 10, radius: 10 }, 'v')
  sweep(b, Date.now() + 31 * 60000)
  assert.equal(b.posts[7].reserved, 0)
  assert.equal(b.posts[8].reserved, 0)
  b.posts[1].size = 'Child L'
  assert.throws(() => apply(b, claim, 'rider'))
})
test('held surplus is reassigned when compatible demand arrives', () => {
  const { b, r, hand } = get()
  hand('sample-0')
  apply(b, { type: 'edit', post: 'sample-1', qty: 0 }, 'poster')
  assert.equal(r.stops[0].qty, 3)
  const data: Input = { ...b.posts[1], qty: 2, confirmed: true, hours: 6 }
  apply(b, { type: 'post', data }, 'new')
  assert.equal(
    r.stops.reduce((s, v) => s + v.qty, 0),
    5,
  )
})
test('community keeps meeting details and codes private and locks repeated mistakes', () => {
  const b = create('c', false)
  const base: Input = {
    item: 'Blanket',
    qty: 1,
    size: 'One size',
    kind: 'offer',
    name: 'Test donor',
    confirmed: true,
    meeting: 'West public gate',
    location: center,
    area: center.name,
    urgent: false,
    hours: 2,
  }
  apply(b, { type: 'post', data: base }, 'A')
  apply(b, { type: 'post', data: { ...base, kind: 'street' } }, 'B')
  const offer = b.posts[1].id
  apply(b, { ...claim, offer }, 'C')
  const run = b.runs[0].id
  assert.throws(() => apply(b, { type: 'issue', post: offer, run }, 'C'))
  apply(b, { type: 'issue', post: offer, run }, 'A')
  assert.equal(view(b, 'C').runs[0].code, undefined)
  assert.ok(!JSON.stringify(view(b, 'X')).includes('West public gate'))
  const code = view(b, 'A').runs[0].code!.value
  for (let i = 0; i < 5; i++) apply(b, { type: 'verify', run, post: offer, code: '000000' }, 'C')
  assert.throws(() => apply(b, { type: 'verify', run, post: offer, code }, 'C'))
})
test('two concurrent writers and an idempotent retry', async () => {
  let room: Room | undefined
  const api = handler({
    async read() {
      return structuredClone(room)
    },
    async save(data, rev) {
      if (rev !== (room?.rev || 0)) return false
      room = structuredClone(data)
      return true
    },
  })
  const base = {
    demo: 'a'.repeat(24),
    key: 'Bearer ' + 'a'.repeat(64),
    path: '/api/board',
    method: 'GET',
    body: '',
  }
  await api(base)
  const req = {
    ...base,
    method: 'POST',
    body: JSON.stringify({ rev: 1, id: randomUUID(), action: claim }),
  }
  const results = await Promise.all([api(req), api({ ...req, key: 'Bearer ' + 'b'.repeat(64) })])
  assert.deepEqual(
    results.map((r) => r.status),
    [200, 409],
  )
  assert.equal((await api(req)).status, 200)
  assert.equal(room?.runs.length, 1)
})

test('a partner message before the next poll does not block code issue or allow a stale handoff', async () => {
  let room: Room | undefined
  const api = handler({
    async read() { return structuredClone(room) },
    async save(next, previous) {
      if (previous !== (room?.rev || 0)) return false
      room = structuredClone(next)
      return true
    },
  })
  const base = {
    demo: 'd'.repeat(24), key: 'Bearer ' + 'c'.repeat(64),
    path: '/api/board', method: 'GET', body: '',
  }
  await api(base)
  const submit = (action: Action, rev: number) => api({
    ...base, method: 'POST', body: JSON.stringify({ rev, id: randomUUID(), action }),
  })
  assert.equal((await submit(claim, 1)).status, 200)
  const run = room!.runs[0].id
  const post = 'sample-0'
  const lastSeen = room!.rev
  assert.equal((await submit({ type: 'message', run, post, body: 'At the gate' }, lastSeen)).status, 200)
  assert.equal((await submit({ type: 'issue', run, post }, lastSeen)).status, 200)
  const code = room!.runs[0].code!.value
  assert.equal((await submit({ type: 'verify', run, post, code }, lastSeen)).status, 200)
  assert.ok((await submit({ type: 'issue', run, post }, lastSeen)).status >= 400)
  assert.equal(room!.runs[0].code, undefined)
})
