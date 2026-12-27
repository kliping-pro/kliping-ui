/**
 * Logika murni feed `/explore` — tanpa Vue dan tanpa data galeri, supaya bisa
 * diuji langsung. `ExplorePage.vue` memberi daftar item tiap seksi dari
 * `gallery.ts`.
 */

export const EXPLORE_SECTIONS = ['blocks', 'variants', 'components'] as const
export type ExploreSection = typeof EXPLORE_SECTIONS[number]

/** Berapa layar di sekitar layar aktif yang pratinjaunya dipasang (sebelum, sekarang, sesudah). */
export const MOUNT_RADIUS = 1

/** Filter feed (UI-6.4): kategori (slug) dan kata cari — kosong = semua. */
export interface ExploreFilter {
  category: string
  q: string
}

export interface ExploreQuery extends ExploreFilter {
  section: ExploreSection
  item: string
}

const ITEM = /^[a-z0-9][\w-]{0,79}$/
const SLUG = /^[a-z0-9][a-z0-9-]{0,59}$/
export const MAX_QUERY = 60

export const NO_FILTER: ExploreFilter = { category: '', q: '' }

/** Kata cari dirapikan: spasi tunggal, tanpa spasi tepi, paling panjang `MAX_QUERY`. */
export const cleanQuery = (q: string) => q.replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY)

export function parseExploreQuery(search: string): ExploreQuery {
  const params = new URLSearchParams(search)
  const section = params.get('section')
  const item = params.get('item') ?? ''
  const category = params.get('category') ?? ''
  return {
    section: (EXPLORE_SECTIONS as readonly string[]).includes(section ?? '') ? section as ExploreSection : 'blocks',
    item: ITEM.test(item) ? item : '',
    category: SLUG.test(category) ? category : '',
    q: cleanQuery(params.get('q') ?? ''),
  }
}

/** Query URL feed; filter hanya ikut bila terisi, jadi tautan lama tetap sama. */
export function exploreQuery(section: ExploreSection, item: string, filter: ExploreFilter = NO_FILTER): string {
  const params = new URLSearchParams({ section, item })
  if (filter.category)
    params.set('category', filter.category)
  if (cleanQuery(filter.q))
    params.set('q', cleanQuery(filter.q))
  return params.toString()
}

export interface FeedCategory { slug: string, name: string, items: readonly string[] }

/** Chip kategori di laci: hanya yang berisi, dengan jumlah itemnya. */
export function categoryChips(categories: readonly FeedCategory[]): { slug: string, name: string, count: number }[] {
  return categories.filter(c => c.items.length).map(c => ({ slug: c.slug, name: c.name, count: c.items.length }))
}

/**
 * Isi feed setelah filter: item kategori terpilih (atau semua), lalu yang cocok
 * dengan setiap kata cari — di nama item, nama kategorinya, atau keterangannya.
 */
export function filterFeed(categories: readonly FeedCategory[], filter: ExploreFilter, describe: (name: string) => string = () => ''): string[] {
  const chosen = filter.category ? categories.filter(c => c.slug === filter.category) : categories
  const words = filter.q.toLowerCase().split(/\s+/).filter(Boolean)
  const categoryOf = new Map<string, string>()
  for (const c of categories) {
    for (const n of c.items) {
      if (!categoryOf.has(n))
        categoryOf.set(n, c.name)
    }
  }
  return feedItems(chosen).filter((name) => {
    if (!words.length)
      return true
    const haystack = `${name} ${categoryOf.get(name) ?? ''} ${describe(name)}`.toLowerCase()
    return words.every(w => haystack.includes(w))
  })
}

/** Posisi item di daftar seksi; item tak dikenal → layar pertama. */
export function indexOf(items: readonly string[], item: string): number {
  const i = item ? items.indexOf(item) : -1
  return i < 0 ? 0 : i
}

/** Layar aktif dari posisi gulir (`scrollTop`) dan tinggi satu layar. */
export function activeIndex(scrollTop: number, screenHeight: number, count: number): number {
  if (count === 0 || screenHeight <= 0)
    return 0
  return Math.min(count - 1, Math.max(0, Math.round(scrollTop / screenHeight)))
}

/** Apakah pratinjau layar `index` dipasang ketika layar aktifnya `active`. */
export function isMounted(index: number, active: number, radius = MOUNT_RADIUS): boolean {
  return Math.abs(index - active) <= radius
}

/**
 * Prompt untuk agen AI (Claude Code, Cursor, …) yang memakai server MCP Kliping —
 * bahasa Inggris, karena dibaca agen dan ditempel di project pengguna.
 */
export function agentPrompt(kind: 'block' | 'variant' | 'component', name: string, docsUrl: string, command: string): string {
  return [
    `Add the Kliping ${kind} "${name}" to this project.`,
    `Use the Kliping MCP server if it is available; otherwise run: ${command}`,
    `Docs (usage, requirements, sample content): ${docsUrl}`,
    'Keep the installed files as they are; wire the component into the page where I need it and replace the sample content with real data.',
  ].join('\n')
}

/**
 * Daftar layar sebuah seksi: isi kategori berurutan, tiap item sekali saja
 * (penjaga bila sebuah item pernah tercantum di dua kategori).
 */
export function feedItems(categories: readonly { items: readonly string[] }[]): string[] {
  return [...new Set(categories.flatMap(c => c.items))]
}
