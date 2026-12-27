/**
 * Aksi di dialog pencarian (⌘K, UI-10.6) — logika murni, mudah diuji.
 *
 * Enter membuka hasil terpilih (bawaan VitePress). Bila hasil terpilih adalah
 * halaman dokumentasi sebuah item registry: ⌘/Ctrl+S menyimpan atau melepasnya
 * dari Saved, ⌘/Ctrl+C menyalin perintah pasangnya — kecuali pembaca sedang
 * menyeleksi teks di kolom cari, yang tetap disalin seperti biasa.
 */

export type SearchAction = 'save' | 'copy' | null

/** Jalur halaman dari `href` hasil pencarian: tanpa base, jangkar, dan query. */
export function resultPath(href: string, base = '/'): string {
  let path = href.split(/[?#]/)[0]
  if (base !== '/' && path.startsWith(base))
    path = `/${path.slice(base.length)}`
  return path
}

/** Aksi untuk sebuah tombol, atau null bila tombol itu bukan milik dialog ini. */
export function searchAction(e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>, hasTextSelection: boolean): SearchAction {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey)
    return null
  const key = e.key.toLowerCase()
  if (key === 's')
    return 'save'
  if (key === 'c' && !hasTextSelection)
    return 'copy'
  return null
}
