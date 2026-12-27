/**
 * "Tema saya" (UI-10.9, fitur "ngenakin" #4): aksen dari palet Tailwind,
 * radius, dan fon pilihan pembaca diterapkan ke **semua pratinjau** — pratinjau
 * komponen di dokumentasi dan kanvas block/varian/grafik (`/view/…`, juga yang
 * dimuat iframe Explore dan Builder). Kerangka situs sendiri tidak ikut berubah.
 *
 * CSS-nya disusun sekali saat dipilih lalu disimpan apa adanya, jadi skrip
 * `<head>` cukup menempelkannya sebelum halaman digambar (tanpa kedipan, tanpa
 * data palet di skrip). Jendela dan iframe lain mengikuti lewat event `storage`.
 */
export const MY_THEME_KEY = 'kliping:v1:my-theme'

export interface MyThemeChoice {
  /** Nama palet Tailwind (`violet`, `rose`, …), atau null = aksen bawaan. */
  accent: string | null
  /** Nilai `--radius`, atau null = bawaan. */
  radius: string | null
  /** Id fon (daftar Typeset), atau null = bawaan. */
  font: string | null
}

export interface StoredMyTheme extends MyThemeChoice {
  css: string
  fontHref: string | null
}

export const NO_THEME: MyThemeChoice = { accent: null, radius: null, font: null }

/** Sudut bawaan situs dan tema `paper`; dipilih = tidak ada yang ditimpa. */
export const DEFAULT_RADIUS = '0.75rem'

export const RADII = [
  { value: '0rem', label: 'None' },
  { value: '0.3rem', label: 'Small' },
  { value: DEFAULT_RADIUS, label: 'Medium' },
  { value: '1rem', label: 'Large' },
] as const

/** Wadah yang dikenai tema: pratinjau komponen, contoh di kartu My theme, dan kanvas `/view/`. */
const SCOPE = ':is([data-slot="component-preview"], [data-my-theme], html[data-canvas])'

interface Shade { scale: number, hex: string }
interface FontInfo { id: string, label: string, stack: string, web: boolean, italic?: boolean }

const shade = (shades: readonly Shade[], scale: number) => shades.find(s => s.scale === scale)?.hex

/** Variabel tema sebuah pilihan — satu sumber untuk pratinjau situs dan CSS project pemakai. */
function themeVars(choice: MyThemeChoice, palettes: readonly { name: string, colors: readonly Shade[] }[], fonts: readonly FontInfo[]) {
  const light: string[] = []
  const dark: string[] = []
  const palette = choice.accent ? palettes.find(p => p.name === choice.accent) : undefined
  if (palette) {
    const c = (n: number) => shade(palette.colors, n)!
    light.push(`--primary: ${c(600)}`, `--primary-foreground: ${c(50)}`, `--ring: ${c(500)}`, `--sidebar-primary: ${c(600)}`, `--sidebar-primary-foreground: ${c(50)}`, `--sidebar-ring: ${c(500)}`)
    light.push(...[300, 400, 500, 600, 700].map((n, i) => `--chart-${i + 1}: ${c(n)}`))
    dark.push(`--primary: ${c(500)}`, `--primary-foreground: ${c(950)}`, `--ring: ${c(400)}`, `--sidebar-primary: ${c(500)}`, `--sidebar-primary-foreground: ${c(950)}`, `--sidebar-ring: ${c(400)}`)
    dark.push(...[200, 300, 400, 500, 600].map((n, i) => `--chart-${i + 1}: ${c(n)}`))
  }
  if (choice.radius)
    light.push(`--radius: ${choice.radius}`)
  const font = choice.font ? fonts.find(f => f.id === choice.font) : undefined
  const fontHref = font?.web
    ? `https://fonts.googleapis.com/css2?family=${font.label.replace(/ /g, '+')}:${font.italic ? 'ital,wght@0,400;0,500;0,600;0,700;1,400' : 'wght@400;500;600;700'}&display=swap`
    : null
  return { light, dark, font, fontHref }
}

/** CSS dan tautan fon untuk sebuah pilihan; `css` kosong = tidak ada yang diubah. */
export function myThemeCss(choice: MyThemeChoice, palettes: readonly { name: string, colors: readonly Shade[] }[], fonts: readonly FontInfo[]): { css: string, fontHref: string | null } {
  const { light, dark, font, fontHref } = themeVars(choice, palettes, fonts)
  if (font)
    light.push(`--font-sans: ${font.stack}`, `font-family: ${font.stack}`)
  const css = [
    light.length ? `${SCOPE} { ${light.join('; ')} }` : '',
    dark.length ? `.dark ${SCOPE}, html.dark[data-canvas] { ${dark.join('; ')} }` : '',
  ].filter(Boolean).join('\n')
  return { css, fontHref }
}

