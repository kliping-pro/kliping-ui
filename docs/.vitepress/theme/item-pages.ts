/**
 * Halaman dokumentasi tiap item registry, dipakai daftar Saved untuk membuka
 * item yang disimpan. Kandidat diperiksa berurutan dan yang pertama ada di
 * disk yang menang: halaman komponen, hook/lib, lalu halaman *dokumentasi*
 * block/varian/grafik (`/blocks/docs/x`, bukan halaman pratinjau `/blocks/x`).
 * Item tanpa halaman (mis. `highlight-code`) bernilai `null` — tidak ada tautan
 * yang menuju 404.
 */
export const PAGE_CANDIDATES = [
  '/components/{name}',
  '/hooks/{name}',
  '/blocks/docs/{name}',
  '/variants/docs/{name}',
  '/charts/docs/{name}',
] as const

export function resolveItemPages(names: readonly string[], pageExists: (path: string) => boolean): Record<string, string | null> {
  const out: Record<string, string | null> = {}
  for (const name of names) {
    out[name] = PAGE_CANDIDATES.map(c => c.replace('{name}', name)).find(pageExists) ?? null
  }
  return out
}
