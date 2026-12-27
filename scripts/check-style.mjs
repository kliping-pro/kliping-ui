// Pencari gaya lama: kode yang tidak mengikuti DESIGN.md.
//
//   npm run check:style                        semua: item registry, contoh, template, tema situs
//   npm run check:style -- button-01 login     hanya nama item atau jalur yang memuat salah satunya
//   npm run check:style -- --list              sebutkan juga berkas dan barisnya
//   npm run check:style -- --path ../lain/src  pindai folder lain (mis. dasbor toko)
//   npm run check:style -- --strict            gagal bila ada temuan di luar pengecualian
//
// Yang benar menurut DESIGN.md tapi tetap cocok dengan polanya (bayangan menu,
// sudut dialog, warna logo merek) dicatat di scripts/style-exceptions.json:
// kode yang diizinkan per item atau berkas, beserta alasannya. `manual` di
// berkas yang sama = temuan dari membaca kode yang tidak bisa dicari pola;
// hapus barisnya setelah diperbaiki. Pengecualian yang sudah tidak cocok
// dengan apa pun ikut dilaporkan, supaya daftarnya tidak menumpuk.

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
const EXCEPTIONS = path.join(ROOT, 'scripts/style-exceptions.json')
const FOLDERS = ['src/demo', 'src/examples', 'src/templates', 'docs/.vitepress/theme', 'docs/components', 'docs/public/typeset.css']

/** Arti tiap kode, dipakai di laporan. */
export const CODES = {
  W: 'palette color, white or black instead of a token',
  H: 'raw color value (hex, rgb, hsl, oklch)',
  S: 'corner larger than 16px or an arbitrary value',
  R: 'rounded-xl outside dialogs, drawers and the page board',
  G: 'gradient',
  B: 'shadow other than shadow-xs, or a large blur',
  K: 'pill-shaped button or field',
  L: 'button, tab or field with 12px or square corners',
  T: 'button or field height outside 28, 32 and 40px',
  N: 'field with a shadow, or menu with 8px corners',
  E: 'faint field border, or field text under 16px on phones',
  C: 'framed box with corners under 12px',
  D: 'card with a shadow inside another card',
  J: 'card or dialog title of 20px and up',
  A: 'faint ink tint such as bg-primary/10',
  F: 'other font family',
  I: 'icon loaded from google.com',
  M: 'found by reading the code',
}

const COLORS = 'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'

