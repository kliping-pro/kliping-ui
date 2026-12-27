import fs from 'node:fs'
import path from 'node:path'
import { resolveItemPages } from './item-pages'

/**
 * Data loader VitePress: `{ nama item: jalur halaman | null }` untuk semua item
 * registry, dihitung dari berkas `.md` yang benar-benar ada saat dev/build —
 * tidak di-commit, jadi tidak bisa basi terhadap halaman yang dibuat generator.
 */
const DOCS = path.resolve(import.meta.dirname, '../..')
const INDEX = path.resolve(DOCS, '../src/registry/registry-index.json')

export type ItemPages = Record<string, string | null>

declare const data: ItemPages
export { data }

export default {
  watch: [INDEX],
  load(): ItemPages {
    const names = JSON.parse(fs.readFileSync(INDEX, 'utf8')) as string[]
    return resolveItemPages(names, p => fs.existsSync(path.join(DOCS, `${p}.md`)))
  },
}
