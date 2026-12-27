import fs from 'node:fs'
import path from 'node:path'

/**
 * Data loader VitePress: prop bagian utama tiap komponen untuk panel Customize
 * (UI-11.10), dari data API Reference yang ditulis `generate:api` ke cache.
 * Cache belum ada (build pertama tanpa `predocs:build`) → kosong, panelnya tidak tampil.
 */
export type CustomizeData = Record<string, { name: string, type: string, default?: string }[]>

declare const data: CustomizeData
export { data }

const FILE = path.resolve(import.meta.dirname, '../../cache/api-reference.json')
/** Sama dengan kunci `CUSTOMIZE` di `config.ts` (yang memuat komponen Vue, jadi tidak bisa diimpor di sini). */
const NAMES = ['button', 'badge', 'toggle', 'switch', 'checkbox', 'progress', 'input', 'textarea']

export default {
  watch: [FILE],
  load(): CustomizeData {
    try {
      const all = JSON.parse(fs.readFileSync(FILE, 'utf8')) as Record<string, { props: { name: string, type: string, default?: string }[] }[]>
      return Object.fromEntries(NAMES.filter(n => all[n]?.[0]).map(n => [n, all[n][0].props.map(p => ({ name: p.name, type: p.type, default: p.default }))]))
    }
    catch {
      return {}
    }
  },
}