/**
 * CSS yang sama untuk project pemakai (Setup Builder): ditempel di **akhir**
 * `src/style.css` buatan `kliping init`, menimpa `:root` / `.dark`. Fon web butuh
 * baris `@import` di **awal** berkas (`fontImport`). Kosong = tema bawaan.
 */
export function projectThemeCss(choice: MyThemeChoice, palettes: readonly { name: string, colors: readonly Shade[] }[], fonts: readonly FontInfo[]): { css: string, fontImport: string | null } {
  const { light, dark, font, fontHref } = themeVars(choice, palettes, fonts)
  const block = (selector: string, vars: string[]) => (vars.length ? `${selector} {\n${vars.map(v => `  ${v};`).join('\n')}\n}` : '')
  const css = [
    block(':root', light),
    block('.dark', dark),
    font ? `@theme inline {\n  --font-sans: ${font.stack};\n}` : '',
  ].filter(Boolean).join('\n\n')
  return { css, fontImport: fontHref ? `@import url('${fontHref}');` : null }
}

/** Mengganti sebagian pilihan, menerapkan, dan menyimpan — dipakai kartu My theme dan pemilih aksen Builder. */
export function updateMyTheme(current: MyThemeChoice, patch: Partial<MyThemeChoice>, palettes: readonly { name: string, colors: readonly Shade[] }[], fonts: readonly FontInfo[]): MyThemeChoice {
  const next = { ...current, ...patch }
  const { css, fontHref } = myThemeCss(next, palettes, fonts)
  const stored = css ? { ...next, css, fontHref } : null
  applyMyTheme(stored)
  saveMyTheme(stored)
  return next
}

/** Pilihan tersimpan; nilai rusak atau asing = tanpa tema. */
export function readMyTheme(stored: string | null): StoredMyTheme | null {
  try {
    const t = JSON.parse(stored ?? 'null')
    if (!t || typeof t.css !== 'string')
      return null
    return {
      accent: typeof t.accent === 'string' ? t.accent : null,
      radius: typeof t.radius === 'string' ? t.radius : null,
      font: typeof t.font === 'string' ? t.font : null,
      css: t.css,
      fontHref: typeof t.fontHref === 'string' && t.fontHref.startsWith('https://fonts.googleapis.com/') ? t.fontHref : null,
    }
  }
  catch {
    return null
  }
}

/** Skrip `<head>`: memasang tema tersimpan sebelum halaman digambar; gagal diam-diam. */
export const MY_THEME_SCRIPT = `try{var h=document.documentElement;if(location.pathname.indexOf('/view/')>-1)h.setAttribute('data-canvas','');var t=JSON.parse(localStorage.getItem(${JSON.stringify(MY_THEME_KEY)})||'null');if(t&&typeof t.css==='string'&&t.css){var s=document.createElement('style');s.id='kliping-my-theme';s.textContent=t.css;document.head.appendChild(s);if(typeof t.fontHref==='string'&&t.fontHref.indexOf('https://fonts.googleapis.com/')===0){var l=document.createElement('link');l.id='kliping-my-theme-font';l.rel='stylesheet';l.href=t.fontHref;document.head.appendChild(l)}}}catch(e){}`

/** Menerapkan tema tersimpan ke dokumen ini (dipanggil saat berubah, di sini atau di jendela lain). */
export function applyMyTheme(t: StoredMyTheme | null) {
  const head = document.head
  const style = head.querySelector<HTMLStyleElement>('#kliping-my-theme') ?? head.appendChild(Object.assign(document.createElement('style'), { id: 'kliping-my-theme' }))
  style.textContent = t?.css ?? ''
  let link = head.querySelector<HTMLLinkElement>('#kliping-my-theme-font')
  if (t?.fontHref) {
    link ??= head.appendChild(Object.assign(document.createElement('link'), { id: 'kliping-my-theme-font', rel: 'stylesheet' }))
    if (link.href !== t.fontHref)
      link.href = t.fontHref
  }
  else {
    link?.remove()
  }
}

export function saveMyTheme(t: StoredMyTheme | null) {
  try {
    if (t)
      localStorage.setItem(MY_THEME_KEY, JSON.stringify(t))
    else
      localStorage.removeItem(MY_THEME_KEY)
  }
  catch {}
}
