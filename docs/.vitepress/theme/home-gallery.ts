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
 * "Charts by family" di shadcn.io. Kisi Home 4 kolom (lg), 2 kolom di layar yang
 * lebih sempit, jadi tiap sel pengisi diberi breakpoint terkecil tempat ia
 * dibutuhkan: `sm` tampil di 2 dan 4 kolom, `lg` hanya di 4 kolom.
 */
export function fillerBreakpoints(count: number): ('sm' | 'lg')[] {
  const forFour = (4 - count % 4) % 4
  const forTwo = (2 - count % 2) % 2
  return Array.from({ length: forFour }, (_, i) => (i < forTwo ? 'sm' : 'lg'))
}
