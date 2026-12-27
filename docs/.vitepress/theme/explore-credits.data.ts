import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * Data loader VitePress: baris Credits singkat untuk tiap layar `/explore` —
 * `{ "block:hero-01": { name, url } }`, dari sumber yang sama dengan bagian
 * Credits di halaman dokumentasi (`scripts/credits.mjs`). Item yang asalnya
 * belum dipastikan tidak punya entri (lebih baik kosong daripada salah).
 *
 * `credits.mjs` dimuat lewat import dinamis berjalur penuh supaya tidak ikut
 * dibundel — ia membaca berkas JSON relatif terhadap letaknya sendiri.
 */
export interface Credit {
  name: string
  url: string
}

export type ExploreCredits = Record<string, Credit>

declare const data: ExploreCredits
export { data }

const ROOT = path.resolve(import.meta.dirname, '../../..')
const names = (file: string) =>
  (JSON.parse(fs.readFileSync(path.join(ROOT, 'src/registry', file), 'utf8')) as { name: string }[]).map(i => i.name)

export default {
  watch: [path.join(ROOT, 'scripts/credits.mjs')],
  async load(): Promise<ExploreCredits> {
    const credits = await import(pathToFileURL(path.join(ROOT, 'scripts/credits.mjs')).href)
    const out: ExploreCredits = {}
    const add = (kind: 'block' | 'variant' | 'component', name: string) => {
      const key = credits.sourceOf(kind, name)
      if (key)
        out[`${kind}:${name}`] = { name: credits.SOURCES[key].name, url: credits.SOURCES[key].url }
    }
    names('blocks.json').forEach(n => add('block', n))
    names('variants.json').forEach(n => add('variant', n))
    Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'src/registry/explore-components.json'), 'utf8')).info).forEach(n => add('component', n))
    return out
  },
}
