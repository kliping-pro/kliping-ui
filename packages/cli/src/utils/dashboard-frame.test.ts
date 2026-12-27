import { describe, expect, it } from 'vitest'
import { isBlockLink } from './block-link'
import { dashboardSource, FRAME_ITEMS, frameOf, isDashboardLink, parseDashboardLink } from './dashboard-frame'

const LINK = 'https://kliping.pro/builder/dashboard?n=Sales+overview&f=panel&b=0s:card-07,3s:card-07;0xxl:table-09'
const block = { component: 'SalesOverview', importPath: '@/components/SalesOverview.vue' }

describe('dashboard-frame', () => {
  it('tells dashboard links from block and landing links', () => {
    expect(isDashboardLink(LINK)).toBe(true)
    expect(isDashboardLink('http://localhost:5173/builder/dashboard/?b=0s:card-07')).toBe(true)
    expect(isBlockLink(LINK)).toBe(false)
    expect(isDashboardLink('https://kliping.pro/builder/block?b=0s:card-07')).toBe(false)
    expect(isDashboardLink('https://kliping.pro/builder?b=hero-01')).toBe(false)
  })

  it('reads the frame and the nodes; an unknown frame falls back to sidebar', () => {
    const d = parseDashboardLink(LINK)
    expect(d.frame).toBe('panel')
    expect(d.name).toBe('Sales overview')
    expect(d.nodes).toHaveLength(3)
    expect(frameOf('nope')).toBe('sidebar')
    expect(() => parseDashboardLink('https://kliping.pro/builder/dashboard?f=header')).toThrow(/places no items/)
  })

  it('the sidebar frame: fixed shell, only main scrolls, rail when collapsed', () => {
    const src = dashboardSource({ name: 'Sales overview', frame: 'sidebar', block, uiAlias: '@/components/ui' })
    expect(src).toContain('<Sidebar collapsible="icon">')
    expect(src).toContain('<SidebarInset class="h-svh overflow-hidden">')
    expect(src).toContain('<div class="min-h-0 flex-1 overflow-auto p-4 lg:p-6">')
    expect(src).not.toContain('<main')
    expect(src).toContain('import SalesOverview from \'@/components/SalesOverview.vue\'')
    expect(src).toContain('<h1 class="text-base font-medium">Sales overview</h1>')
    expect(src).not.toContain('Card')
  })

  it('the panel frame puts a details panel beside the block on wide screens only', () => {
    const src = dashboardSource({ frame: 'panel', block, uiAlias: '@/components/ui' })
    expect(src).toContain('xl:grid-cols-[minmax(0,1fr)_20rem]')
    expect(src).toContain('<aside aria-label="Details"')
    expect(src).toContain('from \'@/components/ui/card\'')
  })

  it('the header frame: links on wide screens, a sheet menu on phones', () => {
    const src = dashboardSource({ name: 'Ops', frame: 'header', block, uiAlias: '@/components/ui', typescript: false })
    expect(src.startsWith('<script setup>')).toBe(true)
    expect(src).toContain('class="hidden items-center gap-1 md:flex"')
    expect(src).toContain('aria-label="Open menu"')
    expect(src).not.toContain('Sidebar')
    expect(FRAME_ITEMS.header).toEqual(['button', 'sheet'])
  })

  it('strips markup from the name', () => {
    expect(dashboardSource({ name: 'A <b>{x}</b>', frame: 'header', block, uiAlias: '@/components/ui' })).toContain('>A bx/b</h1>')
  })
})
