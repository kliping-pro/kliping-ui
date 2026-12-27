import { describe, expect, it } from 'vitest'
import { codeTarget, itemOf, markdownCandidates, markdownSource, parseView, withView } from './view-mode'

describe('view mode', () => {
  it('reads and writes the view in the URL, keeping other parameters', () => {
    expect(parseView('?view=markdown&from=saved')).toBe('markdown')
    expect(parseView('?view=evil')).toBe('page')
    expect(withView('?from=saved', 'code')).toBe('?from=saved&view=code')
    expect(withView('?view=code&from=saved', 'page')).toBe('?from=saved')
    expect(withView('?view=code', 'page')).toBe('')
  })

  it('uses the agent-ready llms file for item pages and /raw/ for prose', () => {
    expect(markdownSource('/components/button', 'components/button.md')).toMatchObject({ url: '/llms/components/button.md', fallback: '/raw/components/button.md' })
    expect(markdownSource('/blocks/docs/hero-01.html', 'blocks/docs/hero-01.md').url).toBe('/llms/blocks/hero-01.md')
    expect(markdownSource('/hooks/use-boolean', 'hooks/use-boolean.md').url).toBe('/llms/hooks/use-boolean.md')
    expect(markdownSource('/blocks/docs/installation', 'blocks/docs/installation.md').url).toBe('/raw/blocks/docs/installation.md')
    expect(markdownSource('/introduction', 'introduction.md')).toMatchObject({ url: '/raw/introduction.md', label: 'Page source (Markdown)' })
  })

  it('offers code for block, variant, chart and component pages that have a registry item', () => {
    expect(codeTarget('/blocks/docs/hero-01')).toEqual({ name: 'hero-01', folder: 'blocks' })
    expect(codeTarget('/variants/docs/accordion-01')).toEqual({ name: 'accordion-01', folder: 'variants' })
    expect(codeTarget('/blocks/docs/installation')).toBeNull()
    expect(codeTarget('/charts/docs/chart-area-axes')).toEqual({ name: 'ChartAreaAxes', folder: 'charts' })
    expect(codeTarget('/components/button')).toEqual({ name: 'button', folder: 'components' })
    expect(codeTarget('/components/file-upload')).toEqual({ name: 'file-upload', folder: 'components' })
    // Halaman tanpa item registry: tidak ada kode terpasang.
    expect(codeTarget('/components/data-table')).toBeNull()
    expect(codeTarget('/components/installation')).toBeNull()
    expect(codeTarget('/charts/docs/area-chart')).toBeNull()
  })
})

describe('markdown for any tab', () => {
  it('prefers agent-ready Markdown for registry item pages', () => {
    expect(markdownCandidates('/components/button?view=code')).toEqual(['/llms/components/button.md', '/raw/components/button.md', '/raw/components/button/index.md'])
    expect(itemOf('/blocks/docs/hero-01')).toEqual({ name: 'hero-01', folder: 'blocks' })
    expect(itemOf('/blocks/docs/installation')).toBeNull()
  })

  it('falls back to the page source for prose pages', () => {
    expect(markdownCandidates('/introduction#install')).toEqual(['/raw/introduction.md', '/raw/introduction/index.md'])
    expect(markdownCandidates('/')).toEqual(['/raw/index.md'])
  })
})
