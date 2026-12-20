import { DatabaseSync } from 'node:sqlite'
import { createServer } from 'node:http'
import { mkdirSync } from 'node:fs'
import { handler } from './service'
import { createServer as createVite, preview } from 'vite'
mkdirSync('.raahat', { recursive: true })
const db = new DatabaseSync(process.env.RAAHAT_DB || '.raahat/local.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS boards (id TEXT PRIMARY KEY, rev INTEGER, body TEXT)')
const api = handler({
  async read(id) {
    const row = db.prepare('SELECT body FROM boards WHERE id=?').get(id)
    return row ? JSON.parse(String(row.body)) : undefined
  },
  async save(b, prev) {
    const json = JSON.stringify(b)
    return (
      (prev
        ? db.prepare('UPDATE boards SET rev=?,body=? WHERE id=? AND rev=?').run(b.rev, json, b.id, prev)
        : db.prepare('INSERT OR IGNORE INTO boards VALUES(?,?,?)').run(b.id, b.rev, json)
      ).changes === 1
    )
  },
})
const port = Number(process.env.PORT || 5173)
const server = createServer(async (req, res) => {
  if (!req.url?.startsWith('/api/')) return vite.middlewares(req, res)
  try {
    let body = ''
    for await (const chunk of req) {
      body += chunk
      if (body.length > 1200000) {
        res.writeHead(413)
        res.end()
        return
      }
    }
    const result = await api({
      path: req.url.split('?')[0],
      method: req.method || 'GET',
      body,
      key: req.headers.authorization || '',
      demo: String(req.headers['x-demo'] || ''),
    })
    res.writeHead(result.status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
    res.end(JSON.stringify(result.data))
  } catch {
    res.writeHead(500)
    res.end()
  }
})
const vite = process.argv.includes('--production')
  ? await preview({ preview: { port: 0, open: false } })
  : await createVite({ server: { middlewareMode: true, hmr: { server } }, appType: 'spa' })
server.listen(port, process.env.HOST || '127.0.0.1', () =>
  console.log('Raahat · http://127.0.0.1:' + port),
)
