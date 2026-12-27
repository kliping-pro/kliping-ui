import { useRoute } from 'vitepress'
import { nextTick, onMounted, ref, watch } from 'vue'
import type { Arrival } from './origin'
import { readArrival } from './origin'

/**
 * Asal kedatangan di halaman dokumentasi (`?from=saved|explore&…`), untuk chip
 * "← Back to …" — dibawa lewat URL, tidak ditebak dari riwayat peramban
 * (KLIPING-ROADMAP-UI.md › Peta navigasi UI-6, aturan 1).
 *
 * Datang dengan `#bagian`: heading tujuannya disorot sesaat, supaya
 * mata langsung menemukan tempat berhenti membaca.
 */
const FLASH_CLASS = 'kliping-flash'
const FLASH_MS = 2200

function flash(hash: string) {
  let id = ''
  try {
    id = decodeURIComponent(hash.replace(/^#/, ''))
  }
  catch {
    return
  }
  const target = id ? document.getElementById(id) : null
  if (!target)
    return
  target.classList.remove(FLASH_CLASS)
  // Paksa reflow supaya animasi mulai ulang bila kelasnya baru saja dilepas.
  void target.offsetWidth
  target.classList.add(FLASH_CLASS)
  window.setTimeout(() => target.classList.remove(FLASH_CLASS), FLASH_MS)
}

export function useArrival() {
  const route = useRoute()
  const arrival = ref<Arrival>({ from: null, project: '', section: '', item: '' })

  const read = async () => {
    arrival.value = readArrival(window.location.search)
    if (arrival.value.from && window.location.hash) {
      await nextTick()
      requestAnimationFrame(() => flash(window.location.hash))
    }
  }

  onMounted(read)
  watch(() => route.path, () => {
    if (typeof window !== 'undefined')
      read()
  })

  return arrival
}
