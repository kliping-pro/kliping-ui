/**
 * Logika murni tab workspace ala VS Code (UI-7.4) — tanpa Vue, mudah diuji.
 *
 * Tab = URL halaman dokumentasi (jalur + query, mis. `?view=markdown`), bukan
 * komponen hidup: tab aktif adalah rute VitePress sekarang, pindah tab =
 * `router.go(url)` + pulihkan posisi gulirnya. Navigasi biasa (tautan, pohon)
 * mengganti isi tab aktif; tab baru dibuka lewat `+`, seret dari pohon, atau
 * Duplicate (7.5). Maks 8 tab (mode Workspace 7.10, `workspace-groups.ts`).
 */

export interface WorkspaceTab {
  id: string
  /** Pathname + query (tanpa `#bagian`). */
  url: string
  title: string
  /** Posisi gulir terakhir tab ini. */
  scrollY: number
  pinned?: boolean
}

export interface WorkspaceState {
  tabs: WorkspaceTab[]
  active: string | null
  /** Tab yang baru ditutup, terbaru di depan — untuk Reopen Closed Tab (7.5). */
  closed: WorkspaceTab[]
}

export const STORAGE_KEY = 'kliping:v1:workspace-tabs'
export const MAX_TABS = 8
export const MAX_CLOSED = 10

/** Parameter sesaat yang tidak ikut menjadi identitas tab. */
const TRANSIENT = ['from', 'project', 'section', 'item', 'pane']

export function tabUrl(pathname: string, search = ''): string {
  const params = new URLSearchParams(search)
  for (const key of TRANSIENT)
    params.delete(key)
  const query = params.toString()
  return `${pathname.replace(/\.html$/, '')}${query ? `?${query}` : ''}`
}

export const emptyState = (): WorkspaceState => ({ tabs: [], active: null, closed: [] })

export const activeTab = (s: WorkspaceState) => s.tabs.find(t => t.id === s.active)

/** Tab yang dikunci selalu berkumpul di kiri (urutan di dalam kelompok tetap). */
const pinnedFirst = (tabs: WorkspaceTab[]) => [...tabs.filter(t => t.pinned), ...tabs.filter(t => !t.pinned)]

/** Tab yang tidak dikunci (pin) dan bukan tab aktif, paling kiri dulu — yang dibuang saat penuh. */
function trim(s: WorkspaceState): WorkspaceState {
  const tabs = [...s.tabs]
  while (tabs.length > MAX_TABS) {
    const i = tabs.findIndex(t => !t.pinned && t.id !== s.active)
    if (i < 0)
      break
    tabs.splice(i, 1)
  }
  return { ...s, tabs }
}

/** Setelah rute berganti: tab aktif mengikuti halaman (dibuat bila belum ada tab). */
export function follow(s: WorkspaceState, url: string, title: string, newId: string): WorkspaceState {
  const current = activeTab(s)
  if (!current)
    return { ...s, tabs: [...s.tabs, { id: newId, url, title, scrollY: 0 }], active: newId }
  if (current.url === url && current.title === title)
    return s
  return { ...s, tabs: s.tabs.map(t => (t.id === current.id ? { ...t, url, title, scrollY: t.url === url ? t.scrollY : 0 } : t)) }
}

/** Membuka tab baru tepat di kanan tab aktif dan mengaktifkannya. */
export function openTab(s: WorkspaceState, url: string, title: string, newId: string): WorkspaceState {
  const i = s.tabs.findIndex(t => t.id === s.active)
  const tabs = [...s.tabs]
  tabs.splice(i < 0 ? tabs.length : i + 1, 0, { id: newId, url, title, scrollY: 0 })
  return trim({ ...s, tabs: pinnedFirst(tabs), active: newId })
}

export function activate(s: WorkspaceState, id: string): WorkspaceState {
  return s.tabs.some(t => t.id === id) ? { ...s, active: id } : s
}

export function setScroll(s: WorkspaceState, id: string, scrollY: number): WorkspaceState {
  return { ...s, tabs: s.tabs.map(t => (t.id === id ? { ...t, scrollY: Math.max(0, Math.round(scrollY)) } : t)) }
}

/**
 * Menutup tab. Bila yang ditutup tab aktif, tetangga kanan (atau kiri) menjadi
 * aktif. Tab terakhir tidak bisa ditutup — workspace selalu punya satu tab.
 */
export function closeTab(s: WorkspaceState, id: string): WorkspaceState {
  const i = s.tabs.findIndex(t => t.id === id)
  if (i < 0 || s.tabs.length === 1)
    return s
  const tabs = s.tabs.filter(t => t.id !== id)
  const active = s.active === id ? (tabs[i] ?? tabs[i - 1]).id : s.active
  return { tabs, active, closed: [s.tabs[i], ...s.closed].slice(0, MAX_CLOSED) }
}

/** Memindahkan tab ke posisi `to` (seret di bilah tab). */
export function moveTab(s: WorkspaceState, id: string, to: number): WorkspaceState {
  const from = s.tabs.findIndex(t => t.id === id)
  if (from < 0)
    return s
  const tabs = [...s.tabs]
  const [tab] = tabs.splice(from, 1)
  tabs.splice(Math.max(0, Math.min(tabs.length, to)), 0, tab)
  return { ...s, tabs: pinnedFirst(tabs) }
}

/** Menutup sekumpulan tab sekaligus; tab aktif yang ikut tertutup diganti `fallback`. */
function closeMany(s: WorkspaceState, drop: (t: WorkspaceTab, i: number) => boolean, fallback: string): WorkspaceState {
  const gone = s.tabs.filter(drop)
  if (!gone.length)
    return s
  const tabs = s.tabs.filter((t, i) => !drop(t, i))
  const active = tabs.some(t => t.id === s.active) ? s.active : fallback
  return { tabs, active, closed: [...gone.reverse(), ...s.closed].slice(0, MAX_CLOSED) }
}

