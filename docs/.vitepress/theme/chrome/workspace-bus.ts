import type { PaneGroup } from './workspace-groups'
import type { SplitState } from './split-view'
import { toast } from 'vue-sonner'
import { computed, ref } from 'vue'
import { SPLIT_KEY } from './split-view'
import { emptyPane, GROUP_TABS, paneActive, paneFollow, paneOpen, restorePane } from './workspace-groups'

/**
 * Permintaan "Open in New Tab" dari luar bilah tab (menu konteks pohon, UI-7.5).
 * `WorkspaceTabs` mengamatinya, membuka tabnya, lalu mengosongkannya lagi.
 */
export const tabRequest = ref<{ url: string, title: string } | null>(null)

export function openInNewTab(url: string, title: string) {
  tabRequest.value = { url, title }
}

/**
 * Reveal in Explorer (menu tab): pohon dokumentasi yang terlihat menyorot dan
 * memfokuskan baris halaman aktif, lalu mengosongkan tanda ini.
 */
export const revealPending = ref(false)

/** Dialog Keyboard Shortcuts (UI-7.8): Alt+/, `?`, atau tombol keyboard di bilah tab. */
export const shortcutsOpen = ref(false)

/** Bilah tab hanya ada di desktop (`lg`); di bawahnya menu tidak menawarkan tab. */
export const hasTabBar = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches

/** Tautan lengkap halaman, untuk Copy Link. */
export const absoluteUrl = (href: string) => new URL(href, window.location.origin).href

/** Halaman ini sedang tampil di panel split (iframe `?pane=1`). */
export const isPane = () => typeof document !== 'undefined' && document.documentElement.hasAttribute('data-pane')

/**
 * Grup kanan (UI-7.6 → 7.10): panel split dengan tab sendiri. Dimuat dari
 * `localStorage` setelah terpasang (`loadSplit`), jadi render server dan render
 * pertama selalu tanpa split. `split` = tab aktif grup kanan (bentuk lama, dipakai
 * shell, SplitDown, dan pintasan) — null bila grup kanan kosong.
 */
export const pane = ref<PaneGroup>(emptyPane())
export const split = computed<SplitState | null>(() => {
  const tab = paneActive(pane.value)
  return tab ? { url: tab.url, title: tab.title } : null
})

const newId = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)

function storeSplit() {
  try {
    if (pane.value.tabs.length)
      localStorage.setItem(SPLIT_KEY, JSON.stringify(pane.value))
    else
      localStorage.removeItem(SPLIT_KEY)
  }
  catch {}
}

export function setPane(next: PaneGroup) {
  pane.value = next
  storeSplit()
}

export function loadSplit() {
  try {
    pane.value = restorePane(JSON.parse(localStorage.getItem(SPLIT_KEY) ?? 'null'), newId)
  }
  catch {
    pane.value = emptyPane()
  }
}

/**
 * Batas 8 tab per grup (7.10): tab yang tertutup karenanya diberitahukan, dengan
 * tombol untuk membukanya lagi — tidak pernah hilang diam-diam.
 */
export function notifyDropped(dropped: { url: string, title: string } | null, reopen: () => void) {
  if (dropped)
    toast(`Closed “${dropped.title}” — ${GROUP_TABS} tabs per group`, { action: { label: 'Reopen', onClick: reopen } })
}

/** Open to the Side / Split Right: halaman ini jadi tab baru grup kanan. */
export function openToSide(url: string, title: string, at?: number) {
  const r = paneOpen(pane.value, url, title, newId(), at)
  setPane(r.state)
  notifyDropped(r.dropped, () => r.dropped && openToSide(r.dropped.url, r.dropped.title))
}

/** Panel melapor halamannya berganti (navigasi di dalam iframe). */
export function paneNavigated(state: SplitState) {
  if (pane.value.tabs.length)
    setPane(paneFollow(pane.value, state.url, state.title))
}

/** Menutup seluruh grup kanan. */
export function closeSplit() {
  setPane(emptyPane())
}
