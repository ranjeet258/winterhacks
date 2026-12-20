import { zipSync } from 'fflate'
import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
const files = {}
for (const f of readdirSync('dist', { recursive: true })) {
  const path = join('dist', f)
  if (statSync(path).isFile()) files[f.replaceAll('\\', '/')] = readFileSync(path)
}
if (!files['index.html']) throw Error('Build the site first')
mkdirSync('.artifacts', { recursive: true })
const api = process.argv[2]
if (api) {
  if (!/^https:\/\/[a-z0-9.-]+\/?$/i.test(api))
    throw Error('Pass the HTTPS ApiUrl stack output without /api or an extra path')
  const page = files['index.html'].toString('utf8')
  const updated = page.replace(
    /<meta name="raahat-api" content=""\s*\/?>/,
    '<meta name="raahat-api" content="' + api.replace(/\/$/, '') + '">',
  )
  if (page === updated) throw Error('Missing config tag. Run npm run build first.')
  files['index.html'] = Buffer.from(updated)
}
writeFileSync(
  '.artifacts/raahat-start.zip',
  zipSync({
    'index.html': Buffer.from(
      '<!doctype html><title>Raahat</title><h1>Raahat</h1><p>Community winter drive. Setup in progress.</p>',
    ),
  }),
)
writeFileSync('.artifacts/raahat-web.zip', zipSync(files))
console.log(
  'Ready: .artifacts/raahat-start.zip and .artifacts/raahat-web.zip. ' +
    (api
      ? 'API ' + api
      : 'No runtime endpoint. Use the start ZIP for initial Amplify setup, then package with ApiUrl.'),
)
