import type { WorkspaceState, WorkspaceTab } from './workspace-tabs'
import type { SplitState } from './split-view'
import { activate, closeTab, moveTab, openTab, restore as restoreMain } from './workspace-tabs'

/**
 * Mode Workspace (UI-7.10) — logika murni dua grup tab, tanpa Vue.
 *
 * Grup kiri = `WorkspaceState` (rute VitePress, `workspace-tabs.ts`). Grup kanan =
 * panel split (iframe `?pane=1`, 7.6) yang kini punya tab sendiri. Aturan berpagar
 * (keputusan pemilik 25 Okt): **maks 2 grup kiri–kanan**, **maks 8 tab per grup** —
 * tab ke-9 menutup tab tertua yang tidak dikunci dan bukan aktif, dan fungsi di sini
 * mengembalikannya (`dropped`) supaya UI memberi notifikasi + Undo, bukan diam-diam.
 */

export const GROUP_TABS = 8

export interface PaneTab { id: string, url: string, title: string }

/** Grup kanan: tab + tab aktif. Tanpa tab = tidak ada split. */
export interface PaneGroup { tabs: PaneTab[], active: string | null }

export const emptyPane = (): PaneGroup => ({ tabs: [], active: null })

export const paneActive = (g: PaneGroup) => g.tabs.find(t => t.id === g.active)

/** Hasil perubahan yang bisa membuang tab karena batas 8. */
export interface Limited<T> { state: T, dropped: { url: string, title: string } | null }

/** Tab tertua (paling kiri) yang boleh dibuang: tidak dikunci dan bukan aktif. */
function overflowIndex(tabs: { id: string, pinned?: boolean }[], active: string | null): number {
  return tabs.length > GROUP_TABS ? tabs.findIndex(t => !t.pinned && t.id !== active) : -1
}

// ── Grup kiri (rute) ────────────────────────────────────────────────────────

/** Tab baru di grup kiri dengan batas 8 (`openTab` membuang yang tertua; di sini dilaporkan dan masuk Reopen). */
export function openMain(s: WorkspaceState, url: string, title: string, newId: string): Limited<WorkspaceState> {
  const next = openTab(s, url, title, newId)
  const gone = s.tabs.find(t => !next.tabs.some(n => n.id === t.id))
  if (!gone)
    return { state: next, dropped: null }
  return { state: { ...next, closed: [gone, ...next.closed].slice(0, 10) }, dropped: { url: gone.url, title: gone.title } }
}

/** Membaca grup kiri tersimpan dengan batas 8 (tersimpan dulu sampai 20). */
export function restoreMainLimited(raw: unknown): WorkspaceState {
  const s = restoreMain(raw)
  let tabs = s.tabs
  while (overflowIndex(tabs, s.active) >= 0)
    tabs = tabs.filter((_, j) => j !== overflowIndex(tabs, s.active))
  return { ...s, tabs }
}

// ── Grup kanan (panel) ──────────────────────────────────────────────────────

/** Tab baru di grup kanan, tepat di kanan tab aktif (atau di `at`), lalu aktif. */
export function paneOpen(g: PaneGroup, url: string, title: string, newId: string, at?: number): Limited<PaneGroup> {
  const tabs = [...g.tabs]
  const i = at ?? (tabs.findIndex(t => t.id === g.active) + 1 || tabs.length)
  tabs.splice(Math.max(0, Math.min(tabs.length, i)), 0, { id: newId, url, title })
  const next = { tabs, active: newId }
  const drop = overflowIndex(next.tabs, next.active)
  if (drop < 0)
    return { state: next, dropped: null }
  const gone = next.tabs[drop]
  return { state: { ...next, tabs: next.tabs.filter((_, j) => j !== drop) }, dropped: { url: gone.url, title: gone.title } }
}

export function paneActivate(g: PaneGroup, id: string): PaneGroup {
  return g.tabs.some(t => t.id === id) ? { ...g, active: id } : g
}

/** Menutup tab grup kanan; tab terakhir yang ditutup = split hilang (grup kosong). */
export function paneClose(g: PaneGroup, id: string): PaneGroup {
  const i = g.tabs.findIndex(t => t.id === id)
  if (i < 0)
    return g
  const tabs = g.tabs.filter(t => t.id !== id)
  const active = g.active === id ? (tabs[i] ?? tabs[i - 1])?.id ?? null : g.active
  return { tabs, active }
}

/** Mengurutkan tab grup kanan (seret di bilahnya). */
export function paneMove(g: PaneGroup, id: string, to: number): PaneGroup {
  const from = g.tabs.findIndex(t => t.id === id)
  if (from < 0)
    return g
  const tabs = [...g.tabs]
  const [tab] = tabs.splice(from, 1)
  tabs.splice(Math.max(0, Math.min(tabs.length, to)), 0, tab)
  return { ...g, tabs }
}

/** Navigasi di dalam iframe panel: isi tab aktif grup kanan ikut berganti. */
export function paneFollow(g: PaneGroup, url: string, title: string): PaneGroup {
  const current = paneActive(g)
  if (!current || (current.url === url && current.title === title))
    return g
  return { ...g, tabs: g.tabs.map(t => (t.id === current.id ? { ...t, url, title } : t)) }
}

/**
 * Membaca grup kanan tersimpan. Format lama 7.6 (`{ url, title }`, satu halaman)
 * menjadi grup bertab satu; data rusak = tanpa split.
 */
