// Audit aksesibilitas otomatis (axe-core) atas situs hasil build.
//
//   npm run check:a11y                 halaman inti + semua halaman komponen
//   npm run check:a11y -- --blocks     ditambah pratinjau seluruh block (/view/*)
//   npm run check:a11y -- --all        ditambah block, variant, chart, dan template
//   npm run check:a11y -- --dark       cakupan yang sama di mode gelap (dicatat terpisah)
//   npm run check:a11y -- --only a,b   hanya halaman yang jalurnya memuat salah satu kata itu
//   npm run check:a11y -- --update     tulis ulang baseline dari hasil sekarang
//
// Butuh `npm run docs:build` lebih dulu (membaca docs/.vitepress/dist).
// Peramban: Chromium Playwright; di sandbox pakai /opt/pw-browsers/chromium
// (atau CHROMIUM_PATH).
//
// Gagal hanya bila pelanggaran berdampak `serious` / `critical` BERTAMBAH
// dibanding scripts/a11y-baseline.json (per aturan, jumlah halaman). Pelanggaran
// lama tidak memblokir — baseline-nya diturunkan setiap kali ada yang
// dibereskan (`--update`), jadi angkanya hanya boleh turun (pola "ratchet").
// Baseline dicatat per cakupan: `pages` (kerangka situs + halaman komponen)
// `blocks` (pratinjau /view/*, --blocks), serta `variants`, `charts`, dan
// `templates` (--all). Mode gelap dicatat sebagai `<cakupan>-dark`. `--update`
// menulis ulang cakupan yang diaudit saja.

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import AxeBuilder from '@axe-core/playwright'
import { chromium } from 'playwright'
import { chromiumPath, serveDist } from './serve-dist.mjs'

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
const DIST = path.join(ROOT, 'docs/.vitepress/dist')
const BASELINE = path.join(ROOT, 'scripts/a11y-baseline.json')
const REPORT = path.join(ROOT, `docs/.vitepress/cache/a11y-report${process.argv.includes('--dark') ? '-dark' : ''}.json`)
const args = new Set(process.argv.slice(2))
const BLOCKING = new Set(['serious', 'critical'])

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('✘ docs/.vitepress/dist is missing: run `npm run docs:build` first.')
  process.exit(1)
}

// Halaman yang diaudit: kerangka situs, setiap halaman komponen, dan (opsional)
// pratinjau tiap block — isi yang benar-benar dipasang orang.
const pages = ['/', '/examples', '/introduction', '/installation', '/components', '/blocks', '/builder', '/builder/dashboard', '/builder/block', '/mcp', '/cli', '/saved', '/explore', '/explore/pop', '/explore?section=components', '/learn/sql/', '/learn/sql/join', '/learn/sql/flashcards', '/learn/sql/drill']
for (const f of fs.readdirSync(path.join(DIST, 'components')).filter(f => f.endsWith('.html')).sort())
  pages.push(`/components/${f.replace(/\.html$/, '')}`)
const htmlIn = dir => fs.readdirSync(path.join(DIST, dir)).filter(f => f.endsWith('.html')).map(f => f.replace(/\.html$/, '')).sort()
if (args.has('--all') || args.has('--blocks'))
  pages.push(...htmlIn('view').map(n => `/view/${n}`))
if (args.has('--all')) {
  for (const kind of ['variants', 'charts'])
    pages.push(...htmlIn(`view/${kind}`).map(n => `/view/${kind}/${n}`))
  pages.push(...htmlIn('templates').filter(n => fs.existsSync(path.join(DIST, 'templates', n, 'preview.html'))).map(n => `/templates/${n}/preview`))
}

const onlyIndex = process.argv.indexOf('--only')
if (onlyIndex > 0) {
  // Untuk mengulang yang gagal saja; hasil sebagian tidak boleh menulis baseline.
  if (args.has('--update')) {
    console.error('✘ --only cannot be combined with --update.')
    process.exit(1)
  }
  const words = (process.argv[onlyIndex + 1] ?? '').split(',').filter(Boolean)
  pages.splice(0, pages.length, ...pages.filter(p => words.some(w => p.includes(w))))
}

const server = await serveDist(DIST)
const base = server.url

const browser = await chromium.launch({ executablePath: chromiumPath() })
const dark = args.has('--dark')
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: dark ? 'dark' : 'light' })
await context.addInitScript((mode) => {
  try { localStorage.setItem('vitepress-theme-appearance', mode) } catch {}
}, dark ? 'dark' : 'light')
// Gambar luar (unsplash, randomuser) tidak dibutuhkan untuk audit — dan di
// sandbox tidak terjangkau. Diblokir supaya halaman tidak menunggu.
await context.route(url => !url.href.startsWith(base), route => route.abort())

