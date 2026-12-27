// Impor `@/…` di sumber repo ini → bentuknya di project pemakai.
//
// Di repo ini komponen katalog tinggal di `src/components/<nama>/` dan diimpor
// `@/components/<nama>`, tetapi CLI memasangnya (tipe `registry:ui`) ke
// `components/ui/<nama>/` — jadi di project pemakai impornya
// `@/components/ui/<nama>`. Demo dokumentasi ditulis dengan jalur repo; yang
// disalin pembaca (tab Code) dan dibaca agen (`llms/`) harus jalur project.
//
// Petanya disusun dari `registry.json` (berkas sumber) dan `docs/public/r/<nama>.json`
// (berkas terbit, urutannya sama): tiap berkas sumber ↔ berkas terbit. Impor yang
// tidak menunjuk berkas item mana pun (mis. `@/demo/…`, data demo di `@/lib/…`)
// tidak punya padanan — pemanggil memutuskan apa yang dilakukan.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..')

const ALIAS = [
  ['registry/kliping/ui/', 'components/ui/'],
  ['registry/kliping/components/', 'components/'],
  ['registry/kliping/composables/', 'composables/'],
  ['registry/kliping/lib/', 'lib/'],
]

/** Jalur terbit registry → jalur di project pemakai (alias bawaan shadcn-vue). */
export function toProjectPaths(text) {
  for (const [from, to] of ALIAS)
    text = text.replaceAll(`@/${from}`, `@/${to}`).replaceAll(from, to)
  return text
}

/** Semua cara menulis impor sebuah berkas: dengan/tanpa ekstensi `.ts`, dan foldernya bila `index.ts`. */
function specifiers(file) {
  const result = [`@/${file}`]
  if (file.endsWith('.ts'))
    result.push(`@/${file.slice(0, -3)}`)
  if (/\/index\.ts$/.test(file))
    result.push(`@/${path.posix.dirname(file)}`)
  return result
}

// Dipasang `kliping init`, bukan item registry, tetapi jalurnya sama di project pemakai.
const FROM_INIT = ['@/lib/utils']

let cache
const sourceOf = new Map()
/** Peta `@/jalur-repo` → `@/jalur-project` untuk setiap berkas item registry. */
export function projectImportMap() {
  if (cache)
    return cache
  cache = new Map(FROM_INIT.map(s => [s, s]))
  const { items } = JSON.parse(fs.readFileSync(path.join(ROOT, 'registry.json'), 'utf-8'))
  for (const it of items) {
    const published = path.join(ROOT, 'docs/public/r', `${it.name}.json`)
    if (!fs.existsSync(published))
      throw new Error(`docs/public/r/${it.name}.json does not exist yet — run \`npm run generate:registry\` first.`)
    const files = JSON.parse(fs.readFileSync(published, 'utf-8')).files
    it.files.forEach((f, i) => {
      if (!f.path.startsWith('src/') || !files[i])
        return
      const from = specifiers(f.path.slice(4))
      const to = specifiers(toProjectPaths(files[i].path))
      from.forEach((s, k) => cache.set(s, to[Math.min(k, to.length - 1)]))
      to.forEach(s => sourceOf.set(s, { file: f.path, item: it.name }))
    })
  }
  return cache
}

/** `@/jalur-project` → berkas sumbernya di repo ini (`src/…`) dan nama item-nya, atau undefined. */
export function sourceOfProjectImport(spec) {
  projectImportMap()
  return sourceOf.get(spec)
}

/**
 * Menulis ulang impor `@/…` sebuah sumber ke bentuk project pemakai. `unresolved`
 * berisi impor `@/…` yang tidak punya padanan (bukan berkas item registry).
 * `keepProjectPaths`: impor yang sudah berupa jalur project dibiarkan (kode tulisan tangan).
 */
export function rewriteProjectImports(code, { keepProjectPaths = false } = {}) {
  const map = projectImportMap()
  const unresolved = []
  const out = code.replace(/(from\s+|import\s+)'(@\/[^']+)'/g, (m, kw, spec) => {
    // Kode tulisan tangan di halaman situs biasanya sudah memakai jalur project:
    // jangan ditulis ulang (`@/components/ui/marquee` di sana = item `marquee`,
    // padahal di repo jalur itu milik `marquee-basic`).
    if (keepProjectPaths && (sourceOf.has(spec) || FROM_INIT.includes(spec)))
      return m
    const to = map.get(spec)
    if (to)
      return `${kw}'${to}'`
    unresolved.push(spec)
    return m
  })
  return { code: out, unresolved }
}
