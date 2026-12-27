import { useRoute } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, readonly, ref, watch } from 'vue'
import { klipingAdd } from '../kliping-command.mjs'
import type { SavedEntry } from './saved-store'
import { LEGACY_STORAGE_KEY, mergeLegacy, NOTE_MAX, PROJECT_MAX, readStored, STORAGE_KEY } from './saved-store'

/**
 * Daftar "Saved": item registry yang disimpan pembaca dari halaman mana pun,
 * dibuka lagi tepat di bagian tempat ia berhenti, dan dipasang sekaligus
 * dengan satu perintah per Project. Penerus keranjang "Start setup".
 *
 * Satu keadaan untuk seluruh situs, disimpan di `localStorage` (gagal aman:
 * tanpa penyimpanan, daftar tetap bekerja selama halaman terbuka) dan ikut
 * berubah di tab lain lewat event `storage`. Server dan render pertama selalu
 * melihat daftar kosong — isinya baru dibaca setelah terpasang — jadi hidrasi
 * tidak pernah berselisih. Item yang sudah tidak ada di registry dibuang saat
 * peta halaman (`saved-pages.data.ts`) selesai dimuat.
 */

const entries = ref<SavedEntry[]>([])
const pages = ref<Record<string, string | null> | null>(null)
let started = false

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.value))
  }
  catch {}
}

function load() {
  let stored: string | null = null
  let legacy: string | null = null
  try {
    stored = localStorage.getItem(STORAGE_KEY)
    legacy = localStorage.getItem(LEGACY_STORAGE_KEY)
  }
  catch {}
  entries.value = readStored(stored)
  if (legacy !== null) {
    // Keranjang lama dipindahkan sekali, lalu kuncinya dihapus.
    entries.value = mergeLegacy(entries.value, legacy)
    save()
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY)
    }
    catch {}
  }
  prune()
}

function prune() {
  if (!pages.value)
    return
  const kept = entries.value.filter(e => e.name in pages.value!)
  if (kept.length !== entries.value.length) {
    entries.value = kept
    save()
  }
}

function start() {
  if (started || typeof window === 'undefined')
    return
  started = true
  load()
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY)
      load()
  })
  // Dimuat malas: peta halaman cuma dibutuhkan halaman yang memakai daftar ini.
  import('./saved-pages.data').then((module) => {
    pages.value = module.data
    prune()
  })
}

function update(name: string, change: (entry: SavedEntry) => SavedEntry) {
  entries.value = entries.value.map(e => (e.name === name ? change(e) : e))
  save()
}

/**
 * Id heading terakhir yang sudah dilewati pembaca di isi halaman dokumentasi —
 * bagian tempat ia sedang membaca. Kosong bila masih di atas heading pertama.
 */
export function currentAnchor(offset = 120): string | undefined {
  if (typeof document === 'undefined')
    return undefined
  let anchor: string | undefined
  for (const heading of document.querySelectorAll<HTMLElement>('.vp-doc h2[id], .vp-doc h3[id]')) {
    if (heading.getBoundingClientRect().top <= offset)
      anchor = heading.id
    else
      break
  }
  return anchor
}

/**
 * Bagian terakhir yang dibaca selama kunjungan halaman ini. Tombol Save ada di
 * atas halaman: saat pembaca naik untuk menekannya, `currentAnchor()` sudah
 * kosong — yang disimpan adalah bagian terakhir yang benar-benar ia lewati.
 * Dipasang oleh tombol Save di halaman dokumentasi item (`withAnchor`). Kerangka
 * halaman (dan tombolnya) tetap terpasang saat pindah halaman, jadi ingatannya
 * dikosongkan setiap rute berganti.
 */
export function useReadingPosition() {
  const last = ref<string | undefined>()
  let frame = 0
  const route = useRoute()
  watch(() => route.path, () => {
    last.value = undefined
  })
  const onScroll = () => {
    if (frame)
      return
    frame = requestAnimationFrame(() => {
      frame = 0
      last.value = currentAnchor() ?? last.value
    })
  }
  onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', onScroll)
    cancelAnimationFrame(frame)
  })
  /** The section being read now, else the last one passed during this visit. */
  return () => currentAnchor() ?? last.value
}

export function useSaved() {
  onMounted(start)

  const has = (name: string) => entries.value.some(e => e.name === name)

  const add = (name: string, anchor?: string) => {
    if (has(name))
      return
    entries.value = [...entries.value, { name, savedAt: Date.now(), ...(anchor ? { anchor } : {}) }]
    save()
  }
  const remove = (name: string) => {
    entries.value = entries.value.filter(e => e.name !== name)
    save()
  }

  return {
    entries: readonly(entries),
    count: computed(() => entries.value.length),
    /** Whether the page map has loaded (item checks are false until then). */
    ready: computed(() => pages.value !== null),
    /** Whether `name` is a registry item (false until the page map has loaded). */
    isItem: (name: string) => !!pages.value && name in pages.value,
    /** Documentation page of `name`, or null when it has none. */
    pageOf: (name: string) => pages.value?.[name] ?? null,
    has,
    add,
    remove,
    toggle: (name: string, anchor?: string) => (has(name) ? remove(name) : add(name, anchor)),
    /** Saves every name that is not saved yet, under `project`. */
    addMany: (names: readonly string[], project = '') => {
      const now = Date.now()
      const fresh = names.filter(n => !has(n) && (!pages.value || n in pages.value))
      entries.value = [...entries.value, ...fresh.map(name => ({ name, savedAt: now, ...(project ? { project } : {}) }))]
      save()
      return fresh.length
    },
    setProject: (name: string, project: string) => update(name, (e) => {
      const { project: _, ...rest } = e
      const value = project.trim().slice(0, PROJECT_MAX)
      return value ? { ...rest, project: value } : rest
    }),
    setNote: (name: string, note: string) => update(name, (e) => {
      const { note: _, ...rest } = e
      const value = note.trim().slice(0, NOTE_MAX)
      return value ? { ...rest, note: value } : rest
    }),
    clear: () => {
      entries.value = []
      save()
    },
    commandFor: (list: readonly SavedEntry[]) => klipingAdd(list.map(e => e.name)),
  }
}
