import type { WorkspaceState, WorkspaceTab } from './workspace-tabs'
import { useData, useRoute, useRouter, withBase } from 'vitepress'
import { computed, nextTick, ref, watch } from 'vue'
import { DOCS_HEADER, sectionOf } from './docs-sections'
import { searchOpen } from './search-state'
import { isPane, notifyDropped, pane, revealPending, setPane, tabRequest } from './workspace-bus'
import { mainToPane, moveTabTo, openMain, paneToMain } from './workspace-groups'
export { describeTab } from './tab-switcher'
import { activate, activeTab, arrive, closeTab, emptyState, follow, restore, setScroll, STORAGE_KEY, tabUrl } from './workspace-tabs'

/**
 * Workspace bersama (UI-7.4–7.7): satu keadaan tab untuk bilah tab desktop
 * (`WorkspaceTabs`) dan pengalih kartu HP (`TabSwitcher`) — seperti VS Code,
 * yang menampilkan editor terbuka yang sama di bilah tab dan *Open Editors*.
 *
 * Keadaan hidup di modul (satu per jendela). `start()` dipanggil sekali oleh
 * komponen yang memasangnya (`WorkspaceTabs`, yang ada di semua lebar layar),
 * `stop()` saat komponennya dilepas. Di panel split (`?pane=1`) workspace tidak
 * dimulai, jadi iframe tidak pernah menyentuh tab tersimpan.
 */
const state = ref<WorkspaceState>(emptyState())
const ready = ref(false)
/** Selama pindah tab, gulir otomatis VitePress (ke atas) tidak dicatat. */
let switching = false
let saveTimer: ReturnType<typeof setTimeout> | undefined
let anchorTimer: ReturnType<typeof setTimeout> | undefined

const newId = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)
const here = () => tabUrl(window.location.pathname, window.location.search)

export const iconOf = (tab: WorkspaceTab) => (sectionOf(tab.url) ?? DOCS_HEADER).icon

function persist() {
  clearTimeout(saveTimer)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.value))
  }
  catch {}
}

function save(next: WorkspaceState) {
  state.value = next
  clearTimeout(saveTimer)
  saveTimer = setTimeout(persist, 250)
}

function onScroll() {
  if (!switching && state.value.active)
    save(setScroll(state.value, state.value.active, window.scrollY))
}

export function useWorkspace() {
  const { page } = useData()
  const route = useRoute()
  const router = useRouter()
  const title = () => String(page.value.title || page.value.frontmatter?.title || here())

  /** Memuat halaman tab dan memulihkan posisi gulirnya. */
  async function load(tab: WorkspaceTab) {
    switching = true
    save(activate(state.value, tab.id))
    try {
      if (tab.url !== here())
        await router.go(withBase(tab.url))
      await nextTick()
      // Isi yang tumbuh belakangan di atas layar (pratinjau, lencana) jangan
      // menggeser posisi yang dipulihkan: scroll anchoring dimatikan sebentar.
      const root = document.documentElement
      root.style.overflowAnchor = 'none'
      clearTimeout(anchorTimer)
      anchorTimer = setTimeout(() => root.style.removeProperty('overflow-anchor'), 1500)
      window.scrollTo({ top: tab.scrollY, behavior: 'instant' })
      // Judul tab diperbarui bila halamannya berganti nama sejak disimpan.
      save(follow(state.value, here(), title(), newId()))
    }
    finally {
      switching = false
    }
  }

  /** Menerapkan perubahan; bila tab aktifnya berganti, halamannya dimuat. */
  function change(next: WorkspaceState) {
    const before = state.value.active
    save(next)
    const tab = activeTab(next)
    if (tab && (tab.id !== before || tab.url !== here()))
      void load(tab)
  }

  /** Tab baru di grup kiri dengan batas 8 (7.10) — tab yang tertutup diberitahukan. */
  function openLimited(url: string, title: string, at?: number) {
    const r = openMain(state.value, url, title, newId())
    const opened = r.state.active!
    change(at === undefined ? r.state : moveTabTo(r.state, opened, at))
    notifyDropped(r.dropped, () => r.dropped && openLimited(r.dropped.url, r.dropped.title))
  }

  /** Tab grup kiri → grup kanan (`copy` = Alt). */
  function toPane(id: string, copy = false, at?: number) {
    const r = mainToPane({ main: state.value, pane: pane.value }, id, newId(), copy, at)
    setPane(r.state.pane)
    change(r.state.main)
    notifyDropped(r.dropped, () => {})
  }

  /** Tab grup kanan → grup kiri (`copy` = Alt), lalu dipindah ke posisi `at`. */
  function fromPane(id: string, copy = false, at?: number) {
    const r = paneToMain({ main: state.value, pane: pane.value }, id, newId(), copy)
    setPane(r.state.pane)
    change(at === undefined ? r.state.main : moveTabTo(r.state.main, r.state.main.active!, at))
    notifyDropped(r.dropped, () => {})
  }

  const stops: (() => void)[] = []

  function start() {
    if (isPane() || ready.value)
      return
    let stored: unknown = null
    try {
      stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    }
    catch {}
    state.value = arrive(restore(stored), here(), title(), newId())
    persist()
    ready.value = true
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pagehide', persist)
    stops.push(
      watch(() => route.path, () => {
        if (!switching)
          save(follow(state.value, here(), title(), newId()))
      }, { flush: 'post' }),
      watch(tabRequest, (request) => {
        if (!request)
          return
        tabRequest.value = null
        openLimited(request.url, request.title)
      }, { immediate: true }),
    )
  }

  function stop() {
    if (!ready.value)
      return
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('pagehide', persist)
    stops.splice(0).forEach(fn => fn())
    persist()
    ready.value = false
  }

  return {
    state,
    ready,
    tabs: computed(() => (ready.value ? state.value.tabs : [])),
    newId,
    start,
    stop,
    save,
    change,
    show: (tab: WorkspaceTab) => {
      if (tab.id !== state.value.active)
        void load(tab)
    },
    close: (tab: WorkspaceTab) => change(closeTab(state.value, tab.id)),
    /** Tab baru (salinan halaman ini) lalu pencarian — halaman yang dipilih mengisinya. */
    newTab: () => {
      const r = openMain(state.value, here(), title(), newId())
      save(r.state)
      notifyDropped(r.dropped, () => r.dropped && openLimited(r.dropped.url, r.dropped.title))
      searchOpen.value = true
    },
    openLimited,
    toPane,
    fromPane,
    /** Aksi menu pada satu tab (`closeOthers`, `togglePin`, …). */
    run: (action: (s: WorkspaceState, id: string, newId: string) => WorkspaceState, tab: WorkspaceTab) =>
      change(action(state.value, tab.id, newId())),
    /**
     * Reveal in Explorer: buka tab itu (pohon hanya memuat bagian halaman aktif),
     * lalu minta pohon yang terlihat menyorot barisnya — di HP panel pohon dibuka.
     */
    reveal: async (tab: WorkspaceTab) => {
      if (tab.id !== state.value.active)
        await load(tab)
      revealPending.value = true
    },
  }
}
