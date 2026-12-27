/**
 * Asal kedatangan yang dikenali di URL halaman dokumentasi (`?from=…`). Murni,
 * tanpa VitePress, supaya bisa diuji; dipakai `arrival.ts`.
 *
 * - `saved`: `&project=…` — kembali ke Project yang sama di `/saved`.
 * - `explore`: `&section=…&item=…` — kembali ke layar yang sama di feed.
 */
export const ORIGINS = ['saved', 'explore'] as const
export type Origin = typeof ORIGINS[number]

export interface Arrival {
  from: Origin | null
  project: string
  section: string
  item: string
}

const SLUG = /^[a-z0-9][\w-]{0,79}$/

export function readArrival(search: string): Arrival {
  const params = new URLSearchParams(search)
  const from = params.get('from')
  const slug = (key: string) => {
    const value = params.get(key) ?? ''
    return SLUG.test(value) ? value : ''
  }
  return {
    from: (ORIGINS as readonly string[]).includes(from ?? '') ? from as Origin : null,
    project: (params.get('project') ?? '').trim().slice(0, 40),
    section: slug('section'),
    item: slug('item'),
  }
}

/** Tujuan chip "Back to …" — kembali ke posisi semula, bukan ke atas halaman. */
export function backLink(arrival: Arrival): { label: string, href: string } | null {
  if (arrival.from === 'saved') {
    return {
      label: arrival.project ? `Back to Saved · ${arrival.project}` : 'Back to Saved',
      href: `/saved${arrival.project ? `?project=${encodeURIComponent(arrival.project)}` : ''}`,
    }
  }
  if (arrival.from === 'explore') {
    const params = new URLSearchParams()
    if (arrival.section)
      params.set('section', arrival.section)
    if (arrival.item)
      params.set('item', arrival.item)
    const query = params.toString()
    return { label: 'Back to Discover', href: `/explore${query ? `?${query}` : ''}` }
  }
  return null
}
