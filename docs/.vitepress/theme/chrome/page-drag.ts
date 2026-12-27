import { ref } from 'vue'

/**
 * Seret halaman di mode Workspace (UI-7.10): baris pohon dan tab (kiri/kanan)
 * membawa halaman yang sama. Isi seretan disimpan di modul (satu jendela) supaya
 * `dragover` bisa memutuskan tempat jatuh — `dataTransfer.getData` baru terbaca saat
 * `drop`. `text/uri-list` tetap diisi, jadi menyeret ke luar peramban membawa tautan.
 */
export type PageSource = { group: 'tree' } | { group: 'main' | 'pane', id: string }
export interface PageDrag { url: string, title: string, source: PageSource }

export const pageDrag = ref<PageDrag | null>(null)

export function startPageDrag(event: DragEvent, drag: PageDrag, href: string) {
  pageDrag.value = drag
  const dt = event.dataTransfer
  if (dt) {
    dt.effectAllowed = 'copyMove'
    dt.setData('text/uri-list', new URL(href, window.location.origin).href)
    dt.setData('text/plain', new URL(href, window.location.origin).href)
  }
}

export function endPageDrag() {
  pageDrag.value = null
}

/** Alt saat dilepas = salin (bukan pindah) — seperti VS Code. */
export const isCopyDrop = (event: DragEvent) => event.altKey