export function restorePane(raw: unknown, newId: () => string): PaneGroup {
  const r = raw as Partial<PaneGroup & SplitState> | null
  const okUrl = (u: unknown): u is string => typeof u === 'string' && u.startsWith('/') && !u.startsWith('//')
  if (r && typeof r === 'object' && Array.isArray(r.tabs)) {
    const seen = new Set<string>()
    const tabs = r.tabs
      .filter((t): t is PaneTab => !!t && typeof t.id === 'string' && okUrl(t.url) && !seen.has(t.id) && !!seen.add(t.id))
      .slice(0, GROUP_TABS)
      .map(t => ({ id: t.id, url: t.url, title: typeof t.title === 'string' ? t.title.slice(0, 120) : t.url }))
    return { tabs, active: tabs.some(t => t.id === r.active) ? r.active! : tabs[0]?.id ?? null }
  }
  if (r && okUrl(r.url)) {
    const id = newId()
    return { tabs: [{ id, url: r.url, title: typeof r.title === 'string' ? r.title.slice(0, 120) : r.url }], active: id }
  }
  return emptyPane()
}

// ── Antar grup (seret tab, seret dari pohon) ────────────────────────────────

export interface Workspace { main: WorkspaceState, pane: PaneGroup }
export interface Transfer { state: Workspace, dropped: { url: string, title: string } | null }

/**
 * Tab grup kiri → grup kanan (dibuat bila belum ada). `copy` (Alt saat dilepas)
 * membiarkan aslinya; pindah menutup aslinya — kecuali itu satu-satunya tab kiri
 * (grup kiri selalu punya satu tab), maka jadi salin.
 */
export function mainToPane(w: Workspace, id: string, newId: string, copy = false, at?: number): Transfer {
  const tab = w.main.tabs.find(t => t.id === id)
  if (!tab)
    return { state: w, dropped: null }
  const opened = paneOpen(w.pane, tab.url, tab.title, newId, at)
  const main = copy || w.main.tabs.length === 1 || tab.pinned ? w.main : closeTab(w.main, id)
  return { state: { main, pane: opened.state }, dropped: opened.dropped }
}

/** Tab grup kanan → grup kiri (jadi tab aktif kiri). `copy` membiarkan aslinya. */
export function paneToMain(w: Workspace, id: string, newId: string, copy = false): Transfer {
  const tab = w.pane.tabs.find(t => t.id === id)
  if (!tab)
    return { state: w, dropped: null }
  const opened = openMain(w.main, tab.url, tab.title, newId)
  const pane = copy ? w.pane : paneClose(w.pane, id)
  return { state: { main: opened.state, pane }, dropped: opened.dropped }
}

/** Ke mana halaman yang diseret dari pohon dijatuhkan. */
export type DropTarget =
  | { group: 'main' | 'pane', zone: 'tabs', at?: number }
  | { group: 'main' | 'pane', zone: 'page' }
  | { group: 'pane', zone: 'edge' }

/**
 * Halaman dari pohon dijatuhkan: ke bilah tab = tab baru; ke area halaman = mengganti
 * isi tab aktif grup itu (`main.url` diikuti router oleh UI); ke tepi kanan = grup kanan
 * baru/bertambah. Untuk grup kiri ber-`zone: 'page'`, UI cukup `router.go(url)` —
 * di sini hanya grup kanan yang berubah.
 */
export function dropPage(w: Workspace, url: string, title: string, target: DropTarget, newId: string): Transfer {
  if (target.group === 'main') {
    if (target.zone === 'page')
      return { state: w, dropped: null }
    const opened = openMain(w.main, url, title, newId)
    return { state: { ...w, main: opened.state }, dropped: opened.dropped }
  }
  if (target.zone === 'page' && paneActive(w.pane))
    return { state: { ...w, pane: paneFollow(w.pane, url, title) }, dropped: null }
  const opened = paneOpen(w.pane, url, title, newId, target.zone === 'tabs' ? target.at : undefined)
  return { state: { ...w, pane: opened.state }, dropped: opened.dropped }
}

/** Tab yang sedang dipakai sebuah grup — untuk Move/Copy into New Window. */
export function tabOf(w: Workspace, group: 'main' | 'pane', id: string): WorkspaceTab | PaneTab | undefined {
  return group === 'main' ? w.main.tabs.find(t => t.id === id) : w.pane.tabs.find(t => t.id === id)
}

/** Menutup tab sebuah grup setelah dipindah ke jendela baru (Move into New Window). */
export function closeIn(w: Workspace, group: 'main' | 'pane', id: string): Workspace {
  return group === 'main' ? { ...w, main: closeTab(w.main, id) } : { ...w, pane: paneClose(w.pane, id) }
}

/** Fitur `window.open` untuk jendela baru (bukan tab): ukuran setengah layar. */
export function newWindowFeatures(screenWidth: number, screenHeight: number): string {
  const width = Math.max(480, Math.round(screenWidth / 2))
  const height = Math.max(480, Math.round(screenHeight * 0.85))
  return `popup,width=${width},height=${height}`
}

/**
 * Tab yang baru masuk (dari grup kanan atau pohon) dipindah ke posisi jatuh `at` —
 * indeks di antara tab yang sudah ada sebelum ia masuk. Kelompok kunci tetap di kiri.
 */
export const moveTabTo = (s: WorkspaceState, id: string, at: number): WorkspaceState => moveTab(s, id, at)

export { activate }
