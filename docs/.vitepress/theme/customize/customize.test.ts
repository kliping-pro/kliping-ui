import { describe, expect, it } from 'vitest'
import { attributes, controlOf, controlsFor, snippet } from './customize'

const BUTTON = [
  { name: 'variant', type: '"default" | "destructive" | "ghost" | "outline" | "secondary" | "link" | null | undefined' },
  { name: 'size', type: '"default" | "sm" | "lg" | undefined' },
  { name: 'as', type: 'AsTag | Component | undefined', default: '"button"' },
]

describe('controlOf', () => {
  it('reads literal unions, booleans, numbers and strings', () => {
    expect(controlOf(BUTTON[0])).toEqual({ name: 'variant', kind: 'select', options: ['default', 'destructive', 'ghost', 'outline', 'secondary', 'link'] })
    expect(controlOf({ name: 'disabled', type: 'boolean | undefined' })?.kind).toBe('boolean')
    expect(controlOf({ name: 'max', type: 'number | undefined' })?.kind).toBe('number')
    expect(controlOf({ name: 'for', type: 'string | undefined' })?.kind).toBe('text')
  })

  it('leaves out types a simple control cannot set', () => {
    expect(controlOf(BUTTON[2])).toBeNull()
    expect(controlOf({ name: 'defaultValue', type: 'number[] | undefined' })).toBeNull()
  })
})

describe('controlsFor', () => {
  it('keeps the configured order, adds extras and picks sensible defaults', () => {
    const controls = controlsFor(BUTTON, { props: ['size', 'variant', 'as'], extra: [{ name: 'disabled', kind: 'boolean', default: false }] })
    expect(controls.map(c => `${c.name}:${c.default}`)).toEqual(['size:default', 'variant:default', 'disabled:false'])
  })

  it('reads defaults from the meta', () => {
    const [max] = controlsFor([{ name: 'max', type: 'number | undefined', default: '100' }], { props: ['max'] })
    expect(max.default).toBe(100)
  })
})

describe('attributes and snippet', () => {
  const controls = controlsFor(BUTTON, { props: ['variant', 'size'], extra: [{ name: 'disabled', kind: 'boolean', default: false }, { name: 'placeholder', kind: 'text', default: '' }] })

  it('writes only what differs from the defaults', () => {
    expect(attributes(controls, {}, { variant: 'default', size: 'default' })).toEqual([])
    expect(attributes(controls, { variant: 'outline', disabled: true }, { variant: 'default', size: 'default' })).toEqual(['variant="outline"', 'disabled'])
    expect(attributes(controls, { placeholder: 'Say "hi"' })).toContain('placeholder="Say &quot;hi&quot;"')
  })

  it('formats short and long tags', () => {
    expect(snippet('Button', ['variant="outline"'], 'Button')).toBe('<Button variant="outline">Button</Button>')
    expect(snippet('Switch', [])).toBe('<Switch />')
    expect(snippet('Button', ['variant="outline"', 'size="sm"', 'disabled'], 'Button')).toBe('<Button\n  variant="outline"\n  size="sm"\n  disabled\n>\n  Button\n</Button>')
  })
})