// Pola yang cukup dilihat baris per baris.
const LINE_PATTERNS = {
  W: new RegExp(`(?<![\\w-])(?:bg|text|border(?:-[trblxyse])?|ring|ring-offset|inset-ring|from|via|to|fill|stroke|decoration|outline|shadow|divide|accent|caret|placeholder)-(?:(?:${COLORS})-[0-9]{2,3}|white|black)(?![\\w-])|--color-(?:${COLORS})-\\d+`),
  H: /(?<![&\w])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?=["'`\s;,)\]_}]|$)|(?<![a-z0-9-])(?:oklch|rgba?|hsla?)\(/i,
  S: /(?<![\w-])rounded(?:-[trblse]{1,2})?-(?:2xl|3xl|4xl|\[(?!inherit|[2-4]px))|--radius:\s*[\d.]+rem|--border-radius.{1,4}calc\(var\(--radius\)\s+\+/,
  R: /(?<![\w-])rounded(?:-[trblse]{1,2})?-xl(?![\w-])/,
  G: /(?<![\w-])bg-(?:gradient|linear|radial|conic)-|(?:linear|radial|conic)-gradient\(/,
  B: /(?<![\w-])(?:drop-|inset-)?shadow-(?:2xs|sm|md|lg|xl|2xl|inner)(?!\w)|(?<![\w-])(?:drop-)?shadow-\[|(?<![\w-])shadow(?=[\s"'`])|(?<![\w-])blur-(?:xl|2xl|3xl)/,
  A: /(?<![\w/-])(?:[a-z-]+:)*(?:bg|from|via|to|stroke|fill)-(?:primary|foreground)\/[1-4]?\d(?!\d)/,
  F: /(?<![\w-])font-(?:serif|\[)|font-family|fontFamily|family=Inter|["']inter["']/,
  I: /s2\/favicons/,
}

// Hanya berkas CSS: ukuran yang ditulis langsung, bukan lewat var().
const CSS_PATTERNS = {
  S: /border-radius:\s*(?!0(?:[;\s]|px))(?:\d|calc\(\d)/,
  B: /box-shadow:\s*(?!none|var\(|inherit)\S/,
}

const TAG = /<([A-Z]\w*)\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi
const CONTROL = /^(?:button|input|select|textarea|InputGroup|InputGroupButton|TabsList|Toggle|ToggleGroupItem|NativeSelect|Primitive|PaginationItem|PaginationContent|CheckboxRoot|a|Swap|\w*(?:Trigger|Next|Previous|Input|Anchor))$/i
const FIELD = new Set(['input', 'select', 'textarea', 'Input', 'Textarea', 'SelectTrigger'])

const classesOf = attributes => [...attributes.matchAll(/class="([^"]*)"/g)].map(m => m[1]).join(' ')

/** Satu berkas → { kode: [nomor baris, …] }. */
export function scanFile(file) {
  const text = fs.readFileSync(file, 'utf-8').replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, m => '\n'.repeat(m.split('\n').length - 1))
  const found = {}
  const add = (code, line) => (found[code] ??= []).push(line)
  const lineAt = index => text.slice(0, index).split('\n').length
  const isCss = file.endsWith('.css')

  for (const [i, line] of text.split('\n').entries()) {
    if (/^\s*(?:\*|\/\*|\/\/)/.test(line))
      continue
    const n = i + 1
    // Masker hanya mengatur bagian yang terlihat, bukan warna; bayangan
    // `shadow-md` memang milik menu dan popover.
    const visible = line.replace(/\[mask-image:[^\s"'`]*/g, '').replace(/(?<![\w-])mask-\[[^\s"'`]*/g, '').replace(/(?:-webkit-)?mask(?:-image)?:.*/, '')
    const judged = line.includes('bg-popover') ? visible.replace(/(?<![\w-])shadow-md(?![\w-])/g, '') : visible
    for (const [code, pattern] of Object.entries(LINE_PATTERNS)) {
      if (pattern.test(judged))
        add(code, n)
    }
    if (isCss) {
      for (const [code, pattern] of Object.entries(CSS_PATTERNS)) {
        if (pattern.test(line))
          add(code, n)
      }
    }
    if (/(?<![\w:-])rounded-lg(?![\w-])/.test(line) && line.includes('hover:') && /(?<![\w-])(?:h|size)-[789](?![\d.])/.test(line))
      add('L', n)
    if (line.includes('[&>div]:rounded '))
      add('C', n)
    const field = line.includes('border-input') && !line.includes('data-[state=active]') && /(?<![\w-])shadow-(?:xs|sm)/.test(line)
    const menu = line.includes('bg-popover') && /(?<![\w-])rounded-md/.test(line) && /(?<![\w-])(?:border|shadow-md)(?![\w-])/.test(line)
    if (field || menu)
      add('N', n)
    if (line.includes('border-input') && /(?<![\w-])h-(?:9|11|12)(?!\d)/.test(line))
      add('T', n)
  }

  for (const tag of text.matchAll(TAG)) {
    const [, name, attributes] = tag
    const classes = classesOf(attributes)
    const has = pattern => pattern.test(classes)
    const at = lineAt(tag.index)
    const control = CONTROL.test(name)

    if (control) {
      if (has(/(?<![\w:-])rounded-full\b/) && !has(/(?<![\w-])(?:size|h)-(?:1|1\.5|2|2\.5|3|3\.5|4)(?![\d.])/))
        add('K', at)
      if (has(/(?<![\w:-])(?:sm:|md:)?(?:h-(?:5|6|9|11|12|14|16)|size-(?:5|6|9|11|12))(?![\d.])/) || has(/group-data-\S+:h-(?:9|11|12)(?!\d)/))
        add('T', at)
      const large = has(/(?<![\w:-])rounded-lg(?![\w-])/)
      const square = has(/(?<![\w:-])rounded-none(?![\w-])/)
      const small = has(/(?<![\w-])(?:h-(?:[5-9]|1[0-2])|size-(?:[5-9]|1[0-2])|py-(?:0\.5|1|1\.5|2))(?![\d.])/)
      if ((large && (small || ['Button', 'Input', 'input', 'select', 'SelectTrigger', 'PaginationContent'].includes(name)))
        || (square && ['Button', 'TabsTrigger'].includes(name))) {
        add('L', at)
      }
    }

    // Kotak berbingkai: sudut 8px atau kurang, atau siku padahal berlatar.
    if (['div', 'AccordionItem'].includes(name) && has(/first:rounded-t-(?:md|sm)/))
      add('C', at)
    const box = (!control || name === 'ContextMenuTrigger')
      && !/^(?:kbd|span|Editable|TagsInput|ColorArea)/.test(name)
      && !classes.includes('kliping-segmented')
      && has(/(?<![\w:-])border(?![\w-])/)
      && !has(/(?<![\w:-])(?:size-|min-h-|h-)(?:[1-9]|1[0-4])(?!\d)/)
    if (box) {
      const small = has(/(?<![\w:-])rounded(?:-md|-sm)?(?![\w-])/)
      const square = !has(/(?<![\w-])rounded/) && name !== 'Card'
        && (name === 'Table' || has(/(?<![\w:-])(?:bg-(?:card|muted|background)|shadow-\w+|max-w-\S+)(?![\w-])/))
      if (small || square)
        add('C', at)
    }

    if (/^(?:Dialog|AlertDialog|Drawer|Sheet|Card)Title$/.test(name) && has(/(?<![\w:-])text-[2-9]?xl(?![\w-])/) && !classes.includes('tabular-nums'))
      add('J', at)
    if (name === 'InputOTPSlot' && has(/(?<![\w:-])border-(?:accent|muted|secondary)(?![\w-])/))
      add('E', at)
    if (FIELD.has(name) && !/type="(?:checkbox|radio|color|range|file)/.test(attributes)) {
      const pale = has(/(?<![\w:-])border(?![\w-])/) && !has(/(?<![\w:-])border-(?:input|0|none|transparent)/)
      const tiny = name === name.toLowerCase() && has(/(?<![\w:-])text-(?:sm|xs)(?![\w-])/) && !classes.includes('text-base')
      if (pale || tiny)
        add('E', at)
    }
  }

  for (const block of text.split('<template>')[0].matchAll(/\bcn\(([\s\S]*?)\n\)/g)) {
    if (/(?<![\w:-])rounded-lg(?![\w-])/.test(block[1]) && block[1].includes('hover:bg'))
      add('L', lineAt(block.index))
  }
  let depth = 0
  for (const card of text.matchAll(/<(\/?)Card(?=[\s>])((?:"[^"]*"|[^>"])*)>/g)) {
    depth += card[1] ? -1 : card[2].endsWith('/') ? 0 : 1
    if (!card[1] && depth > 1 && !card[2].includes('shadow-none'))
      add('D', lineAt(card.index))
  }
  if (text.includes('cva(') && /(?<![\w-])h-(?:9|11|12)(?![\d.])/.test(text))
    add('T', 0)
  return found
}

function* walk(target) {
  if (fs.statSync(target).isFile())
    return yield target
  for (const entry of fs.readdirSync(target, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) {
    const full = path.join(target, entry.name)
    if (entry.isDirectory()) {
      if (!['node_modules', 'dist', '_api', 'cache'].includes(entry.name))
        yield* walk(full)
    }
    else if (/\.(?:vue|ts|css|md|svg|html|json)$/.test(entry.name) && !entry.name.includes('.test.')) {
      yield full
    }
  }
}

function main() {
  const argv = process.argv.slice(2)
  const list = argv.includes('--list')
  const strict = argv.includes('--strict')
  const extra = argv.flatMap((a, i) => a === '--path' ? [argv[i + 1]] : [])
  const filters = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--path')
  const wanted = key => !filters.length || filters.some(f => key.includes(f))
  const exceptions = JSON.parse(fs.readFileSync(EXCEPTIONS, 'utf-8'))
  const relative = file => path.relative(ROOT, file).split(path.sep).join('/')

  /** Tiap entri: { group, key, codes: { kode: ['berkas:baris'] } }. */
  const entries = []
  if (!extra.length) {
    for (const item of JSON.parse(fs.readFileSync(path.join(ROOT, 'registry.json'), 'utf-8')).items) {
      const codes = {}
      for (const { path: file } of item.files ?? []) {
        for (const [code, lines] of Object.entries(scanFile(path.join(ROOT, file))))
          (codes[code] ??= []).push(...lines.map(n => `${file}:${n}`))
      }
      if (exceptions.manual[item.name])
        codes.M = [exceptions.manual[item.name]]
      entries.push({ group: 'registry', key: item.name, codes })
    }
  }
  for (const folder of extra.length ? extra.map(p => path.resolve(p)) : FOLDERS.map(f => path.join(ROOT, f))) {
    for (const file of walk(folder)) {
      const key = relative(file)
      const codes = Object.fromEntries(Object.entries(scanFile(file)).map(([code, lines]) => [code, lines.map(n => `${key}:${n}`)]))
      entries.push({ group: relative(folder), key, codes })
    }
  }

  const groups = new Map()
  const stale = []
  for (const { group, key, codes } of entries.filter(e => wanted(e.key))) {
    const summary = groups.get(group) ?? { flagged: 0, excepted: 0, counts: {}, open: [] }
    groups.set(group, summary)
    const allowed = exceptions[group === 'registry' ? 'items' : 'files'][key]
    const present = Object.keys(CODES).filter(c => codes[c])
    if (allowed) {
      const unused = [...allowed.codes].filter(c => !codes[c])
      if (unused.length)
        stale.push(`${key} ${unused.join('')}`)
    }
    if (!present.length)
      continue
    summary.flagged++
    const open = present.filter(c => !allowed?.codes.includes(c))
    if (!open.length) {
      summary.excepted++
      continue
    }
    for (const c of open)
      summary.counts[c] = (summary.counts[c] ?? 0) + 1
    summary.open.push({ key, open, codes })
  }

  let total = 0
  for (const [group, s] of groups) {
    total += s.open.length
    const counts = Object.keys(CODES).filter(c => s.counts[c]).map(c => `${c} ${s.counts[c]}`).join(', ')
    console.log(`${group}: ${s.flagged} flagged, ${s.excepted} excepted, ${s.open.length} to change${counts ? ` (${counts})` : ''}`)
    if (list || filters.length || strict) {
      for (const { key, open, codes } of s.open) {
        console.log(`  ${key} ${open.join('')}`)
        if (list) {
          for (const c of open)
            console.log(`    ${c} ${CODES[c]}: ${[...new Set(codes[c])].join(', ')}`)
        }
      }
    }
  }
  if (stale.length)
    console.log(`exceptions that no longer match anything: ${stale.join(', ')}`)
  if (strict && (total || stale.length)) {
    console.error(`✘ ${total} places do not follow DESIGN.md. Fix them, or record a justified exception in scripts/style-exceptions.json.`)
    process.exit(1)
  }
  console.log(total ? `${total} places left to change.` : '✔ everything follows DESIGN.md.')
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main()