const suffix = dark ? '-dark' : ''
function scopeOf(p) {
  const kind = p.match(/^\/view\/(variants|charts)\//)?.[1]
    ?? (p.startsWith('/view/') ? 'blocks' : /^\/templates\/[^/]+\/preview$/.test(p) ? 'templates' : 'pages')
  return kind + suffix
}
const byRule = new Map()
const report = []
let done = 0
async function audit(p) {
  const page = await context.newPage()
  try {
    await page.goto(base + p, { waitUntil: 'load', timeout: 30000 })
    await page.waitForTimeout(300)
    // Animasi masuk dilompati ke keadaan akhir: teks yang masih memudar terbaca
    // sebagai kontras rendah, dan hasilnya berubah-ubah tiap kali dijalankan.
    await page.evaluate(() => document.getAnimations()
      .filter(a => Number.isFinite(a.effect?.getComputedTiming().endTime))
      .forEach(a => a.finish()))
    // Kanvas block (`/view/…`) yang tertanam di halaman — pratinjau interaktif di
    // /explore — diaudit di cakupan `blocks`, tidak dihitung dua kali di `pages`.
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .exclude('iframe[src*="/view/"]')
      .analyze()
    for (const v of violations) {
      const entry = byRule.get(v.id) ?? { impact: v.impact, help: v.help, nodes: 0, pages: [] }
      entry.nodes += v.nodes.length
      entry.pages.push(p)
      byRule.set(v.id, entry)
      report.push({ page: p, rule: v.id, impact: v.impact, nodes: v.nodes.slice(0, 5).map(n => ({ target: n.target.join(' '), html: n.html.slice(0, 240), reason: n.any[0]?.message ?? n.all[0]?.message ?? '' })) })
    }
  }
  catch (error) {
    report.push({ page: p, error: String(error).split('\n')[0] })
  }
  await page.close()
  if (++done % 50 === 0)
    console.log(`  ${done}/${pages.length} pages`)
}
// Beberapa halaman sekaligus; tiap halaman punya tab sendiri.
const queue = [...pages]
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length)
    await audit(queue.shift())
}))
await browser.close()
server.close()

fs.mkdirSync(path.dirname(REPORT), { recursive: true })
fs.writeFileSync(REPORT, `${JSON.stringify(report, null, 2)}\n`)

const audited = [...new Set(pages.map(scopeOf))]
/** Jumlah halaman per aturan serious/critical, satu cakupan. */
const countsOf = scope => Object.fromEntries([...byRule]
  .filter(([, v]) => BLOCKING.has(v.impact))
  .map(([k, v]) => [k, v.pages.filter(p => scopeOf(p) === scope).length])
  .filter(([, n]) => n > 0)
  .sort())
const current = Object.fromEntries(audited.map(scope => [scope, countsOf(scope)]))

console.log(`\naxe: ${pages.length} pages, ${byRule.size} rules violated`)
for (const [id, v] of [...byRule].sort((a, b) => b[1].pages.length - a[1].pages.length))
  console.log(`  ${(v.impact ?? '').padEnd(8)} ${id.padEnd(28)} ${String(v.pages.length).padStart(4)} pages  ${v.help}`)
const errors = report.filter(r => r.error)
// Halaman yang gagal dibuka berarti tidak diperiksa — bukan berarti lolos.
if (errors.length) {
  console.error(`✘ ${errors.length} pages failed to load, so they were not audited (see ${path.relative(ROOT, REPORT)}).`)
  process.exit(1)
}

const stored = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf-8')) : {}
const baseline = Object.fromEntries([...new Set([...Object.keys(stored), ...audited])].map(scope => [scope, stored[scope] ?? {}]))

if (args.has('--update')) {
  fs.writeFileSync(BASELINE, `${JSON.stringify({ ...baseline, ...current }, null, 2)}\n`)
  console.log(`✔ baseline written (${audited.join(', ')}): ${path.relative(ROOT, BASELINE)}`)
  process.exit(0)
}

let failed = false
for (const scope of audited) {
  const worse = Object.entries(current[scope]).filter(([id, n]) => n > (baseline[scope][id] ?? 0))
  if (worse.length) {
    failed = true
    console.error(`✘ ${scope}: new serious/critical accessibility problems (pages per rule, baseline in scripts/a11y-baseline.json):`)
    for (const [id, n] of worse)
      console.error(`  ${id}: ${baseline[scope][id] ?? 0} → ${n}  (${byRule.get(id).pages.filter(p => scopeOf(p) === scope).slice(0, 5).join(', ')}…)`)
  }
  const better = Object.entries(baseline[scope]).filter(([id, n]) => (current[scope][id] ?? 0) < n)
  if (better.length)
    console.log(`↓ ${scope}: fewer problems than the baseline (${better.map(([id]) => id).join(', ')}): run with --update to lower it.`)
}
if (failed)
  process.exit(1)
console.log('✔ no new serious/critical accessibility problems.')
