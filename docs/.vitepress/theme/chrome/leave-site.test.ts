import { describe, expect, it } from 'vitest'
import { externalTarget, isPlainActivation, readSkip } from './leave-site'

const origin = 'https://kliping-ui.pages.dev'

describe('externalTarget', () => {
  it('flags links to other sites', () => {
    expect(externalTarget('https://github.com/kliping-pro/kliping-dev', origin)?.hostname).toBe('github.com')
    expect(externalTarget('http://npmjs.com/package/kliping', origin)?.hostname).toBe('npmjs.com')
  })

  it('keeps links inside the site', () => {
    expect(externalTarget('/components/button', origin)).toBeUndefined()
    expect(externalTarget('#usage', origin)).toBeUndefined()
    expect(externalTarget('https://kliping-ui.pages.dev/blocks', origin)).toBeUndefined()
    expect(externalTarget('https://kliping.pro/samples/a.svg', origin)).toBeUndefined()
  })

  it('ignores non-web and broken links', () => {
    expect(externalTarget('mailto:hi@kliping.pro', origin)).toBeUndefined()
    expect(externalTarget('javascript:void 0', origin)).toBeUndefined()
    expect(externalTarget('http://[bad', origin)).toBeUndefined()
    expect(externalTarget(null, origin)).toBeUndefined()
  })
})

describe('isPlainActivation', () => {
  it('only takes primary clicks nobody handled yet', () => {
    expect(isPlainActivation({ button: 0, defaultPrevented: false })).toBe(true)
    expect(isPlainActivation({ button: 1, defaultPrevented: false })).toBe(false)
    expect(isPlainActivation({ button: 0, defaultPrevented: true })).toBe(false)
  })
})

describe('readSkip', () => {
  it('reads the saved choice and survives bad storage', () => {
    expect(readSkip('{"skip":true}')).toBe(true)
    expect(readSkip(null)).toBe(false)
    expect(readSkip('{oops')).toBe(false)
  })
})
