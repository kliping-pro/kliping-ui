// Uji regresi visual atas situs hasil build: potret tiap halaman, bandingkan
// dengan potret baseline piksel per piksel.
//
//   npm run check:visual -- --update            potret jadi baseline
//   npm run check:visual                        bandingkan dengan baseline
//   npm run check:visual -- --blocks            ditambah pratinjau seluruh block (/view/*)
//   npm run check:visual -- --all               semuanya: contoh, block, variant, chart, template, halaman situs
//                                               di mode terang & gelap, lebar 390 & 1440px (± 5.000 potret)
//   npm run check:visual -- --all --only table  hanya yang namanya memuat salah satunya
//   … --modes light,dark --widths 390,1440      pilih mode dan lebar sendiri
//
// Butuh `npm run docs:build` lebih dulu (membaca docs/.vitepress/dist).
//
// Baseline TIDAK di-commit. Render huruf berbeda antar mesin (versi FreeType,
// font sistem), jadi potret dari laptop tidak sebanding dengan potret dari CI —
// baseline yang di-commit akan gagal di mana-mana kecuali di mesin pembuatnya.
// Yang dibandingkan selalu dua build di mesin yang sama:
//
//   lokal  build `main` → `--update`, lalu build branch Anda → bandingkan
//   CI     job `visual` membangun base branch PR → baseline, lalu PR-nya →
//          bandingkan; gambar perbedaannya diunggah sebagai artifact.
//
// Supaya dua build yang sama menghasilkan piksel yang sama: animasi & transisi
// dimatikan, waktu dibekukan, Math.random diberi benih tetap, gambar luar
// diblokir, dan caret disembunyikan.
//
// Hasil: docs/.vitepress/cache/visual/{baseline,current,diff}/ dan report.json.

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'
import { chromiumPath, serveDist } from './serve-dist.mjs'

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
// VISUAL_DIST: potret build lain (CI memotret build base branch dengan skrip
// dari PR — base branch belum tentu punya skrip ini).
const DIST = process.env.VISUAL_DIST ? path.resolve(process.env.VISUAL_DIST) : path.join(ROOT, 'docs/.vitepress/dist')
const OUT = path.join(ROOT, 'docs/.vitepress/cache/visual')
const argv = process.argv.slice(2)
const args = new Set(argv)
const only = argv.includes('--only') ? argv[argv.indexOf('--only') + 1].split(',') : null
const update = args.has('--update')
const all = args.has('--all')
const listOf = (flag, fallback) => argv.includes(flag) ? argv[argv.indexOf(flag) + 1].split(',') : fallback
const modes = listOf('--modes', all ? ['light', 'dark'] : ['light'])
const widths = listOf('--widths', all ? ['390', '1440'] : ['1280']).map(Number)
// Waktu yang dilihat halaman saat dipotret.
const START = new Date('2026-01-15T10:00:00Z').getTime()
// Halaman dipotret beberapa sekaligus; tiap halaman punya tab sendiri.
const CONCURRENCY = Number(process.env.VISUAL_CONCURRENCY ?? 6)

// Selisih per kanal di bawah ini dianggap sama (anti-aliasing, pembulatan
// warna). Halaman gagal bila piksel yang berbeda melebihi rasio ini.
const CHANNEL_TOLERANCE = 24
const MAX_DIFF_RATIO = 0.001

// Pratinjau yang memang berubah tiap saat lewat timer, bukan animasi CSS —
// membekukan waktu dan acak tidak cukup. Dilewati, dengan alasannya.
const VOLATILE = {
  'component-animated-grid-pattern': 'squares move on a setInterval timer',
}

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('✘ docs/.vitepress/dist is missing: run `npm run docs:build` first.')
  process.exit(1)
}

const htmlIn = dir => fs.existsSync(path.join(DIST, dir))
  ? fs.readdirSync(path.join(DIST, dir)).filter(f => f.endsWith('.html')).map(f => f.replace(/\.html$/, '')).sort()
  : []
const pageName = url => `page${url === '/' ? '-home' : url.replace(/\/$/, '').replaceAll('/', '-')}`

/**
 * { name, url, selector, every } — selector: bagian yang dipotret (null =
 * viewport); every: potret semua yang cocok, bukan yang pertama saja.
 */
