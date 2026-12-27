import { renderToString } from '@vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick } from 'vue'
import { Sidebar, SidebarContent, SidebarInset, SidebarProvider, SidebarTrigger, useSidebar } from '.'

// HTML server lalu hidrasi di "peramban HP": render pertama klien harus sama
// dengan HTML server (tanpa hydration mismatch), baru sesudah terpasang sidebar
// mengikuti lebar layar dan cookie.
const Probe = defineComponent(() => {
  const { isMobile, state } = useSidebar()
  return () => h('output', { 'data-mobile': String(isMobile.value), 'data-state': state.value })
})

const App = defineComponent(() => () =>
  h(SidebarProvider, null, () => [
    h(Sidebar, null, () => h(SidebarContent, null, () => 'Menu')),
    h(SidebarInset, null, () => [h(SidebarTrigger), h(Probe)]),
  ]))

function mockMatchMedia(matches: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }))
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.cookie = 'sidebar_state=; max-age=0; path=/'
  document.body.innerHTML = ''
})

async function hydrateOnPhone(cookie = '') {
  // Server: tanpa media query (seperti Node).
  mockMatchMedia(false)
  const html = await renderToString(createSSRApp(App))
  // Peramban: layar HP, cookie opsional.
  mockMatchMedia(true)
  if (cookie)
    document.cookie = cookie
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const root = document.createElement('div')
  root.innerHTML = html
  document.body.append(root)
  createSSRApp(App).mount(root)
  await nextTick()
  const messages = [...warn.mock.calls, ...error.mock.calls].map(args => args.map(String).join(' '))
  return { root, mismatches: messages.filter(m => /hydrat/i.test(m)) }
}

describe('SidebarProvider hydration', () => {
  it('hydrates on a phone without a mismatch, then switches to the mobile sidebar', async () => {
    const { root, mismatches } = await hydrateOnPhone()
    expect(mismatches).toEqual([])
    await nextTick()
    expect(root.querySelector('output')!.dataset.mobile).toBe('true')
  })

  it('applies a closed-sidebar cookie only after mounting', async () => {
    const { root, mismatches } = await hydrateOnPhone('sidebar_state=false; path=/')
    expect(mismatches).toEqual([])
    await nextTick()
    expect(root.querySelector('output')!.dataset.state).toBe('collapsed')
  })
})
