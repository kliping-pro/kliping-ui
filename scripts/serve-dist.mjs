// Server statis untuk situs hasil build (docs/.vitepress/dist), dipakai pagar
// yang membuka situs di peramban (check:a11y, check:links). Melayani rute
// seperti Cloudflare Pages: `/components` → components.html dulu, baru
// components/index.html; selain itu 404 (tanpa halaman cadangan SPA).

import fs from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import process from 'node:process'

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

/** Menyalakan server di port bebas; `close()` mematikannya. */
export async function serveDist(dist) {
  const server = createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)
    let file = path.join(dist, p)
    if (!file.startsWith(dist))
      return res.writeHead(403).end()
    if (fs.existsSync(`${file}.html`))
      file = `${file}.html`
    else if (fs.existsSync(file) && fs.statSync(file).isDirectory())
      file = path.join(file, 'index.html')
    if (!fs.existsSync(file))
      return res.writeHead(404).end()
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
    fs.createReadStream(file).pipe(res)
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() }
}

/** Chromium Playwright; di sandbox /opt/pw-browsers/chromium (atau CHROMIUM_PATH). */
export const chromiumPath = () =>
  process.env.CHROMIUM_PATH ?? (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined)
