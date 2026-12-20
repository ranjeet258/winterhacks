import { z } from 'zod'

export const items = ['Jacket', 'Sweater', 'Blanket', 'Winter cap', 'Scarf'] as const
export const sizes = [
  'Adult S',
  'Adult M',
  'Adult L',
  'Adult XL',
  'Child S',
  'Child M',
  'Child L',
  'One size',
] as const
export const sized = (item: string) => ['Jacket', 'Sweater'].includes(item)
export const point = z.object({ lat: z.number().min(-85).max(85), lng: z.number().min(-180).max(180) })
export type Point = z.infer<typeof point>
export const neighborhoods = [
  ['South Extension', 28.568, 77.221],
  ['Lajpat Nagar', 28.566, 77.241],
  ['Siri Fort', 28.55, 77.216],
  ['Defence Colony', 28.575, 77.234],
  ['Hauz Khas', 28.549, 77.204],
  ['Green Park', 28.559, 77.206],
  ['Jangpura', 28.585, 77.243],
  ['Lodhi Colony', 28.586, 77.221],
  ['Nehru Place', 28.549, 77.253],
  ['Malviya Nagar', 28.533, 77.212],
  ['Kalkaji', 28.535, 77.266],
  ['Saket', 28.52, 77.208],
  ['Munirka', 28.555, 77.174],
  ['Okhla', 28.544, 77.278],
  ['Dhaula Kuan', 28.591, 77.158],
  ['Connaught Place', 28.632, 77.219],
  ['Sarojini Nagar', 28.575, 77.199],
  ['Jor Bagh', 28.586, 77.21],
].map(([name, lat, lng]) => ({ name: String(name), lat: +lat, lng: +lng }))
export const coarse = (p: Point) => ({
  lat: Math.round(p.lat * 100) / 100,
  lng: Math.round(p.lng * 100) / 100,
})
export function km(a: Point, b: Point) {
  const d = Math.PI / 180,
    v =
      Math.sin(((a.lat - b.lat) * d) / 2) ** 2 +
      Math.cos(a.lat * d) * Math.cos(b.lat * d) * Math.sin(((a.lng - b.lng) * d) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(Math.min(1, v)))
}
export const unit = (n: number, item: string) => n + ' ' + item.toLowerCase() + (n === 1 ? '' : 's')
export const dist = (x: number) => (x < 0.1 ? '< 0.1 km' : x.toFixed(1) + ' km')
const quantity = z.number().int().min(1).max(50)
export const radiusSchema = z.union([z.literal(5), z.literal(10)])
export const postInput = z
  .object({
    kind: z.enum(['offer', 'street', 'ngo']),
    item: z.enum(items),
    size: z.enum(sizes),
    qty: quantity,
    location: point,
    area: z
      .string()
      .trim()
      .min(2)
      .max(40)
      .regex(/^[\p{L}\p{M} .’'-]+$/u, 'Use a neighborhood name only'),
    urgent: z.boolean(),
    hours: z.union([z.literal(2), z.literal(6), z.literal(24), z.literal(48)]),
    name: z.string().trim().min(2).max(55),
    meeting: z.string().trim().min(4).max(180),
    confirmed: z.literal(true),
  })
  .refine((p) => sized(p.item) === (p.size !== 'One size'), 'Check clothing size')
export type Input = z.infer<typeof postInput>
const id = z.string().min(1).max(50)
export const mutation = z.discriminatedUnion('type', [
  z.object({ type: z.literal('post'), data: postInput }),
  z.object({
    type: z.literal('claim'),
    offer: id,
    center: point,
    radius: radiusSchema,
    name: z.string().trim().min(2).max(55),
    capacity: quantity,
    minutes: z.number().int().min(5).max(240),
    end: point.optional(),
  }),
  z.object({ type: z.literal('edit'), post: id, qty: z.number().int().min(0).max(50) }),
  z.object({ type: z.literal('release'), run: id }),
  z.object({ type: z.literal('ack'), run: id }),
  z.object({ type: z.literal('issue'), run: id, post: id }),
  z.object({ type: z.literal('verify'), run: id, post: id, code: z.string().regex(/^\d{6}$/) }),
  z.object({ type: z.literal('message'), run: id, post: id, body: z.string().trim().min(1).max(180) }),
])
export type Action = z.infer<typeof mutation>
export type Post = Omit<Input, 'meeting' | 'name' | 'confirmed' | 'hours'> & {
  id: string
  created: number
  until: number
  mine: boolean
  received: number
  reserved: number
  active: boolean
}
export type Stop = { post: string; qty: number; at?: number }
export type Run = {
  id: string
  offer: string
  mine: boolean
  rider: string
  picked: number
  created: number
  completed: number
  ack: boolean
  stops: Stop[]
  receipts: Stop[]
  updates: string[]
  code?: { post: string; value: string; until: number }
  messages: { post: string; body: string; fromRider: boolean; at: number }[]
  contacts: Record<string, string>
}
export type Certificate = {
  id: string
  name: string
  role: 'Donor' | 'Volunteer' | 'NGO' | 'Outreach'
  qty: number
  item: string
  at: number
  count: number
}
export type Board = {
  posts: Post[]
  runs: Run[]
  certificates: Certificate[]
  rev: number
  demo: boolean
  cloud: boolean
  vision: boolean
  routing: boolean
  confirmed: number
}
export type Plan = { stops: Stop[]; remaining: number; distance: number }
export const free = (p: Post) => Math.max(0, p.qty - p.received - p.reserved)
export const delivered = (r: Run) => r.receipts.reduce((sum, s) => sum + s.qty, 0)
export function plan(
  posts: Post[],
  offer: Post,
  center: Point,
  radius: number,
  start: Point = offer.location,
  qty = offer.qty,
  exclude: string[] = [],
  now = Date.now(),
): Plan {
  const stops: Stop[] = []
  let remaining = qty,
    cursor = start,
    distance = 0
  const candidates = posts.filter(
    (p) =>
      !p.mine &&
      p.kind !== 'offer' &&
      p.active &&
      free(p) > 0 &&
      p.item === offer.item &&
      p.size === offer.size &&
      p.until > now &&
      km(center, p.location) <= radius &&
      !exclude.includes(p.id),
  )
  while (remaining > 0 && candidates.length && stops.length < 5) {
    candidates.sort(
      (a, b) =>
        Number(b.urgent) - Number(a.urgent) ||
        km(cursor, a.location) - km(cursor, b.location) ||
        a.until - b.until ||
        a.id.localeCompare(b.id),
    )
    const n = candidates.shift()!,
      take = Math.min(remaining, free(n))
    stops.push({ post: n.id, qty: take })
    remaining -= take
    distance += km(cursor, n.location)
    cursor = n.location
  }
  return { stops, remaining, distance }
}
export type Route = { points: number[][]; minutes: number; extra: number; distance: number }
