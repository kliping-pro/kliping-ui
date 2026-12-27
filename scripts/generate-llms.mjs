// Menyusun docs/public/llms.txt — katalog Kliping untuk agen AI.
//
// llms.txt adalah kebiasaan yang sedang umum: satu berkas teks di akar situs
// yang dibaca agen (Claude, ChatGPT, Cursor, …) sebelum menulis kode. Isinya
// cara memasang dan seluruh item registry — nama, keterangan Inggris, tautan
// JSON-nya — dikelompokkan seperti katalog situs: komponen, block per
// kategori, varian per komponen, chart, hook, lib.
//
// Berkas statis: disajikan CDN, tanpa server, tanpa biaya per permintaan.
// Sumbernya registry.json, jadi tidak pernah tertinggal dari registry.
// Halaman agen per komponen (`llms/components/`) memuat Usage + Examples
// (kode demo teruji, impor jalur project pemakai), plus dokumen agen tulisan
// tangan dari scripts/llms-docs/ (rules, guides, recipes — D0/D1).
// Dijalankan lewat `predocs:build`; hasilnya tidak di-commit (.gitignore).

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { formatCode } from './format-code.mjs'
import { changeLines } from './item-changes.mjs'
import { PAGE_CONTRACT } from './llms-contract.mjs'
import { rewriteProjectImports } from './project-imports.mjs'

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
const SITE = 'https://kliping.pro'
const OUTPUT = path.join(ROOT, 'docs/public/llms.txt')
const API_DIR = path.join(ROOT, 'docs/components/_api')
const COMPONENT_DOCS = path.join(ROOT, 'docs/public/llms/components')
const USAGE_EN = path.join(ROOT, 'docs/.vitepress/cache/usage-docs-en')
const HOOK_EN = path.join(ROOT, 'docs/.vitepress/cache/hook-docs-en')
const LLMS_DIR = path.join(ROOT, 'docs/public/llms')

const { items } = JSON.parse(fs.readFileSync(path.join(ROOT, 'registry.json'), 'utf-8'))
const componentKeyboard = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/registry/component-keyboard.json'), 'utf-8'))
const TOKEN_NOTES = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/registry/theme-tokens.json'), 'utf-8')).tokens
const docPages = new Set(fs.readdirSync(path.join(ROOT, 'docs/components')).map(f => f.replace(/\.md$/, '')))

const ACRONYMS = { ai: 'AI', cta: 'CTA', faq: 'FAQ', otp: 'OTP', qr: 'QR', ui: 'UI', cruds: 'CRUDs' }
const title = slug => slug.split('-').map(w => ACRONYMS[w] ?? w[0].toUpperCase() + w.slice(1)).join(' ')
const line = it => `- [${it.name}](${SITE}/r/${it.name}.json): ${it.description ?? it.title}`