/** Close Others: tab yang dikunci tetap. */
export function closeOthers(s: WorkspaceState, id: string): WorkspaceState {
  return s.tabs.some(t => t.id === id) ? closeMany(s, t => t.id !== id && !t.pinned, id) : s
}

/** Close to the Right: tab yang dikunci tetap. */
export function closeRight(s: WorkspaceState, id: string): WorkspaceState {
  const at = s.tabs.findIndex(t => t.id === id)
  return at < 0 ? s : closeMany(s, (t, i) => i > at && !t.pinned, id)
}

/** Reopen Closed Tab: tab terakhir yang ditutup kembali di kanan tab aktif, dengan posisi gulirnya. */
export function reopenClosed(s: WorkspaceState, newId: string): WorkspaceState {
  const [last, ...closed] = s.closed
  if (!last)
    return s
  return setScroll(openTab({ ...s, closed }, last.url, last.title, newId), newId, last.scrollY)
}

/** Duplicate: salinan tab (termasuk posisi gulirnya) di kanannya, lalu aktif. */
export function duplicateTab(s: WorkspaceState, id: string, newId: string): WorkspaceState {
  const tab = s.tabs.find(t => t.id === id)
  if (!tab)
    return s
  return setScroll(openTab(activate(s, id), tab.url, tab.title, newId), newId, tab.scrollY)
}

/** Pin / Unpin: tab dikunci pindah ke ujung kelompok kunci, dilepas pindah ke awal kelompok biasa. */
export function togglePin(s: WorkspaceState, id: string): WorkspaceState {
  const tab = s.tabs.find(t => t.id === id)
  if (!tab)
    return s
  const { pinned: _, ...rest } = tab
  const next: WorkspaceTab = tab.pinned ? rest : { ...rest, pinned: true }
  const others = s.tabs.filter(t => t.id !== id)
  const split = others.filter(t => t.pinned).length
  return { ...s, tabs: [...others.slice(0, split), next, ...others.slice(split)] }
}

/** Membaca keadaan tersimpan; data rusak menjadi workspace kosong. */
export function restore(raw: unknown): WorkspaceState {
  const r = raw as Partial<WorkspaceState> | null
  if (!r || typeof r !== 'object' || !Array.isArray(r.tabs))
    return emptyState()
  const valid = (t: unknown): t is WorkspaceTab => {
    const x = t as WorkspaceTab
    return !!x && typeof x.id === 'string' && typeof x.url === 'string' && x.url.startsWith('/') && typeof x.title === 'string'
  }
  const clean = (t: WorkspaceTab): WorkspaceTab => ({ id: t.id, url: t.url, title: t.title.slice(0, 120), scrollY: Number.isFinite(t.scrollY) ? Math.max(0, t.scrollY) : 0, ...(t.pinned ? { pinned: true } : {}) })
  const seen = new Set<string>()
  const tabs = r.tabs.filter(valid).filter(t => !seen.has(t.id) && seen.add(t.id)).slice(0, MAX_TABS).map(clean)
  const closed = Array.isArray(r.closed) ? r.closed.filter(valid).slice(0, MAX_CLOSED).map(clean) : []
  const active = tabs.some(t => t.id === r.active) ? r.active! : tabs[0]?.id ?? null
  return { tabs, active, closed }
}

/**
 * Halaman pertama setelah memuat ulang / membuka tautan: tab yang URL-nya sama
 * diaktifkan; halaman yang belum punya tab dibuka di tab baru — tab aktif yang
 * tersimpan tidak ditimpa.
 */
export function arrive(s: WorkspaceState, url: string, title: string, newId: string): WorkspaceState {
  const match = s.tabs.find(t => t.url === url)
  if (match)
    return { ...s, tabs: s.tabs.map(t => (t.id === match.id ? { ...t, title } : t)), active: match.id }
  return s.tabs.length ? openTab(s, url, title, newId) : follow(s, url, title, newId)
}

/** Tab tetangga dari tab aktif (`1` kanan, `-1` kiri), berputar di ujung — Alt+] / Alt+[. */
export function neighbour(s: WorkspaceState, dir: 1 | -1): WorkspaceTab | undefined {
  const i = s.tabs.findIndex(t => t.id === s.active)
  if (i < 0 || s.tabs.length < 2)
    return undefined
  return s.tabs[(i + dir + s.tabs.length) % s.tabs.length]
}

/** Menggeser tab aktif satu langkah, tetap di dalam kelompoknya (terkunci / biasa). */
export function shiftActive(s: WorkspaceState, dir: 1 | -1): WorkspaceState {
  const i = s.tabs.findIndex(t => t.id === s.active)
  const j = i + dir
  if (i < 0 || j < 0 || j >= s.tabs.length || !!s.tabs[j].pinned !== !!s.tabs[i].pinned)
    return s
  return moveTab(s, s.tabs[i].id, j)
}

/**
 * Close All (seperti VS Code, tapi workspace selalu punya satu tab): semua tab
 * biasa ditutup, tab terkunci tetap. Tanpa tab terkunci, tab aktif yang tersisa.
 */
export function closeAll(s: WorkspaceState): WorkspaceState {
  const pinned = s.tabs.filter(t => t.pinned)
  const keep = pinned.length ? pinned[0].id : s.active
  if (!keep)
    return s
  return closeMany(s, t => !t.pinned && (pinned.length > 0 || t.id !== s.active), keep)
}

