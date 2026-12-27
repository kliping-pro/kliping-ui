import { describe, expect, it } from 'vitest'
import { READING_DEFAULT, READING_SCRIPT, readingAttributes, readReading } from './reading-mode'

describe('reading mode (UI-10.7)', () => {
  it('reads stored settings and falls back on anything broken or foreign', () => {
    expect(readReading(null)).toEqual(READING_DEFAULT)
    expect(readReading('not json')).toEqual(READING_DEFAULT)
    expect(readReading('{"size":"lg","width":"wide","warm":true}')).toEqual({ size: 'lg', width: 'wide', warm: true })
    expect(readReading('{"size":"xxl","width":"full","warm":"yes"}')).toEqual(READING_DEFAULT)
  })

  it('writes no attribute for the defaults', () => {
    expect(readingAttributes(READING_DEFAULT)).toEqual({ 'data-reading-size': null, 'data-reading-width': null, 'data-reading-tone': null })
    expect(readingAttributes({ size: 'sm', width: 'wide', warm: true })).toEqual({ 'data-reading-size': 'sm', 'data-reading-width': 'wide', 'data-reading-tone': 'warm' })
  })

  it('the head script applies the same attributes before paint', () => {
    const attrs: Record<string, string> = {}
    const store = { getItem: () => '{"size":"lg","width":"wide","warm":true}' }
    const doc = { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } }
    // eslint-disable-next-line no-new-func
    new Function('localStorage', 'document', READING_SCRIPT)(store, doc)
    expect(attrs).toEqual({ 'data-reading-size': 'lg', 'data-reading-width': 'wide', 'data-reading-tone': 'warm' })
  })
})
