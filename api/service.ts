import { createHash } from 'node:crypto'
import { z } from 'zod'
import { mutation, point, type Route } from '../shared/model'
import { apply, create, ensure, Problem, sweep, view, type Room } from './drive'

export type Store = {
  read: (id: string) => Promise<Room | undefined>
  save: (data: Room, previous: number) => Promise<boolean>
}
export type Extras = {
  route?: (list: { lat: number; lng: number }[]) => Promise<Route>
  photo?: (jpeg: string) => Promise<unknown>
}
export type RequestData = { path: string; method: string; key: string; demo: string; body: string }
const change = z.object({
  rev: z.number().int(),
  id: z.string().regex(/^[a-f0-9-]{20,64}$/),
  action: mutation,
})
const locations = z.array(point).min(2).max(9)
export function handler(store: Store, extras: Extras = {}, cloud = false) {
  return async ({ path, method, key, demo, body }: RequestData) => {
    try {
      if (path === '/api/health') return { status: 200, data: { ok: true, cloud } }
      ensure(/^Bearer [0-9a-f]{64}$/.test(key), 'Missing device key', 401)
      ensure(!demo || /^[a-f0-9]{24}$/.test(demo), 'Bad demo ID')
      const who = createHash('sha256').update(key).digest('hex')
      ensure(body.length <= 1200000, 'Image too large', 413)
      const data = body ? JSON.parse(body) : {}
      if (path === '/api/route' && method === 'POST') {
        ensure(extras.route, 'Road estimates unavailable', 503)
        return { status: 200, data: await extras.route(locations.parse(data.points)) }
      }
      if (path === '/api/photo' && method === 'POST') {
        ensure(extras.photo, 'Use manual entry instead', 503)
        const jpeg = z
          .string()
          .max(1100000)
          .regex(/^\/9j\/[A-Za-z0-9+/]+=*$/)
          .parse(data.jpeg)
        return { status: 200, data: await extras.photo(jpeg) }
      }
      ensure(path === '/api/board' && (method === 'GET' || method === 'POST'), 'Unknown route', 404)
      const id = demo ? 'demo-' + demo : 'community'
      const args = method === 'POST' ? change.parse(data) : null
      for (let i = 0; i < 4; i++) {
        let b = await store.read(id)
        const previous = b?.rev || 0,
          now = Date.now()
        if (!b) b = create(id, !!demo, now)
        let dirty = !previous || sweep(b, now)
        let message
        if (args && !b.actions.includes(who + args.id)) {
          // Partner actions may arrive before the next poll. Validate the current
          // stop, participants and one-time code against the freshly read state.
          const canRebase = ['issue', 'verify', 'message', 'post'].includes(args.action.type)
          ensure(
            canRebase || (args.rev === b.rev && !dirty),
            'The board changed. Refresh and check the latest match.',
            409,
          )
          message = apply(b, args.action, who, now)
          b.actions = [who + args.id, ...b.actions].slice(0, 64)
          dirty = true
        }
        if (dirty) {
          b.rev = previous + 1
          ensure(
            Buffer.byteLength(JSON.stringify(b)) < 365000,
            'This pilot board is full. Try again later.',
            409,
          )
          if (!(await store.save(b, previous))) continue
          if (args)
            console.info(
              JSON.stringify({
                action: args.action.type,
                revision: b.rev,
                result: message ? 'rejected' : 'ok',
              }),
            )
        }
        if (message) throw new Problem(message, 422)
        return {
          status: 200,
          data: { ...view(b, who), cloud, vision: !!extras.photo, routing: !!extras.route },
        }
      }
      throw new Problem('Another volunteer updated this run. Please refresh.', 409)
    } catch (error) {
      if (error instanceof z.ZodError) return { status: 400, data: { error: error.issues[0].message } }
      if (error instanceof SyntaxError) return { status: 400, data: { error: 'Invalid input' } }
      if (error instanceof Problem) return { status: error.status, data: { error: error.message } }
      console.error('API request failed', error instanceof Error ? error.name : 'unknown')
      return { status: 503, data: { error: 'Service unavailable. Please try again.' } }
    }
  }
}
