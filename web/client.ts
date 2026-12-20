import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Action, Board } from '../shared/model'
export function random(n = 16) {
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('')
}
const newKey = localStorage.getItem('raahat.device') || random(32)
localStorage.setItem('raahat.device', newKey)
const url = new URL(location.href)
export const demo = url.searchParams.get('board') !== 'community'
let room = url.searchParams.get('demo') || localStorage.getItem('raahat.demo') || random(12)
if (!/^[a-f0-9]{24}$/.test(room)) room = random(12)
if (demo) localStorage.setItem('raahat.demo', room)
export function boardLink(mode: 'demo' | 'community' | 'reset') {
  return (
    location.origin +
    location.pathname +
    (mode === 'community' ? '?board=community' : '?demo=' + (mode === 'reset' ? random(12) : room))
  )
}
export async function request<T>(path: string, data?: unknown): Promise<T> {
  const api =
    document.querySelector<HTMLMetaElement>('meta[name="raahat-api"]')?.content ||
    import.meta.env.VITE_API_URL ||
    ''
  const r = await fetch(api.replace(/\/$/, '') + '/api/' + path, {
    method: data ? 'POST' : 'GET',
    headers: {
      authorization: 'Bearer ' + newKey,
      ...(demo ? { 'x-demo': room } : {}),
      ...(data ? { 'content-type': 'application/json' } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  })
  const res = await r.json()
  if (!r.ok) throw new Error(res.error || 'Could not complete that action.')
  return res
}
export function useBoard() {
  const qc = useQueryClient()
  const q = useQuery({
    queryKey: ['board'],
    queryFn: async () => {
      const b = await request<Board>('board')
      const old = qc.getQueryData<Board>(['board'])
      return old && old.rev > b.rev ? old : b
    },
    retry: 1,
    refetchInterval: 3000,
  })
  const mutation = useMutation({
    mutationFn: async (action: Action) => {
      const rev = q.data!.rev
      const args = { action, rev, id: random() }
      try {
        return await request<Board>('board', args)
      } catch (err) {
        if (err instanceof TypeError) return request<Board>('board', args)
        throw err
      }
    },
    onSuccess: (data) => {
      qc.setQueryData<Board>(['board'], (old) => (!old || old.rev <= data.rev ? data : old))
    },
    onError: () => {
      void q.refetch()
    },
  })
  return { q, mutation }
}
export async function photo(file: File) {
  const img = await createImageBitmap(file)
  const scale = Math.min(1, 850 / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = img.width * scale
  c.height = img.height * scale
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  img.close()
  return request<{ item: string | null; size: string | null }>('photo', {
    jpeg: c.toDataURL('image/jpeg', 0.75).split(',')[1],
  })
}
