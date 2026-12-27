import MarkdownIt from 'markdown-it'
import { describe, expect, it } from 'vitest'
import { propsCount } from '../props-count.mjs'

const render = (src: string) => {
  const md = new MarkdownIt()
  propsCount(md)
  return md.render(src)
}

describe('propsCount', () => {
  it('writes the number of props above each prop table', () => {
    const html = render('| Prop | Type |\n|---|---|\n| `a?` | `string` |\n| `b?` | `number` |\n')
    expect(html.startsWith('<p class="kliping-props-count">2 properties</p>')).toBe(true)
    expect(render('| Prop | Type |\n|---|---|\n| `a?` | `string` |\n')).toContain('1 property')
  })

  it('leaves other tables alone', () => {
    expect(render('| Event | Payload |\n|---|---|\n| x | y |\n')).not.toContain('kliping-props-count')
  })
})
