// Memeriksa setiap tautan internal di situs yang sudah dibangun.
//
// Dokumentasi ini hasil konversi dari Nuxt Content, yang menaruh dokumentasinya
// di bawah `/docs/`. Kliping tidak. Artinya setiap tautan silang antar halaman
// sempat salah alamat, dan tautan mati tidak pernah membuat build gagal — ia
// hanya diam sampai ada yang mengkliknya. Skrip ini yang membuatnya bersuara.
//
// Dua fase:
//
// 1. Statis — HTML hasil render server setiap halaman: jalurnya ada, jangkarnya
//    (#bagian) benar-benar ada di halaman tujuan (memindahkan heading tidak
//    merusak tautan, cuma membuatnya mendarat di puncak halaman), dan salinan
//    `/raw/` untuk tombol "Copy page" lengkap.
// 2. Peramban (UI-6/UI-7) — tautan yang baru muncul setelah halaman terpasang
//    atau setelah sesuatu dibuka: mega menu, menu HP, pohon dokumentasi di HP,
//    Saved (dari localStorage), Explore, bilah tab, hasil pencarian. Desktop
//    1280 px dan HP 390 px. Dulu tiga tautan demo navigation-menu mati tanpa
//    terdeteksi karena hanya muncul di menu yang terlipat.
//
// Gagal bila: halaman/berkas tujuan tidak ada (404 di Cloudflare), jangkar tidak
// ada, atau halaman situs membuka HALAMAN SITUS lain di tab baru — tab Kliping
// ada di workspace sendiri (KLIPING-ROADMAP-UI.md › UI-7). Membuka pratinjau
// kanvas (`/view/*`, template layar penuh — halaman tanpa header situs) di tab
// baru boleh: itu tombol "Open in new tab" yang disengaja. Isi kanvas block
// sendiri adalah konten demo, jadi aturan tab baru tidak berlaku di sana.
//
//   npm run check:links                 kedua fase
//   npm run check:links -- --static     fase statis saja (tanpa peramban)

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { isRawSource } from '../docs/.vitepress/raw-markdown.mjs'
import { chromiumPath, serveDist } from './serve-dist.mjs'

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
const DIST_DIR = path.join(ROOT, 'docs/.vitepress/dist')
const args = new Set(process.argv.slice(2))

function listFiles(dir, base = dir) {
  const result = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    // Melewati yang berawalan titik: di dalam docs/ itu berarti .vitepress,
    // yang memuat hasil build dan cache-nya sendiri — ribuan berkas yang cuma
    // akan disaring lagi setelahnya.
    if (entry.name.startsWith('.'))
      continue
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory())
      result.push(...listFiles(fullPath, base))
    else result.push(path.relative(base, fullPath).split(path.sep).join('/'))
  }
  return result.sort()
}

/** Rute yang dilayani sebuah berkas HTML, mengikuti `cleanUrls: true`. */
function routeOf(file) {
  const withoutHtml = file.replace(/\.html$/, '')
  if (withoutHtml === 'index')
    return '/'
  if (withoutHtml.endsWith('/index'))
    return `/${withoutHtml.slice(0, -'/index'.length)}`
  return `/${withoutHtml}`
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'' }
/** Atribut HTML apa adanya → teks (`&amp;` di query, `&#39;`, …). */
function decodeEntities(value) {
  return value.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, code) => {
    if (code[0] === '#')
      return String.fromCodePoint(code[1].toLowerCase() === 'x' ? Number.parseInt(code.slice(2), 16) : Number(code.slice(1)))
    return ENTITIES[code.toLowerCase()] ?? whole
  })
}

/**
 * Id yang bisa dijadikan sasaran jangkar.
 *
 * Bukan cuma heading: dialog, tab, dan akordeon juga menaruh id di elemennya,
 * dan sebuah tautan boleh saja menunjuk ke sana.
 */
function idsIn(html) {
  return new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => decodeEntities(m[1])))
}

