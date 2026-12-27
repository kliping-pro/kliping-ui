/**
 * Split view (UI-7.6) — logika murni, tanpa Vue.
 *
 * Panel kanan adalah iframe halaman dokumentasi yang sama dengan `?pane=1`.
 * Skrip `<head>` (`PANE_SCRIPT`) memasang `data-pane` pada `<html>` sebelum
 * hidrasi; CSS menyembunyikan kerangka (`[data-pane-hide]`). HTML server tidak
 * berubah, jadi tidak ada hydration mismatch. Di dalam panel, navigasi SPA
 * melapor ke jendela induk lewat `postMessage` (`PANE_MESSAGE`) dan menjaga
 * `?pane=1` di URL supaya muat ulang tetap tanpa kerangka.
 *
 * Kenapa query, bukan `#pane`: `#bagian` tetap bebas untuk lompatan ke judul.
 */

export const PANE_PARAM = 'pane'
export const PANE_MESSAGE = 'kliping:pane-route'
export const SPLIT_KEY = 'kliping:v1:workspace-split'
export const SPLIT_LAYOUT_ID = 'kliping:v1:split-layout'

export const PANE_SCRIPT = `try{if(new URLSearchParams(location.search).has(${JSON.stringify(PANE_PARAM)}))document.documentElement.setAttribute('data-pane','')}catch(e){}`

export interface SplitState {
  /** Pathname + query halaman di panel kanan (tanpa `pane`). */
  url: string
  title: string
}

/** URL iframe untuk `url` (pathname + query + `#bagian` opsional). */
export function paneSrc(url: string): string {
  const [rest, hash = ''] = url.split('#')
  const [path, query = ''] = rest.split('?')
  const params = new URLSearchParams(query)
  params.set(PANE_PARAM, '1')
  return `${path}?${params.toString()}${hash ? `#${hash}` : ''}`
}

/** Query halaman di panel dengan `pane=1` dipastikan ada (untuk `replaceState`). */
export function keepPaneParam(search: string): string {
  const params = new URLSearchParams(search)
  params.set(PANE_PARAM, '1')
  return `?${params.toString()}`
}

/** Membaca keadaan split tersimpan; data rusak = tidak ada split. */
export function restoreSplit(raw: unknown): SplitState | null {
  const r = raw as Partial<SplitState> | null
  if (!r || typeof r.url !== 'string' || !r.url.startsWith('/') || r.url.startsWith('//'))
    return null
  return { url: r.url, title: typeof r.title === 'string' ? r.title.slice(0, 120) : r.url }
}

/** Pesan dari iframe panel; selain bentuk ini diabaikan. */
export function parsePaneMessage(data: unknown): SplitState | null {
  const d = data as { type?: unknown, url?: unknown, title?: unknown } | null
  if (!d || d.type !== PANE_MESSAGE)
    return null
  return restoreSplit({ url: d.url, title: d.title })
}
