// Tema sorotan kode terang untuk seluruh situs: Primer `github-light-default`
// dengan dua warna diganti supaya lolos WCAG AA (4,5:1) di atas latar blok kode
// (--code) maupun baris yang disorot (--code-highlight):
//   komentar #6E7781 → #59636E (fgColor-muted Primer yang lebih baru)
//   fungsi   #8250DF (4,3:1 di baris sorotan) → #7A47D4 (4,9:1)
//
// Dipakai tiga tempat yang harus sama: blok kode markdown (config.ts), kode
// contoh yang disorot saat build (scripts/generate-code.mjs), dan penyorot di
// peramban (theme/pages/typeset/highlight.ts).

import base from '@shikijs/themes/github-light-default'

const REPLACEMENTS = { '#6e7781': '#59636E', '#8250df': '#7A47D4' }

export default {
  ...base,
  name: 'kliping-light',
  tokenColors: base.tokenColors.map((rule) => {
    const foreground = REPLACEMENTS[rule.settings?.foreground?.toLowerCase()]
    return foreground ? { ...rule, settings: { ...rule.settings, foreground } } : rule
  }),
}
