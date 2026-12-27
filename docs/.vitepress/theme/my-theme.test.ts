import { describe, expect, it } from 'vitest'
import { MY_THEME_SCRIPT, myThemeCss, NO_THEME, projectThemeCss, readMyTheme } from './my-theme'

const shades = [50, 200, 300, 400, 500, 600, 700, 950].map(scale => ({ scale, hex: `#v${scale}` }))
const palettes = [{ name: 'violet', colors: shades }]
const fonts = [
  { id: 'inter', label: 'Inter', stack: '"Inter", sans-serif', web: true, italic: true },
  { id: 'system', label: 'System UI', stack: 'system-ui', web: false },
]

describe('my theme (UI-10.9)', () => {
  it('no choice = no CSS', () => {
    expect(myThemeCss(NO_THEME, palettes, fonts)).toEqual({ css: '', fontHref: null })
  })

  it('an accent sets primary, ring and chart colors for light and dark previews only', () => {
    const { css } = myThemeCss({ accent: 'violet', radius: null, font: null }, palettes, fonts)
    expect(css).toContain('[data-slot="component-preview"]')
    expect(css).toContain('html[data-canvas]')
    expect(css).toMatch(/--primary: #v600/)
    expect(css).toMatch(/--chart-1: #v300/)
    expect(css).toMatch(/\.dark [^{]*\{[^}]*--primary: #v500/)
    expect(css).not.toMatch(/^:root/m)
  })

  it('radius and a web font add their variables and a Google Fonts link', () => {
    const r = myThemeCss({ accent: null, radius: '1rem', font: 'inter' }, palettes, fonts)
    expect(r.css).toContain('--radius: 1rem')
    expect(r.css).toContain('font-family: "Inter", sans-serif')
    expect(r.fontHref).toMatch(/^https:\/\/fonts\.googleapis\.com\/css2\?family=Inter:/)
    expect(myThemeCss({ accent: null, radius: null, font: 'system' }, palettes, fonts).fontHref).toBeNull()
  })

  it('reads only well-formed stored themes and never a foreign font host', () => {
    expect(readMyTheme(null)).toBeNull()
    expect(readMyTheme('nope')).toBeNull()
    expect(readMyTheme('{"accent":"violet","css":"x","fontHref":"https://evil.example/a.css"}')?.fontHref).toBeNull()
  })

  it('the head script injects the stored CSS and marks /view/ canvases', () => {
    const attrs: Record<string, string> = {}
    const added: { id?: string, textContent?: string }[] = []
    const fake = {
      documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) },
      head: { appendChild: (el: object) => added.push(el) },
      createElement: () => ({}),
    }
    // eslint-disable-next-line no-new-func
    new Function('localStorage', 'document', 'location', MY_THEME_SCRIPT)({ getItem: () => '{"css":"a{}","fontHref":null}' }, fake, { pathname: '/view/hero-01' })
    expect(attrs).toEqual({ 'data-canvas': '' })
    expect(added).toEqual([{ id: 'kliping-my-theme', textContent: 'a{}' }])
  })

  it('the project CSS for Builder Setup uses the same values as the preview', () => {
    expect(projectThemeCss(NO_THEME, palettes, fonts)).toEqual({ css: '', fontImport: null })
    const choice = { accent: 'violet', radius: '1rem', font: 'inter' }
    const { css, fontImport } = projectThemeCss(choice, palettes, fonts)
    expect(css).toMatch(/^:root \{\n {2}--primary: #v600;/)
    expect(css).toContain('  --radius: 1rem;')
    expect(css).toMatch(/\.dark \{\n {2}--primary: #v500;/)
    expect(css).toContain('@theme inline {\n  --font-sans: "Inter", sans-serif;\n}')
    expect(fontImport).toBe(`@import url('${myThemeCss(choice, palettes, fonts).fontHref}');`)
    // Tidak ada selektor pratinjau situs di CSS project.
    expect(css).not.toContain('data-canvas')
    for (const v of myThemeCss(choice, palettes, fonts).css.match(/--[a-z0-9-]+: [^;}]+/g)!.map(v => v.trim()).filter(v => !v.startsWith('--font-sans')))
      expect(css).toContain(v)
  })
})
