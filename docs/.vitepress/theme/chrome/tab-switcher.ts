/**
 * Pengalih kartu HP (UI-7.7) dan split atas–bawah — logika murni.
 *
 * Kartu digeser kiri/kanan oleh gulir asli peramban (scroll-snap); gerakan
 * vertikal ditangani sendiri: geser ke atas melewati ambang menutup tab, seperti
 * *Recent apps* Android.
 */

import type { WorkspaceTab } from './workspace-tabs'
import { DOCS_HEADER, sectionOf } from './docs-sections'

/** Jarak geser ke atas (px) yang menutup kartu. */
export const SWIPE_CLOSE = 96
/** Gerakan di bawah ini belum dianggap geser (masih ketukan). */
export const SWIPE_SLOP = 10

export type SwipeIntent = 'pending' | 'vertical' | 'horizontal'

/** Arah gerakan diputuskan sekali, setelah melewati `SWIPE_SLOP`. */
export function swipeIntent(dx: number, dy: number): SwipeIntent {
  if (Math.abs(dx) < SWIPE_SLOP && Math.abs(dy) < SWIPE_SLOP)
    return 'pending'
  return Math.abs(dy) > Math.abs(dx) ? 'vertical' : 'horizontal'
}

/** Geser vertikal: kartu hanya ikut ke atas; ke bawah tertahan (sedikit lentur). */
export const cardOffset = (dy: number) => (dy < 0 ? dy : dy / 4)

/** Kartu ditutup bila digeser cukup jauh ke atas dan boleh ditutup. */
export const shouldClose = (dy: number, closable: boolean) => closable && dy <= -SWIPE_CLOSE

/** Tinggi panel bawah split HP, dalam persen tinggi layar. */
export const PANE_HEIGHT_KEY = 'kliping:v1:split-height'
export const PANE_HEIGHT_MIN = 25
export const PANE_HEIGHT_MAX = 75
export const PANE_HEIGHT_DEFAULT = 45
export const PANE_HEIGHT_STEP = 5

export function clampPaneHeight(value: number): number {
  if (!Number.isFinite(value))
    return PANE_HEIGHT_DEFAULT
  return Math.round(Math.min(PANE_HEIGHT_MAX, Math.max(PANE_HEIGHT_MIN, value)))
}

/** Tinggi (persen) dari posisi jari: panel bawah = jarak dari jari ke dasar layar. */
export const heightFromPointer = (clientY: number, viewportHeight: number) =>
  clampPaneHeight(((viewportHeight - clientY) / viewportHeight) * 100)

/** Keterangan tab ala VS Code (folder di samping nama berkas): bagian + mode tampilan. */
export function describeTab(tab: WorkspaceTab): string {
  const [path, query = ''] = tab.url.split('?')
  const section = (sectionOf(path) ?? DOCS_HEADER).title
  const view = new URLSearchParams(query).get('view')
  return view && view !== 'page' ? `${section} · ${view[0].toUpperCase()}${view.slice(1)}` : section
}
