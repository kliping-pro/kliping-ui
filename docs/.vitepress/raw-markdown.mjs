// Berkas markdown mana yang disalin ke `/raw/` (sumber tombol "Copy page" dan mode
// Markdown). Dipakai config.ts (menyalin) dan scripts/check-links.mjs (memeriksa).
//
// Yang tidak disalin — selain hemat, Cloudflare Pages menolak deploy di atas 20.000
// berkas (26 Okt 2026: 20.398, deploy gagal):
//   public/   sudah tersaji apa adanya (mis. `/llms/…`)
//   _api/     potongan yang disisipkan halaman lain, bukan halaman
//   view/     kanvas pratinjau tanpa tombol Copy page

/** `rel` = jalur relatif terhadap docs/, pemisah `/`. */
export function isRawSource(rel) {
  const parts = rel.split('/')
  if (!rel.endsWith('.md') || parts.some(p => p.startsWith('.')))
    return false
  if (parts[0] === 'public' || parts[0] === 'view')
    return false
  return !parts.includes('_api')
}