/** Tautan `<a>` di HTML: `href` dan `target`-nya. */
function linksIn(html) {
  return [...html.matchAll(/<a\b([^>]*)>/g)].flatMap((m) => {
    const href = /\shref="([^"]*)"/.exec(m[1])?.[1]
    if (href === undefined)
      return []
    return [{ href: decodeEntities(href), target: /\starget="([^"]*)"/.exec(m[1])?.[1] ?? '' }]
  })
}

const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i

if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  console.error('✘ docs/.vitepress/dist is missing: run `npm run docs:build` first.')
  process.exit(1)
}

const allFiles = listFiles(DIST_DIR)
const fileSet = new Set(allFiles)
// `code/` bukan halaman: isinya potongan HTML tersorot yang diambil komponen
// lewat fetch, bukan yang dibuka pembaca.
const pages = allFiles.filter(b => b.endsWith('.html') && !b.startsWith('code/'))

// Rute → berkasnya, rute → id di dalamnya, dan apakah halamannya punya kerangka
// situs (header) — halaman tanpa header adalah kanvas pratinjau.
const htmlByFile = new Map()
const routes = new Map()
for (const file of pages) {
  const html = fs.readFileSync(path.join(DIST_DIR, file), 'utf8')
  htmlByFile.set(file, html)
  routes.set(routeOf(file), file)
}
const anchors = new Map([...routes].map(([r, b]) => [r, idsIn(htmlByFile.get(b))]))
const SITE_HEADER = /<header\b[^>]*\sdata-pane-hide/
const isSitePage = file => SITE_HEADER.test(htmlByFile.get(file) ?? '')

