/**
 * Pintasan keyboard workspace (UI-7.8) — logika murni.
 *
 * Mengikuti VS Code, tapi dengan `Alt` karena `Ctrl+W` / `Ctrl+Tab` / `Ctrl+T`
 * milik peramban. Huruf yang dipakai peramban bersama `Alt` dihindari:
 * F/E (menu Chrome di Windows), D (bilah alamat), menu Firefox (F E V S B T H),
 * Alt+angka (pindah tab peramban di Linux), Alt+←/→ (kembali/maju), dan
 * Shift+Alt+T (Chrome: fokus ke bilah alat) — jadi Reopen = Alt+Shift+W.
 *
 * Dicocokkan lewat `event.code` (tombol fisik): di macOS Option+W menghasilkan
 * `key` "∑". `Ctrl`/`⌘` harus lepas, jadi AltGr (= Ctrl+Alt di Windows) yang
 * dipakai mengetik `[`, `]`, `\` di keyboard Eropa tidak ikut tertangkap.
 */

export type ShortcutId = 'close' | 'reopen' | 'next' | 'previous' | 'moveRight' | 'moveLeft' | 'pin' | 'newTab' | 'split' | 'help'

export interface Shortcut {
  id: ShortcutId
  /** `KeyboardEvent.code` tombolnya. */
  code: string
  shift?: boolean
  /** Tombol yang ditampilkan (tanpa pengubah). */
  key: string
  /** Penjelasan untuk halaman bantuan (Inggris, teks UI). */
  label: string
}

export const SHORTCUTS: Shortcut[] = [
  { id: 'next', code: 'BracketRight', key: ']', label: 'Next tab' },
  { id: 'previous', code: 'BracketLeft', key: '[', label: 'Previous tab' },
  { id: 'moveRight', code: 'BracketRight', shift: true, key: ']', label: 'Move tab right' },
  { id: 'moveLeft', code: 'BracketLeft', shift: true, key: '[', label: 'Move tab left' },
  { id: 'newTab', code: 'KeyN', key: 'N', label: 'New tab (pick a page from search)' },
  { id: 'close', code: 'KeyW', key: 'W', label: 'Close tab (pinned tabs stay)' },
  { id: 'reopen', code: 'KeyW', shift: true, key: 'W', label: 'Reopen closed tab' },
  { id: 'pin', code: 'KeyP', key: 'P', label: 'Pin / unpin tab' },
  { id: 'split', code: 'Backslash', key: '\\', label: 'Open tab to the side / close the side panel' },
  { id: 'help', code: 'Slash', key: '/', label: 'Keyboard shortcuts' },
]

export interface KeyLike {
  code: string
  key?: string
  altKey: boolean
  shiftKey: boolean
  ctrlKey: boolean
  metaKey: boolean
}

export function matchShortcut(e: KeyLike): ShortcutId | null {
  if (!e.altKey || e.ctrlKey || e.metaKey)
    return null
  return SHORTCUTS.find(s => s.code === e.code && !!s.shift === e.shiftKey)?.id ?? null
}

/** `?` tanpa pengubah juga membuka bantuan (seperti GitHub, Gmail). */
export const isHelpKey = (e: KeyLike) => e.key === '?' && !e.altKey && !e.ctrlKey && !e.metaKey

export function formatShortcut(id: ShortcutId, mac: boolean): string {
  const s = SHORTCUTS.find(x => x.id === id)
  if (!s)
    return ''
  return mac ? `⌥${s.shift ? '⇧' : ''}${s.key}` : `Alt+${s.shift ? 'Shift+' : ''}${s.key}`
}

/** Sedang mengetik: pintasan tidak boleh merebut tombolnya. */
export function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el || typeof el.closest !== 'function')
    return false
  return el.isContentEditable || !!el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]')
}

export const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform)
