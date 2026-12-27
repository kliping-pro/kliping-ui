import registryNames from '@/registry/registry-index.json'
import { normalizePath } from './navigation'

/**
 * Mode tampilan halaman dokumentasi (UI-7.3), seperti *Open Preview* VS Code.
 *
 * - `page`: tampilan biasa.
 * - `markdown`: teks halaman untuk dibaca/ditempel ke agen — versi `llms/`
 *   (Inggris, bagian API sudah terbuka) untuk halaman item, sumber `/raw/` untuk
 *   halaman prosa lain.
 * - `code`: berkas kode yang terpasang (`/code/…`, tersorot) — block, varian,
 *   grafik, dan komponen yang punya item registry.
 *
 * Mode disimpan di URL (`?view=markdown`), jadi bisa dibagikan dan ikut tab (7.4).
 */
export const VIEW_MODES = ['page', 'markdown', 'code'] as const
export type ViewMode = typeof VIEW_MODES[number]

export function parseView(search: string): ViewMode {
  const view = new URLSearchParams(search).get('view')
  return (VIEW_MODES as readonly string[]).includes(view ?? '') ? view as ViewMode : 'page'
}

/** Query baru dengan mode ini (parameter lain tetap); `page` menghapus parameternya. */
export function withView(search: string, mode: ViewMode): string {
  const params = new URLSearchParams(search)
  if (mode === 'page')
    params.delete('view')
  else
    params.set('view', mode)
  const query = params.toString()
  return query ? `?${query}` : ''
}

const ITEM_PAGES: [RegExp, string][] = [
  [/^\/components\/([\w-]+)$/, 'components'],
  [/^\/blocks\/docs\/([\w-]+)$/, 'blocks'],
  [/^\/variants\/docs\/([\w-]+)$/, 'variants'],
  [/^\/charts\/docs\/([\w-]+)$/, 'charts'],
  [/^\/hooks\/([\w-]+)$/, 'hooks'],
]

export interface MarkdownSource {
  /** URL berkasnya (tanpa base). */
  url: string
  /** Cadangan bila `url` tidak ada. */
  fallback: string
  /** Keterangan di atas teks. */
  label: string
}

/** Sumber teks mode Markdown untuk halaman `path` (berkas sumbernya `filePath`). */
export function markdownSource(path: string, filePath: string): MarkdownSource {
  const raw = `/raw/${filePath}`
  const item = itemOf(path)
  if (item)
    return { url: `/llms/${item.folder}/${item.name}.md`, fallback: raw, label: 'Agent-ready Markdown (English)' }
  return { url: raw, fallback: raw, label: 'Page source (Markdown)' }
}

/** Item registry yang diwakili halaman ini (nama + folder `llms/`), atau `null`. */
export function itemOf(path: string): { name: string, folder: string } | null {
  const current = normalizePath(path)
  for (const [pattern, folder] of ITEM_PAGES) {
    const name = pattern.exec(current)?.[1]
    if (name && name !== 'introduction' && name !== 'installation')
      return { name, folder }
  }
  return null
}

/**
 * Sumber Markdown sebuah URL tanpa data halamannya (menu tab, UI-7.5): Markdown
 * siap-agen untuk halaman item, lalu sumber prosa di `/raw/` — `x.md` atau
 * `x/index.md` — dicoba berurutan.
 */
export function markdownCandidates(url: string): string[] {
  const path = normalizePath(url.split(/[?#]/)[0]) || '/'
  const item = itemOf(path)
  const base = path === '/' ? '/index' : path.replace(/\/$/, '')
  return [
    ...(item ? [`/llms/${item.folder}/${item.name}.md`] : []),
    `/raw${base}.md`,
    ...(path === '/' ? [] : [`/raw${base}/index.md`]),
  ]
}

const ITEMS = new Set<string>(registryNames)
const pascal = (kebab: string) => kebab.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase())

export type CodeFolder = 'blocks' | 'variants' | 'charts' | 'components'

/**
 * Item yang punya mode Code di halaman ini, atau `null`. `name` = nama manifes di
 * `/code/<folder>/` (grafik memakai nama PascalCase berkasnya). Halaman komponen
 * tanpa item registry (`data-table`, `typography`) tidak punya kode terpasang.
 */
export function codeTarget(path: string, items: ReadonlySet<string> = ITEMS): { name: string, folder: CodeFolder } | null {
  const current = normalizePath(path)
  const block = /^\/blocks\/docs\/([\w-]+)$/.exec(current)?.[1]
  if (block && block !== 'installation')
    return { name: block, folder: 'blocks' }
  const variant = /^\/variants\/docs\/([\w-]+)$/.exec(current)?.[1]
  if (variant && variant !== 'installation')
    return { name: variant, folder: 'variants' }
  const chart = /^\/charts\/docs\/(chart-[\w-]+)$/.exec(current)?.[1]
  if (chart && items.has(chart))
    return { name: pascal(chart), folder: 'charts' }
  const component = /^\/components\/([\w-]+)$/.exec(current)?.[1]
  if (component && items.has(component))
    return { name: component, folder: 'components' }
  return null
}