// Usage dan Examples halaman situs → versi agen: kodenya saja, tanpa prosa
// Indonesia. Usage = blok kode di bagian `## Usage`; Examples = sumber tiap
// `<ComponentPreview>` di bagian `## Examples` (dirapikan seperti tab Code, impor
// ditulis ulang ke jalur project pemakai), ditambah demo utama di atas halaman
// bila belum ada di Examples. Demo yang mengimpor berkas khusus demo (`@/demo/…`,
// data demo di `@/lib/…`, berkas tetangga `./…`) dilewati — agen tidak bisa memasangnya.
const DEMO_DIR = path.join(ROOT, 'src/demo')
const section = (text, heading) => {
  const start = text.search(new RegExp(`^## ${heading}\\s*$`, 'm'))
  if (start < 0)
    return ''
  const rest = text.slice(start).replace(/^.*\n/, '')
  const end = rest.search(/^## /m)
  return end < 0 ? rest : rest.slice(0, end)
}
const fences = text => [...text.matchAll(/^```([^\n]*)\n([\s\S]*?)^```$/gm)].map(m => ({ lang: m[1].trim().split(/[\s:{[]/)[0] || 'text', code: m[2].trimEnd() }))
const fence = (lang, code) => `\`\`\`${lang}\n${code}\n\`\`\``
const words = name => name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
function exampleTitle(demo, pascal) {
  const rest = demo.startsWith(pascal) ? demo.slice(pascal.length) : demo
  const title = words(rest).split(' ').filter(w => w && w !== 'Demo').join(' ')
  return title || 'Default'
}
let skippedDemos = 0
let exampleCount = 0
async function demoCode(demo) {
  const file = path.join(DEMO_DIR, `${demo}.vue`)
  if (!fs.existsSync(file))
    return null
  const { code, unresolved } = rewriteProjectImports((await formatCode(fs.readFileSync(file, 'utf-8'), file)).trimEnd())
  // Impor relatif (`./AiChatEcho.vue`) = berkas tetangga khusus demo: pengguna tidak bisa memasangnya.
  if (unresolved.length || /from\s+'\.{1,2}\//.test(code)) {
    skippedDemos++
    return null
  }
  return code
}
async function usageAndExamples(slug, pascal) {
  const page = path.join(ROOT, 'docs/components', `${slug}.md`)
  if (!fs.existsSync(page))
    return ''
  const text = fs.readFileSync(page, 'utf-8')
  const out = []
  const usage = fences(section(text, 'Usage')).filter(f => f.lang !== 'bash')
  if (usage.length)
    out.push(`## Usage\n\n${usage.map(f => fence(f.lang, rewriteProjectImports(f.code, { keepProjectPaths: true }).code)).join('\n\n')}`)

  const examples = []
  const seen = new Set()
  const add = async (demo, title = exampleTitle(demo, pascal)) => {
    if (seen.has(demo))
      return
    seen.add(demo)
    const code = await demoCode(demo)
    if (!code)
      return
    exampleCount++
    examples.push(`### ${title}\n\n${fence('vue', code)}`)
  }
  const top = text.slice(0, Math.max(0, text.search(/^## /m))).match(/<ComponentPreview name="([A-Za-z0-9]+)"/)?.[1]
  const exampleSection = section(text, 'Examples')
  if (top && !exampleSection.includes(`name="${top}"`))
    await add(top, 'Overview')
  for (const sub of exampleSection.split(/^### /m).slice(1)) {
    const demos = [...sub.matchAll(/<ComponentPreview name="([A-Za-z0-9]+)"/g)].map(m => m[1])
    for (const d of demos)
      await add(d)
    // Subbagian tanpa pratinjau: blok kodenya sendiri yang jadi contoh.
    if (!demos.length) {
      for (const f of fences(sub).filter(f => f.lang !== 'bash'))
        examples.push(`### ${sub.split('\n')[0].trim()}\n\n${fence(f.lang, rewriteProjectImports(f.code, { keepProjectPaths: true }).code)}`)
    }
  }
  // Pratinjau di bagian lain halaman (mis. "Your first chart" di chart, Usage form).
  for (const m of text.matchAll(/<ComponentPreview name="([A-Za-z0-9]+)"/g))
    await add(m[1])
  if (examples.length)
    out.push(`## Examples\n\n${examples.join('\n\n')}`)
  return out.join('\n\n')
}

// Kontrak halaman agen (D1, KLIPING-ROADMAP-AUTOMATION.md): setiap halaman komponen
// punya bagian yang sama dalam urutan yang sama, jadi agen tahu harus mencari apa dan
// di mana. Bagian yang kosong ditulis "None.", tidak dihilangkan. Bagian di luar
// daftar = generator gagal (tambahkan ke `scripts/llms-contract.mjs` dulu, dengan alasannya).
function contractSections(markdown, name) {
  const found = new Map()
  for (const part of markdown.split(/^(?=## )/m)) {
    const heading = part.match(/^## (.+)$/m)?.[1]?.trim()
    if (!heading) {
      if (part.trim())
        throw new Error(`llms/components/${name}.md: text outside a section: ${part.trim().slice(0, 60)}`)
      continue
    }
    if (!PAGE_CONTRACT.includes(heading))
      throw new Error(`llms/components/${name}.md: section "${heading}" is not in PAGE_CONTRACT (scripts/generate-llms.mjs)`)
    if (found.has(heading))
      throw new Error(`llms/components/${name}.md: section "${heading}" appears twice`)
    found.set(heading, part.trim())
  }
  return PAGE_CONTRACT.map(h => found.get(h) ?? `## ${h}\n\nNone.`).join('\n\n')
}

// Satu berkas markdown ringkas per komponen untuk agen: pasang, impor,
// Requirements, API Reference (dari scripts/generate-api-reference.mjs).
// Agen membaca hanya komponen yang ia pakai — jauh lebih hemat token daripada
// halaman HTML utuh atau seluruh kode sumbernya.
fs.rmSync(COMPONENT_DOCS, { recursive: true, force: true })
fs.mkdirSync(COMPONENT_DOCS, { recursive: true })
const componentDoc = new Set()
for (const it of items.filter(i => i.type === 'registry:ui')) {
  const api = path.join(API_DIR, `${it.name}.md`)
  if (!fs.existsSync(api))
    continue
  const exportsLine = fs.readFileSync(api, 'utf-8').match(/^### (\w+)$/gm)?.map(h => h.slice(4))
  const body = fs.readFileSync(api, 'utf-8')
    .replace(/<!-- #region changelog -->[\s\S]*?<!-- #endregion changelog -->\n?/, () => `${changeLines(it.name, 'en').join('\n')}\n`)
    .replace(/<!-- #(end)?region [\w-]+ -->\n?/g, '')
    .replace(/^Semua dipasang otomatis.*\n\n/m, '')
    .replace('— disiapkan `kliping init`', '— set up by `kliping init`')
    // Prosa bagian otomatis (Indonesia untuk situs) → Inggris untuk agen.
    .replace(/^Susunan bagiannya seperti dipakai di contoh-contoh di atas\..*$/m, 'Typical structure, taken from the examples. Import every part from one place and nest them like this:')
    // Anatomy = fragmen template, bukan SFC utuh: ditandai `vue-html` (check-llms memeriksanya sebagai fragmen).
    .replace(/(Import every part from one place and nest them like this:\n\n)```vue\n/, '$1```vue-html\n')
    .replace(/^Bagian lain yang tersedia: /m, 'Other parts: ')
    .replace(/^Berasal dari (\[[^\]]+\]\([^)]+\)) \(MIT, ([^)]+)\)\. Rantai lengkapnya di \[Credits\]\(\/credits\)\.$/m, 'Based on $1 (MIT, $2). Full chain: [Credits](https://kliping.pro/credits).')
    .replace(new RegExp(`^(?:${Object.values(componentKeyboard).map(o => o.note.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') || '(?!)'})$`, 'm'), m => Object.values(componentKeyboard).find(o => o.note === m)?.noteEn ?? 'Written from Kliping\'s own code.')
    .replace(/^Perilaku keyboard-nya datang dari primitif Reka UI (\[[^\]]+\]\([^)]+\)).*$/m, 'Keyboard behaviour comes from the Reka UI primitive $1 (WAI-ARIA pattern).')
    .replace(/^Token tema yang dibaca komponen ini — .*$/m, 'Theme tokens this component reads — change them in global CSS (`:root` and `.dark`):')
    .replace(/^\| `--([a-z0-9-]+)` \| (.*) \|$/gm, (row, token, note) => TOKEN_NOTES[token]?.note === note.replaceAll('\\|', '|') ? `| \`--${token}\` | ${TOKEN_NOTES[token].noteEn} |` : row)
    .replace(/^Variabel khusus komponen ini — .*$/m, 'Component variables (override through `style` or your CSS):')
    .replace(/dihitung saat runtime/g, 'computed at runtime')
    .replace(/^Ditambah atribut `<input>` bawaan, diteruskan ke elemen input: /gm, 'Plus native `<input>` attributes, passed to the input element: ')
    .replace(/^Tidak punya props, events, atau slot sendiri\.$/gm, 'No props, events or slots of its own.')
  const parts = exportsLine?.length ? exportsLine.join(', ') : it.title.replace(/\s+/g, '')
  const usage = await usageAndExamples(it.name, it.title.replace(/\s+/g, ''))
  const head = `# ${it.title}

> ${it.description}

- Install: \`npx kliping@latest add ${it.name}\`
- Import: \`import { ${parts} } from '@/components/ui/${it.name}'\`
- Docs: ${SITE}/components/${it.name}${docPages.has(it.name) ? '' : ' (no page)'}
- Source: ${SITE}/r/${it.name}.json`
  fs.writeFileSync(path.join(COMPONENT_DOCS, `${it.name}.md`), `${head}\n\n${contractSections(`${usage}\n\n${body}`, it.name)}\n`)
  componentDoc.add(it.name)
}

/** Item per kelompok, kelompok diurutkan menurut nama. */
function grouped(list, key) {
  const groups = new Map()
  for (const it of list) {
    const k = key(it)
    groups.set(k, [...(groups.get(k) ?? []), it])
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))
}

const of = type => items.filter(it => it.type === type)
const components = of('registry:ui')
const blocks = of('registry:block').filter(it => it.categories?.[0] === 'blocks')
const charts = of('registry:block').filter(it => it.categories?.[0] === 'charts')
const variants = of('registry:component')
const hooks = of('registry:hook')
const lib = of('registry:lib')

const out = []
out.push(`# Kliping

> Vue 3 + Tailwind CSS v4 components, blocks, variants, charts and composables in the shadcn-vue style (Reka UI). ${items.length} MIT-licensed items. The kliping CLI copies the source into the user's project, so the code is theirs to edit. Front-end only: blocks ship with sample data to replace.

## How to use

- Add items to a Vue (Vite or Nuxt) project: \`npx kliping@latest add <name> [<name> …]\`. It installs npm packages, dependent items and theme variables. A project without Tailwind CSS v4 or the \`@\` alias is set up first (\`npx kliping@latest init\`).
- Build a page from blocks, in order: \`npx kliping@latest add navbar-01 hero-01 features-01 footer-01 --page src/LandingPage.vue\`, then render \`LandingPage\` from \`App.vue\` (Nuxt: \`--page app/pages/index.vue\`).
- Where files land: components in \`components/ui/<name>/\` (import from \`@/components/ui/<name>\`), blocks in \`components/blocks/<name>/<name>.vue\`, variants in \`components/variants/<name>/\`, charts in \`components/charts/<name>/\`, composables in \`composables/\`.
- Item source: \`${SITE}/r/<name>.json\` holds the files, npm dependencies and registry dependencies of one item. The full index is \`${SITE}/r/registry.json\`.
- MCP server for AI editors (search, view and add items): \`npx kliping@latest mcp init --client claude\` (or cursor, vscode, codex, opencode). No account and no API key.
- Composition: variants are styled examples of one component, blocks are page sections built from components, a page is blocks stacked in order. Prefer an existing block or variant over writing new UI; adapt its text and sample data.
- Docs: ${SITE}/introduction · Concepts (item levels, file locations, how to read the API tables): ${SITE}/concepts · CLI: ${SITE}/cli · MCP: ${SITE}/mcp · Template Builder (assemble a landing page visually): ${SITE}/builder · Block Builder (dashboard grid): ${SITE}/builder/block
`)

// Dokumen agen tulisan tangan (D0/D1, KLIPING-ROADMAP-AUTOMATION.md): sumber Inggris di
// scripts/llms-docs/ — `rules.md` → llms/rules.md, `guides/*.md` → llms/guides/,
// `recipes/*.md` → llms/recipes/. `<!-- demo: Nama -->` diganti kode demo yang teruji
// (sama dengan Examples). Demo hilang atau tidak bisa dipasang = gagal.
const DOC_SRC = path.join(ROOT, 'scripts/llms-docs')
async function writeAgentDoc(rel) {
  let text = fs.readFileSync(path.join(DOC_SRC, rel), 'utf-8').replaceAll('${SITE}', SITE)
  for (const [marker, demo] of [...text.matchAll(/<!-- demo: ([A-Za-z0-9]+) -->/g)]) {
    const code = await demoCode(demo)
    if (!code)
      throw new Error(`scripts/llms-docs/${rel}: demo "${demo}" is missing or imports demo-only files`)
    text = text.replace(marker, fence('vue', code))
  }
  fs.mkdirSync(path.dirname(path.join(LLMS_DIR, rel)), { recursive: true })
  fs.writeFileSync(path.join(LLMS_DIR, rel), text)
  return { url: `${SITE}/llms/${rel}`, title: text.match(/^# (.+)$/m)[1], summary: text.match(/^> (.+?\.)(?:\s|$)/m)[1] }
}
const docLine = d => `- [${d.title}](${d.url}): ${d.summary}`
const rules = await writeAgentDoc('rules.md')
out.push(`## Rules\n\nRead before writing UI: ${rules.url}\n`)
for (const [folder, heading, intro] of [['guides', 'Guides', 'Read the guide before building one of these patterns; the code in it is tested.'], ['recipes', 'Recipes', 'Whole pages, assembled from components; follow the structure and adapt the entity.']]) {
  fs.rmSync(path.join(LLMS_DIR, folder), { recursive: true, force: true })
  const docs = []
  for (const file of fs.readdirSync(path.join(DOC_SRC, folder)).filter(f => f.endsWith('.md')).sort())
    docs.push(await writeAgentDoc(`${folder}/${file}`))
  out.push(`## ${heading}\n\n${intro}\n\n${docs.map(docLine).join('\n')}\n`)
}

out.push(`## Components (${components.length})\n`)
out.push('Each component has a short API page for agents (install, import, props, events, slots, data attributes): `' + SITE + '/llms/components/<name>.md`.\n')
out.push(components.map(it => componentDoc.has(it.name) ? `${line(it)} API: ${SITE}/llms/components/${it.name}.md` : line(it)).join('\n'))

// Begitu juga per block, variant, dan chart: pakai, data contoh yang
// diganti, Requirements (versi Inggris dari scripts/generate-usage-docs.mjs).
const usageDoc = new Set()
function writeUsageDocs(module, list, preview) {
  fs.rmSync(path.join(LLMS_DIR, module), { recursive: true, force: true })
  fs.mkdirSync(path.join(LLMS_DIR, module), { recursive: true })
  for (const it of list) {
    const src = path.join(USAGE_EN, module, `${it.name}.md`)
    if (!fs.existsSync(src))
      continue
    fs.writeFileSync(path.join(LLMS_DIR, module, `${it.name}.md`), `# ${it.name}\n\n> ${it.description}\n\n- Install: \`npx kliping@latest add ${it.name}\`\n- Preview: ${SITE}${preview(it.name)}\n- Source: ${SITE}/r/${it.name}.json\n\n${fs.readFileSync(src, 'utf-8').trim()}\n`)
    usageDoc.add(`${module}/${it.name}`)
  }
}
writeUsageDocs('blocks', blocks, n => `/blocks/${n}`)
writeUsageDocs('variants', variants, n => `/variants/${n}`)
writeUsageDocs('charts', charts, n => `/charts/${n}`)
const usageLine = module => it => usageDoc.has(`${module}/${it.name}`) ? `${line(it)} ${module === 'hooks' ? 'API' : 'Usage'}: ${SITE}/llms/${module}/${it.name}.md` : line(it)

out.push(`\n## Blocks (${blocks.length})\n`)
for (const [category, list] of grouped(blocks, it => it.categories?.[1] ?? 'other'))
  out.push(`### ${title(category)} (${list.length})\n\n${list.map(usageLine('blocks')).join('\n')}\n`)

out.push(`## Variants (${variants.length})\n`)
for (const [component, list] of grouped(variants, it => it.categories?.[1] ?? 'other'))
  out.push(`### ${title(component)} (${list.length})\n\n${list.map(usageLine('variants')).join('\n')}\n`)

out.push(`## Charts (${charts.length})\n\n${charts.map(usageLine('charts')).join('\n')}\n`)
// Composable dan lib: pasang, impor, Requirements, tabel Parameters/Returns
// (versi Inggris dari scripts/generate-hook-docs.mjs).
fs.rmSync(path.join(LLMS_DIR, 'hooks'), { recursive: true, force: true })
fs.mkdirSync(path.join(LLMS_DIR, 'hooks'), { recursive: true })
for (const it of [...hooks, ...lib]) {
  const src = path.join(HOOK_EN, `${it.name}.md`)
  if (!fs.existsSync(src))
    continue
  fs.writeFileSync(path.join(LLMS_DIR, 'hooks', `${it.name}.md`), `# ${it.name}\n\n> ${it.description}\n\n- Install: \`npx kliping@latest add ${it.name}\`\n- Docs: ${SITE}/hooks/${it.name}\n- Source: ${SITE}/r/${it.name}.json\n${fs.readFileSync(src, 'utf-8').trim()}\n`)
  usageDoc.add(`hooks/${it.name}`)
}
out.push(`## Composables (${hooks.length})\n\n${hooks.map(usageLine('hooks')).join('\n')}\n`)
out.push(`## Lib (${lib.length})\n\n${lib.map(usageLine('hooks')).join('\n')}\n`)

fs.writeFileSync(OUTPUT, `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`)
console.log(`✔ agent component pages: ${exampleCount} examples (${skippedDemos} demos skipped — they import demo-only files)`)
console.log(`✔ llms.txt — ${items.length} items (${(fs.statSync(OUTPUT).size / 1024).toFixed(0)} KB), ${componentDoc.size} component and ${usageDoc.size} block/variant/chart pages in llms/`)