/** Berkas yang benar-benar dilayani untuk sebuah jalur, atau null. */
function resolveTarget(linkPath) {
  const trimmed = linkPath.replace(/\/$/, '') || '/'
  if (routes.has(trimmed))
    return routes.get(trimmed)
  const relPath = decodeURIComponent(linkPath.replace(/^\//, ''))
  if (fileSet.has(relPath))
    return relPath
  if (fileSet.has(`${relPath}.html`))
    return `${relPath}.html`
  return null
}

/**
 * Masalah sebuah tautan, atau null. `fromSite` = halaman asalnya punya kerangka
 * situs (aturan tab baru hanya berlaku di sana).
 */
function problemOf(fromRoute, href, target, fromSite) {
  if (!href || EXTERNAL.test(href))
    return null
  const [beforeHash, fragment] = href.split('#')
  // Query tidak ikut menentukan halaman (`?from=saved`, `?view=code`, …).
  const rawPath = beforeHash.split('?')[0]

  // Tautan yang cuma jangkar (atau cuma query) menunjuk ke halamannya sendiri.
  if (!rawPath) {
    if (fragment && !anchors.get(fromRoute)?.has(decodeURIComponent(fragment)))
      return 'anchor not found on this page'
    return null
  }

  const linkPath = rawPath.startsWith('/')
    ? rawPath
    : path.posix.resolve(path.posix.dirname(fromRoute), rawPath)

  const file = resolveTarget(linkPath)
  if (!file)
    return 'page not found'

  if (fragment && file.endsWith('.html')) {
    const toRoute = routeOf(file)
    if (!anchors.get(toRoute)?.has(decodeURIComponent(fragment)))
      return `anchor not found on ${toRoute}`
  }

  if (fromSite && target === '_blank' && file.endsWith('.html') && isSitePage(file))
    return 'opens a site page in a new browser tab (use the workspace tab; new tabs are for previews)'
  return null
}

// ── Fase 1: statis ─────────────────────────────────────────────────────────
const problems = []
let staticLinks = 0
for (const file of pages) {
  const fromRoute = routeOf(file)
  const fromSite = isSitePage(file)
  for (const { href, target } of linksIn(htmlByFile.get(file))) {
    if (!href || EXTERNAL.test(href))
      continue
    staticLinks++
    const reason = problemOf(fromRoute, href, target, fromSite)
    if (reason)
      problems.push({ from: fromRoute, href, reason })
  }
}

// Tombol "Copy Markdown" mengambil markdown mentah lewat fetch, jadi tautannya
// tidak pernah muncul sebagai href di HTML. Yang dibandingkan pohon sumbernya:
// komponennya menyebut berkas lewat `page.filePath`, dan hook penyalin memakai
// jalur relatif yang sama.
const SOURCE_DIR = path.join(ROOT, 'docs')
const missingRaw = listFiles(SOURCE_DIR)
  .filter(b => isRawSource(b) && !fileSet.has(`raw/${b}`))

// ── Fase 2: peramban ───────────────────────────────────────────────────────
let browserLinks = 0
let browserStates = 0
if (!args.has('--static')) {
  const { chromium } = await import('playwright')
  const server = await serveDist(DIST_DIR)
  const browser = await chromium.launch({ executablePath: chromiumPath() })
  const seen = new Set()

  /** Mengumpulkan tautan yang ada di DOM sekarang (termasuk portal menu/dialog). */
  async function collect(page, state) {
    browserStates++
    const found = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => ({
      href: a.getAttribute('href'),
      target: a.getAttribute('target') ?? '',
    })))
    const fromRoute = new URL(page.url()).pathname.replace(/\.html$/, '').replace(/(.)\/$/, '$1') || '/'
    for (const { href, target } of found) {
      if (!href || EXTERNAL.test(href))
        continue
      browserLinks++
      const key = `${fromRoute}|${href}|${target}`
      if (seen.has(key))
        continue
      seen.add(key)
      const reason = problemOf(fromRoute, href, target, !!routes.get(fromRoute) && isSitePage(routes.get(fromRoute)))
      if (reason)
        problems.push({ from: `${fromRoute} (${state})`, href, reason })
    }
  }

  async function open(page, route) {
    await page.goto(server.url + route, { waitUntil: 'load', timeout: 30000 })
    await page.waitForTimeout(400)
  }

  /** Item tersimpan contoh: satu per jenis halaman item, dua Project. */
  const SAVED = [
    { name: 'button', savedAt: 1, project: 'Landing' },
    { name: 'hero-01', savedAt: 2, project: 'Landing' },
    { name: 'use-boolean', savedAt: 3 },
    { name: 'sidebar-07', savedAt: 4, note: 'nav' },
  ]
  const TABS = {
    tabs: [
      { id: 'a', url: '/components/button', title: 'Button', scrollY: 0 },
      { id: 'b', url: '/hooks/use-boolean', title: 'useBoolean', scrollY: 0 },
      { id: 'c', url: '/blocks/docs/hero-01?view=code', title: 'hero-01', scrollY: 0 },
    ],
    active: 'a',
    closed: [],
  }

  for (const [viewport, label] of [[{ width: 1280, height: 860 }, 'desktop'], [{ width: 390, height: 844 }, 'phone']]) {
    const context = await browser.newContext({ viewport, hasTouch: label === 'phone', isMobile: label === 'phone' })
    // Gambar luar tidak dibutuhkan (dan di sandbox tidak terjangkau).
    await context.route(url => !url.href.startsWith(server.url), route => route.abort())
    await context.addInitScript(({ saved, tabs }) => {
      try {
        localStorage.setItem('kliping:v1:saved', JSON.stringify(saved))
        if (!localStorage.getItem('kliping:v1:workspace-tabs'))
          localStorage.setItem('kliping:v1:workspace-tabs', JSON.stringify(tabs))
      }
      catch {}
    }, { saved: SAVED, tabs: TABS })
    const page = await context.newPage()

    // Halaman yang menggambar tautannya di peramban (atau setelah terpasang).
    for (const route of ['/', '/saved', '/explore', '/explore/pop', '/components', '/blocks', '/variants', '/charts', '/hooks', '/templates', '/builder', '/builder/dashboard', '/builder/block', '/directory', '/components/button', '/hooks/use-boolean', '/blocks/docs/hero-01', '/charts/docs/area-chart']) {
      if (!resolveTarget(route))
        continue
      await open(page, route)
      await collect(page, `${label}`)
    }

    // Explore: beberapa layar berikutnya.
    await open(page, '/explore')
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('ArrowDown')
      await page.waitForTimeout(350)
    }
    await collect(page, `${label}, explore scrolled`)

    // Hasil pencarian situs.
    await open(page, '/components/button')
    await page.keyboard.press('Control+k')
    const input = page.locator('.VPLocalSearchBox input')
    if (await input.count()) {
      for (const query of ['button', 'sidebar', 'hook', 'install']) {
        await input.fill(query)
        await page.waitForTimeout(500)
        await collect(page, `${label}, search "${query}"`)
      }
      await page.keyboard.press('Escape')
    }

    if (label === 'desktop') {
      // Mega menu di header: setiap pemicu dibuka satu per satu — lewat kursor,
      // karena judul Explore sendiri tautan (klik = pindah ke /explore).
      await open(page, '/')
      const triggers = page.locator('header [data-slot="navigation-menu-trigger"]')
      for (let i = 0; i < await triggers.count(); i++) {
        await page.mouse.move(0, 400)
        await triggers.nth(i).hover()
        await page.waitForTimeout(400)
        await collect(page, `${label}, menu ${i + 1}`)
        await page.keyboard.press('Escape')
      }
    }
    else {
      // Menu HP dan pohon dokumentasi (panel samping).
      await open(page, '/')
      const menu = page.locator('header button:has(.sr-only)').first()
      if (await menu.count()) {
        await menu.click()
        await page.waitForTimeout(500)
        await collect(page, `${label}, menu`)
        await page.keyboard.press('Escape')
      }
      for (const route of ['/components/button', '/hooks/use-boolean', '/blocks/docs/hero-01']) {
        await open(page, route)
        const tree = page.getByRole('button', { name: 'Open the documentation tree' })
        if (await tree.count()) {
          await tree.click()
          await page.waitForTimeout(500)
          await collect(page, `${label}, docs tree`)
          await page.keyboard.press('Escape')
        }
      }
    }
    await context.close()
  }
  await browser.close()
  server.close()
}

