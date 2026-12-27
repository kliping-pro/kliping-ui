/**
 * Mode baca dokumentasi (UI-10.7, catatan UI-6) — ukuran huruf, lebar teks, dan
 * nada hangat, diingat per peramban. Semua lewat atribut di `<html>` yang dibaca
 * token CSS (`kliping.css`), dipasang skrip `<head>` sebelum halaman digambar —
 * sama seperti lebar pohon — jadi tanpa kedipan dan HTML server tetap sama.
 * Nada terang/malam memakai sakelar mode gelap yang sudah ada; "hangat" adalah
 * nada terang dengan latar kertas.
 */
export const READING_KEY = 'kliping:v1:reading'

export const READING_SIZES = ['sm', 'md', 'lg'] as const
export const READING_WIDTHS = ['normal', 'wide'] as const

export interface ReadingSettings {
  size: typeof READING_SIZES[number]
  width: typeof READING_WIDTHS[number]
  warm: boolean
}

export const READING_DEFAULT: ReadingSettings = { size: 'md', width: 'normal', warm: false }

/** Pengaturan tersimpan; nilai rusak atau asing diganti bawaannya. */
export function readReading(stored: string | null): ReadingSettings {
  try {
    const raw = JSON.parse(stored ?? '{}') as Partial<Record<keyof ReadingSettings, unknown>>
    return {
      size: READING_SIZES.includes(raw.size as never) ? raw.size as ReadingSettings['size'] : READING_DEFAULT.size,
      width: READING_WIDTHS.includes(raw.width as never) ? raw.width as ReadingSettings['width'] : READING_DEFAULT.width,
      warm: raw.warm === true,
    }
  }
  catch {
    return { ...READING_DEFAULT }
  }
}

/** Atribut `<html>` untuk sebuah pengaturan; bawaan = tanpa atribut. */
export function readingAttributes(s: ReadingSettings): Record<string, string | null> {
  return {
    'data-reading-size': s.size === 'md' ? null : s.size,
    'data-reading-width': s.width === 'normal' ? null : s.width,
    'data-reading-tone': s.warm ? 'warm' : null,
  }
}

/** Skrip `<head>`: dijalankan sebelum hidrasi; gagal diam-diam (mode privat). */
export const READING_SCRIPT = `try{var r=JSON.parse(localStorage.getItem(${JSON.stringify(READING_KEY)})||'{}'),h=document.documentElement;if(r.size==='sm'||r.size==='lg')h.setAttribute('data-reading-size',r.size);if(r.width==='wide')h.setAttribute('data-reading-width','wide');if(r.warm===true)h.setAttribute('data-reading-tone','warm')}catch(e){}`

export function applyReading(s: ReadingSettings) {
  for (const [name, value] of Object.entries(readingAttributes(s))) {
    if (value === null)
      document.documentElement.removeAttribute(name)
    else
      document.documentElement.setAttribute(name, value)
  }
}

export function saveReading(s: ReadingSettings) {
  try {
    localStorage.setItem(READING_KEY, JSON.stringify(s))
  }
  catch {}
}