const subjects = []
const SITE_PAGES = ['/', '/introduction', '/components', '/blocks', '/builder', '/cli', '/hooks/use-counter']
const MORE_PAGES = [
  '/components/button',
  '/blocks/hero-01',
  '/blocks/hero',
  '/variants',
  '/variants/table',
  '/charts',
  '/charts/bar',
  '/templates',
  '/templates/homeguardian',
  '/examples',
  '/hooks',
  '/builder/dashboard',
  '/builder/block',
  '/colors',
  '/typeset',
  '/theming',
  '/installation',
  '/changelog',
  '/saved',
  '/explore',
  '/directory',
  '/registry',
  '/learn/sql/',
  '/learn/sql/join',
  '/learn/sql/flashcards',
  '/learn/sql/drill',
  '/404',
]
for (const url of all ? [...SITE_PAGES, ...MORE_PAGES] : SITE_PAGES)
  subjects.push({ name: pageName(url), url, selector: null })
for (const name of htmlIn('components'))
  subjects.push({ name: `component-${name}`, url: `/components/${name}`, selector: '.preview:visible', every: all })
if (all || args.has('--blocks')) {
  for (const name of htmlIn('view'))
    subjects.push({ name: `block-${name}`, url: `/view/${name}`, selector: null })
}
if (all) {
  for (const kind of ['variants', 'charts', 'components', 'hooks']) {
    for (const name of htmlIn(`view/${kind}`))
      subjects.push({ name: `${kind.replace(/s$/, '')}-view-${name}`, url: `/view/${kind}/${name}`, selector: null })
  }
  for (const name of htmlIn('templates').filter(n => fs.existsSync(path.join(DIST, 'templates', n, 'preview.html'))))
    subjects.push({ name: `template-${name}`, url: `/templates/${name}/preview`, selector: null, fullPage: true })
}
const targets = widths.flatMap(width => modes.flatMap(mode => subjects.map(s => ({
  ...s,
  base: s.name,
  name: `${s.name}${mode === 'dark' ? '-dark' : ''}${width === 1280 ? '' : `@${width}`}`,
  mode,
  width,
}))))
if (!all && !argv.includes('--modes')) {
  for (const url of ['/', '/components/button'])
    targets.push({ name: `${pageName(url)}-dark`, base: pageName(url), url, selector: null, mode: 'dark', width: widths[0] })
}
const selected = (only ? targets.filter(t => only.some(o => t.name.includes(o))) : targets).filter(t => !VOLATILE[t.base])
const volatile = targets.filter(t => VOLATILE[t.base] && (!only || only.some(o => t.name.includes(o))))

const server = await serveDist(DIST)
const base = server.url

const browser = await chromium.launch({ executablePath: chromiumPath() })

/** Konteks peramban yang deterministik: waktu beku, acak berbenih, tanpa gerak. */
async function newContext(dark, width) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce' })
  await context.route(url => !url.href.startsWith(base), route => route.abort())
  // Jam palsu: Date, timer, dan requestAnimationFrame hanya maju lewat runFor()
  // di capture(), jadi isi yang bergerak lewat timer berhenti di titik yang sama.
  await context.clock.install({ time: START })
  await context.clock.pauseAt(START + 1000)
  await context.addInitScript((isDark) => {
    let seed = 42
    Math.random = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    try { localStorage.setItem('vitepress-theme-appearance', isDark ? 'dark' : 'light') } catch {}
  }, !!dark)
  return context
}

const FREEZE_CSS = `*, *::before, *::after {
  animation-duration: 0s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important;
  transition: none !important; caret-color: transparent !important; scroll-behavior: auto !important;
}`

// `--update --only x` hanya menimpa potret x; baseline lainnya tetap.
for (const dir of update ? (only ? [] : ['baseline']) : ['current', 'diff'])
  fs.rmSync(path.join(OUT, dir), { recursive: true, force: true })
for (const dir of ['baseline', 'current', 'diff'])
  fs.mkdirSync(path.join(OUT, dir), { recursive: true })

const report = []
let done = 0

