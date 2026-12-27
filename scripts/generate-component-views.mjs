// Kanvas demo tiap komponen untuk seksi Components di `/explore` (UI-10.10).
//
//   docs/view/components/<slug>.md      demo utama halaman komponen, tanpa kerangka
//   src/registry/explore-components.json kategori (Inggris) + isi, dibaca gallery.ts
//
// Demo utama = `<ComponentPreview name="…">` pertama di `docs/components/<slug>.md`
// — sama dengan pratinjau di atas halaman dokumentasinya. Halaman tanpa pratinjau
// (mis. `pin-input`, `toast`) tidak masuk feed. Kategori komponen katalog diambil
// dari `component-catalog.json` (slug Indonesia → Inggris); komponen primitif
// dikelompokkan tangan di `PRIMITIVES`. Komponen yang belum berkategori = galat,
// supaya feed tidak diam-diam kehilangan isi.
//
// Jalankan: node scripts/generate-component-views.mjs (otomatis lewat `predocs:build`)

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
const DOCS = path.join(ROOT, 'docs/components')
const OUT = path.join(ROOT, 'docs/view/components')

const CATEGORIES = [
  ['inputs', 'Inputs'],
  ['display', 'Display'],
  ['navigation', 'Navigation'],
  ['overlays', 'Overlays'],
  ['feedback', 'Feedback'],
  ['data', 'Data'],
  ['layout', 'Layout'],
  ['media', 'Media & Effects'],
  ['ai', 'AI & Chat'],
  ['utilities', 'Utilities'],
]

// Kategori katalog (slug Indonesia di component-catalog.json) → slug Inggris di URL.
const FROM_CATALOG = { 'navigasi': 'navigation', 'masukan': 'inputs', 'tampilan': 'display', 'umpan-balik': 'feedback', 'tata-letak': 'layout', 'media': 'media', 'data': 'data', 'utilitas': 'utilities' }

const PRIMITIVES = {
  navigation: ['breadcrumb', 'menubar', 'navigation-menu', 'pagination', 'sidebar', 'tabs', 'command', 'context-menu', 'dropdown-menu'],
  inputs: ['button', 'button-group', 'calendar', 'checkbox', 'combobox', 'date-picker', 'field', 'form', 'input', 'input-group', 'input-otp', 'label', 'native-select', 'number-field', 'radio-group', 'range-calendar', 'select', 'slider', 'switch', 'tags-input', 'textarea', 'toggle', 'toggle-group', 'stepper', 'questionnaire'],
  overlays: ['alert-dialog', 'dialog', 'drawer', 'hover-card', 'popover', 'sheet', 'tooltip'],
  display: ['accordion', 'avatar', 'badge', 'card', 'carousel', 'collapsible', 'empty', 'item', 'kbd', 'marker', 'separator', 'typography', 'aspect-ratio', 'logos'],
  feedback: ['alert', 'progress', 'skeleton', 'sonner', 'spinner'],
  layout: ['resizable', 'scroll-area'],
  data: ['chart', 'data-table', 'table'],
  media: ['animated-grid-pattern', 'border-beam', 'dot-pattern', 'particles', 'attachment'],
  ai: ['ai-chat', 'ai-thread-list', 'bubble', 'message', 'message-scroller'],
}

const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/registry/component-catalog.json'), 'utf8'))
const categoryOf = new Map(catalog.map(c => [c.slug, FROM_CATALOG[c.category]]))
for (const [cat, list] of Object.entries(PRIMITIVES))
  list.forEach(s => categoryOf.set(s, cat))

const frontmatter = (text, key) => text.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1]?.trim().replace(/^["']|["']$/g, '')

const items = []
for (const file of fs.readdirSync(DOCS).filter(f => f.endsWith('.md')).sort()) {
  const slug = file.slice(0, -3)
  const text = fs.readFileSync(path.join(DOCS, file), 'utf8')
  const demo = text.match(/<ComponentPreview name="([A-Za-z0-9]+)"/)?.[1]
  if (!demo || !fs.existsSync(path.join(ROOT, 'src/demo', `${demo}.vue`)))
    continue
  const category = categoryOf.get(slug)
  if (!category)
    throw new Error(`docs/components/${file}: no Explore category — add "${slug}" to PRIMITIVES in scripts/generate-component-views.mjs`)
  items.push({ slug, demo, category, title: frontmatter(text, 'title') ?? slug, description: frontmatter(text, 'description') ?? '' })
}

const write = (file, content) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== content)
    fs.writeFileSync(file, content)
}

// Grafik dan demo yang bergantung pada peramban dirender di klien saja, sama dengan ComponentPreview.
const clientOnly = demo => demo.startsWith('Chart')
for (const it of items) {
  const body = clientOnly(it.demo) ? '<ClientOnly><Demo /></ClientOnly>' : '<Demo />'
  write(path.join(OUT, `${it.slug}.md`), `---\ntitle: ${JSON.stringify(it.title)}\nlayout: false\n---\n\n<script setup>\nimport Demo from '@/demo/${it.demo}.vue'\n</script>\n\n<BlockCanvas layout="component">${body}</BlockCanvas>\n`)
}
// Kanvas komponen yang demonya hilang ikut dibuang.
for (const f of fs.existsSync(OUT) ? fs.readdirSync(OUT) : []) {
  if (!items.some(it => `${it.slug}.md` === f))
    fs.rmSync(path.join(OUT, f))
}

const data = {
  categories: CATEGORIES.map(([slug, name]) => ({ slug, name, items: items.filter(i => i.category === slug).map(i => i.slug) })).filter(c => c.items.length),
  info: Object.fromEntries(items.map(i => [i.slug, { title: i.title, description: i.description }])),
}
write(path.join(ROOT, 'src/registry/explore-components.json'), `${JSON.stringify(data, null, 2)}\n`)
console.log(`✔ ${items.length} component canvases in /view/components, ${data.categories.length} Explore categories`)