// ── Laporan ────────────────────────────────────────────────────────────────
const width = 60
console.log(`Pages checked     : ${pages.length}`)
console.log(`Internal links    : ${staticLinks} in server HTML${args.has('--static') ? '' : `, ${browserLinks} in ${browserStates} browser states (desktop + phone)`}`)
console.log('─'.repeat(width))

if (problems.length) {
  const byPage = new Map()
  for (const m of problems) {
    if (!byPage.has(m.from))
      byPage.set(m.from, [])
    byPage.get(m.from).push(m)
  }
  for (const [from, pageProblems] of [...byPage].sort()) {
    console.log(`\n${from}`)
    for (const m of pageProblems)
      console.log(`  ${m.href}  →  ${m.reason}`)
  }
  console.log('─'.repeat(width))
}

if (missingRaw.length) {
  console.log(`\nMarkdown sources not copied to /raw (the "Copy page" button will fail):`)
  for (const r of missingRaw)
    console.log(`  ${r}`)
  console.log('─'.repeat(width))
}

// Cloudflare Pages menolak deploy di atas 20.000 berkas (26 Okt 2026: 20.398 → gagal).
// Gagal di sini, jauh sebelum deploy; peringatan bila sisa ruangnya tinggal sedikit.
const PAGES_FILE_LIMIT = 20000
const tooMany = allFiles.length >= PAGES_FILE_LIMIT
if (tooMany)
  console.log(`\n✘ dist has ${allFiles.length} files — Cloudflare Pages deploys at most ${PAGES_FILE_LIMIT}.`)
else if (allFiles.length > PAGES_FILE_LIMIT * 0.95)
  console.log(`\n⚠ dist has ${allFiles.length} files, close to the Cloudflare Pages limit of ${PAGES_FILE_LIMIT}.`)
else
  console.log(`\nFiles in dist: ${allFiles.length} of ${PAGES_FILE_LIMIT} allowed by Cloudflare Pages.`)

const total = problems.length + missingRaw.length + (tooMany ? 1 : 0)
console.log(total === 0
  ? '✔ No broken internal links.'
  : `✘ ${problems.length} link problems, ${missingRaw.length} sources without a raw copy${tooMany ? ', too many files for Cloudflare Pages' : ''}.`)

process.exit(total === 0 ? 0 : 1)