// Satu konteks per potret, bukan satu untuk semua: situs mengingat halaman yang
// pernah dibuka di localStorage (deretan tab), jadi konteks bersama membuat isi
// potret bergantung pada urutan muat.
async function capture(t) {
  const context = await newContext(t.mode === 'dark', t.width)
  const page = await context.newPage()
  const shot = name => path.join(OUT, update ? 'baseline' : 'current', `${name}.png`)
  const status = update ? 'baseline' : 'captured'
  try {
    await page.goto(base + t.url, { waitUntil: 'load', timeout: 30000 })
    await page.addStyleTag({ content: FREEZE_CSS })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(400)
    await page.clock.runFor(1000)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(100)
    if (!t.selector) {
      await page.screenshot({ path: shot(t.name), animations: 'disabled', caret: 'hide', fullPage: !!t.fullPage })
      report.push({ name: t.name, status })
    }
    else {
      const count = await page.locator(t.selector).count()
      if (!count)
        report.push({ name: t.name, status: 'skipped', reason: 'no preview' })
      for (let i = 0; i < (t.every ? count : Math.min(count, 1)); i++) {
        const name = i ? t.name.replace(t.base, `${t.base}-${i + 1}`) : t.name
        await page.locator(t.selector).nth(i).screenshot({ path: shot(name), animations: 'disabled', caret: 'hide' })
        report.push({ name, status })
      }
    }
  }
  catch (error) {
    report.push({ name: t.name, status: 'error', reason: String(error).split('\n')[0] })
  }
  await context.close()
  if (++done % 100 === 0)
    console.log(`  ${done}/${selected.length}`)
}
const queue = [...selected]
await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  while (queue.length)
    await capture(queue.shift())
}))
report.sort((a, b) => a.name < b.name ? -1 : 1)
await browser.close()
server.close()

if (update) {
  const ok = report.filter(r => r.status === 'baseline').length
  console.log(`✔ baseline: ${ok} screenshots in ${path.relative(ROOT, path.join(OUT, 'baseline'))}`)
  const errors = report.filter(r => r.status === 'error')
  for (const e of errors)
    console.log(`  ✘ ${e.name}: ${e.reason}`)
  process.exit(errors.length ? 1 : 0)
}

/** Bandingkan dua PNG; tulis gambar beda (piksel berbeda merah di atas versi pudar). */
function compare(a, b, diffFile) {
  const imgA = PNG.sync.read(fs.readFileSync(a))
  const imgB = PNG.sync.read(fs.readFileSync(b))
  if (imgA.width !== imgB.width || imgA.height !== imgB.height)
    return { ratio: 1, reason: `size ${imgA.width}×${imgA.height} → ${imgB.width}×${imgB.height}` }
  const diff = new PNG({ width: imgA.width, height: imgA.height })
  let changed = 0
  for (let i = 0; i < imgA.data.length; i += 4) {
    const d = Math.max(Math.abs(imgA.data[i] - imgB.data[i]), Math.abs(imgA.data[i + 1] - imgB.data[i + 1]), Math.abs(imgA.data[i + 2] - imgB.data[i + 2]))
    if (d > CHANNEL_TOLERANCE) {
      changed++
      diff.data.set([255, 0, 0, 255], i)
    }
    else {
      const gray = Math.round((imgB.data[i] + imgB.data[i + 1] + imgB.data[i + 2]) / 3)
      diff.data.set([gray, gray, gray, 60], i)
    }
  }
  const ratio = changed / (imgA.width * imgA.height)
  if (ratio > MAX_DIFF_RATIO)
    fs.writeFileSync(diffFile, PNG.sync.write(diff))
  return { ratio }
}

const failed = []
const missing = []
for (const r of report.filter(r => r.status === 'captured')) {
  const baseline = path.join(OUT, 'baseline', `${r.name}.png`)
  if (!fs.existsSync(baseline)) {
    missing.push(r.name)
    r.status = 'new'
    continue
  }
  const result = compare(baseline, path.join(OUT, 'current', `${r.name}.png`), path.join(OUT, 'diff', `${r.name}.png`))
  r.ratio = Number(result.ratio.toFixed(5))
  r.status = result.ratio > MAX_DIFF_RATIO ? 'changed' : 'same'
  if (result.reason)
    r.reason = result.reason
  if (r.status === 'changed')
    failed.push(r)
}
fs.writeFileSync(path.join(OUT, 'report.json'), `${JSON.stringify(report, null, 2)}\n`)

const errors = report.filter(r => r.status === 'error')
const same = report.filter(r => r.status === 'same').length
console.log(`\nvisual: ${selected.length} targets — ${same} unchanged, ${failed.length} changed, ${missing.length} new, ${errors.length} errors`)
for (const t of volatile)
  console.log(`  skipped ${t.name}: ${VOLATILE[t.name]}`)
for (const r of failed)
  console.log(`  ✘ ${r.name}: ${(r.ratio * 100).toFixed(2)}% pixels${r.reason ? ` (${r.reason})` : ''}`)
for (const e of errors)
  console.log(`  ✘ ${e.name}: ${e.reason}`)
if (missing.length)
  console.log(`  new (no baseline): ${missing.slice(0, 10).join(', ')}${missing.length > 10 ? ', …' : ''}`)
if (failed.length)
  console.log(`  diff images: ${path.relative(ROOT, path.join(OUT, 'diff'))} — red = changed pixels`)
process.exit(failed.length || errors.length ? 1 : 0)
