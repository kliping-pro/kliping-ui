/**
 * Lebar pohon dokumentasi yang bisa diseret (UI-7.2), dalam px.
 *
 * Lebarnya hidup di variabel CSS `--docs-tree-width` pada `<html>`, bukan di
 * keadaan Vue: skrip kecil di `<head>` (`TREE_WIDTH_SCRIPT`) memasang nilai
 * tersimpan sebelum halaman digambar, jadi tidak ada lompatan tata letak dan HTML
 * server tetap sama dengan render pertama peramban (tanpa hydration mismatch).
 */
export const TREE_WIDTH_KEY = 'kliping:v1:docs-tree-width'
export const TREE_WIDTH_MIN = 208
export const TREE_WIDTH_MAX = 480
export const TREE_WIDTH_DEFAULT = 256
export const TREE_WIDTH_STEP = 16

export function clampWidth(value: number): number {
  if (!Number.isFinite(value))
    return TREE_WIDTH_DEFAULT
  return Math.round(Math.min(TREE_WIDTH_MAX, Math.max(TREE_WIDTH_MIN, value)))
}

/** Lebar tersimpan, atau `null` bila tidak ada / rusak. */
export function readWidth(stored: string | null): number | null {
  if (stored === null)
    return null
  const n = Number(stored)
  return Number.isFinite(n) && n > 0 ? clampWidth(n) : null
}

/** Skrip `<head>`: dijalankan sebelum hidrasi; gagal diam-diam (mode privat). */
export const TREE_WIDTH_SCRIPT = `try{var w=Number(localStorage.getItem(${JSON.stringify(TREE_WIDTH_KEY)}));if(w>0)document.documentElement.style.setProperty('--docs-tree-width',Math.min(${TREE_WIDTH_MAX},Math.max(${TREE_WIDTH_MIN},Math.round(w)))+'px')}catch(e){}`

export function applyWidth(width: number) {
  document.documentElement.style.setProperty('--docs-tree-width', `${clampWidth(width)}px`)
}

export function saveWidth(width: number | null) {
  try {
    if (width === null)
      localStorage.removeItem(TREE_WIDTH_KEY)
    else
      localStorage.setItem(TREE_WIDTH_KEY, String(clampWidth(width)))
  }
  catch {}
}
