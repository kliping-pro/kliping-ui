/**
 * Logika murni Home (UI-9.2, kisi bergaya shadcn.io 29 Okt 2026) — mudah diuji.
 */

/** Jumlah halaman untuk `total` kartu, minimal satu. */
export function pageCount(total: number, perPage: number): number {
  return Math.max(1, Math.ceil(total / perPage))
}

/** Kartu di halaman `page` (mulai 0); halaman di luar rentang dijepit ke yang terdekat. */
export function homePage<T>(items: readonly T[], page: number, perPage: number): T[] {
  const last = pageCount(items.length, perPage) - 1
  const p = Math.min(Math.max(0, page), last)
  return items.slice(p * perPage, (p + 1) * perPage)
}

/**
 * Sel berarsir yang menggenapi baris terakhir kisi, seperti sel kosong
 * "Charts by family" di shadcn.io. Kisi Home 4 kolom (lg), 2 kolom (sm), dan
 * 1 kolom di HP, jadi tiap sel pengisi diberi breakpoint terkecil tempat ia
 * dibutuhkan: `sm` tampil di 2 dan 4 kolom, `lg` hanya di 4 kolom.
 */
export function fillerBreakpoints(count: number): ('sm' | 'lg')[] {
  const forFour = (4 - count % 4) % 4
  const forTwo = (2 - count % 2) % 2
  return Array.from({ length: forFour }, (_, i) => (i < forTwo ? 'sm' : 'lg'))
}

/** One soft patch of the background pattern; positions and radii are fractions of the field. */
export interface FieldBlob {
  /** Horizontal centre, 0–1. */
  x: number
  /** Vertical centre, 0–1. */
  y: number
  /** Horizontal radius, as a fraction of the width. */
  rx: number
  /** Vertical radius, as a fraction of the height. */
  ry: number
  /** Peak density; negative values clear the pattern, e.g. behind the heading. */
  weight: number
}

/** The pattern as two layers of text rows: marks (· : +) and the denser letters. */
export interface AsciiField {
  marks: string
  letters: string
}

/** Angka acak deterministik di [0, 1) untuk satu sel — sama di server dan peramban. */
function hash(x: number, y: number, seed: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 144269504)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

/** Derau halus (value noise) — membuat tepi tiap petak bergerigi alami, bukan elips sempurna. */
function noise(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const sx = (x - x0) ** 2 * (3 - 2 * (x - x0))
  const sy = (y - y0) ** 2 * (3 - 2 * (y - y0))
  const a = hash(x0, y0, seed)
  const b = hash(x0 + 1, y0, seed)
  const c = hash(x0, y0 + 1, seed)
  const d = hash(x0 + 1, y0 + 1, seed)
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
}

/**
 * Pola latar hero & ajakan penutup: kisi karakter monospace yang makin rapat
 * di sekitar `blobs` — titik, titik dua, plus, lalu huruf `word` yang
 * berulang per kolom di bagian terpadat. Dua lapis teks (tanda dan huruf)
 * supaya huruf bisa diberi warna lebih tegas. Deterministik: tidak ada
 * Math.random, jadi render server sama dengan peramban.
 */
export function asciiField(cols: number, rows: number, blobs: readonly FieldBlob[], word: string, seed = 7): AsciiField {
  const marks: string[] = []
  const letters: string[] = []
  for (let r = 0; r < rows; r++) {
    let markRow = ''
    let letterRow = ''
    for (let c = 0; c < cols; c++) {
      const u = cols > 1 ? c / (cols - 1) : 0
      const v = rows > 1 ? r / (rows - 1) : 0
      // Dua oktaf: yang lebar membentuk tepi petak, yang rapat memutus deret huruf.
      let density = (noise(c / 10, r / 4, seed) - 0.5) * 0.36 + (noise(c / 4, r / 1.5, seed + 2) - 0.5) * 0.3
      for (const b of blobs)
        density += b.weight * Math.exp(-(((u - b.x) / b.rx) ** 2 + ((v - b.y) / b.ry) ** 2))
      let mark = ' '
      let letter = ' '
      if (density >= 0.66)
        letter = word[c % word.length]
      else if (density >= 0.5)
        mark = '+'
      else if (density >= 0.36)
        mark = ':'
      else if (density >= 0.2 || (density >= 0.08 && hash(c, r, seed + 1) < 0.4))
        mark = '·'
      markRow += mark
      letterRow += letter
    }
    marks.push(markRow.trimEnd())
    letters.push(letterRow.trimEnd())
  }
  return { marks: marks.join('\n'), letters: letters.join('\n') }
}
