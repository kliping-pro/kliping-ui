import { describe, expect, it } from 'vitest'
import { docsAgentPrompt, docsItemOf } from './agent-prompt'

const pages: Record<string, string | null> = {
  'button': '/components/button',
  'use-boolean': '/hooks/use-boolean',
  'hero-01': '/blocks/docs/hero-01',
  'highlight-code': null,
}
const pageOf = (n: string) => pages[n] ?? null

describe('docs agent prompt (UI-10.3)', () => {
  it('recognizes item documentation pages and their kind', () => {
    expect(docsItemOf('/components/button', pageOf)).toEqual({ name: 'button', kind: 'component', page: '/components/button', llms: '/llms/components/button.md' })
    expect(docsItemOf('/hooks/use-boolean.html', pageOf)?.kind).toBe('composable')
    expect(docsItemOf('/blocks/docs/hero-01', pageOf)?.llms).toBe('/llms/blocks/hero-01.md')
  })

  it('ignores pages that are not an item’s docs page', () => {
    expect(docsItemOf('/introduction', pageOf)).toBeNull()
    expect(docsItemOf('/blocks/hero-01', pageOf)).toBeNull()
    expect(docsItemOf('/components/highlight-code', pageOf)).toBeNull()
  })

  it('points the agent at the llms API page and the install command', () => {
    const prompt = docsAgentPrompt(docsItemOf('/components/button', pageOf)!, 'https://kliping.pro', 'npx kliping@latest add button')
    expect(prompt).toContain('Add the Kliping component "button"')
    expect(prompt).toContain('otherwise run: npx kliping@latest add button')
    expect(prompt).toContain('https://kliping.pro/llms/components/button.md')
    expect(prompt).toContain('instead of guessing props')
  })
})
