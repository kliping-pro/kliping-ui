import { describe, expect, it } from 'vitest'
import { blockFileName, blockItems, blockSource, isBlockLink, nodesParam, parseBlockLink, parseBlockQuery } from './block-link'

const LINK = 'https://kliping.pro/builder/block?n=Sales+overview&b=0xl:chart-area-interactive,8m:card-05~muted;0s:card-07,3s,6s:card-07;3l:card-11'

describe('block-link', () => {
  it('tells Block Builder links from Template Builder links', () => {
    expect(isBlockLink(LINK)).toBe(true)
    expect(isBlockLink('http://localhost:5173/builder/block/?b=0s:card-07')).toBe(true)
    expect(isBlockLink('https://kliping.pro/builder?b=hero-01')).toBe(false)
    expect(isBlockLink('kliping.pro/builder/block?b=0s:card-07')).toBe(false)
  })

  it('reads the nodes, the name and the items in reading order', () => {
    const { name, nodes } = parseBlockLink(LINK)
    expect(name).toBe('Sales overview')
    expect(nodes).toHaveLength(6)
    expect(nodes[1]).toEqual({ item: 'card-05', tone: 'muted', size: 'M', x: 8, y: 0 })
    expect(blockItems(nodes)).toEqual(['chart-area-interactive', 'card-05', 'card-07', 'card-11'])
    expect(nodesParam(nodes)).toBe('0xl:chart-area-interactive,8m:card-05~muted;0s:card-07,3s,6s:card-07;3l:card-11')
  })

  it('never throws on foreign data inside a link, but refuses links that place nothing', () => {
    // Rusak (`../x`, `<b>`, `0zz`), keluar grid (99) atau menimpa (2s di atas 3s) → dibuang; nada asing → default.
    const { nodes } = parseBlockQuery('?b=0s:../x,3s:card-07~loud,2s:card-12,99s:card-05,<b>;;0zz')
    expect(nodes.map(n => [n.x, n.item, n.tone])).toEqual([[3, 'card-07', 'default']])
    expect(() => parseBlockLink('https://kliping.pro/builder/block?b=0s,3s')).toThrow('places no items')
    expect(() => parseBlockLink('https://kliping.pro/builder?b=hero-01')).toThrow('Not a Block Builder link')
  })

  it('still reads the older row-preset links', () => {
    const { nodes } = parseBlockQuery('?r=s-s-s-s:card-07,,card-12~accent,;bogus:x;xl-m:chart-area-interactive,')
    expect(nodesParam(nodes)).toBe('0s:card-07,3s,6s:card-12~accent,9s;0xl:chart-area-interactive,8m')
  })

  it('writes one 12-column grid per row, keeping gaps with lg:col-start', () => {
    const { nodes } = parseBlockLink(LINK)
    const src = blockSource(nodes, { importOf: n => `@/components/x/${n}.vue`, typescript: false })
    expect(src.startsWith('<script setup>\nimport ChartAreaInteractive from \'@/components/x/chart-area-interactive.vue\'')).toBe(true)
    expect(src.match(/class="grid grid-cols-12 gap-4"/g)).toHaveLength(3)
    expect(src).toContain('<div class="col-span-12 sm:col-span-6 lg:col-span-3 *:w-full *:max-w-none lg:col-start-7">\n        <Card07 />')
    expect(src).toContain('lg:col-start-4">\n        <Card11 />')
    expect(blockFileName('Sales overview')).toBe('SalesOverview.vue')
    expect(blockFileName()).toBe('DashboardBlock.vue')
    expect(blockFileName('2027 plan')).toBe('Block2027Plan.vue')
  })
})

describe('block-link container classes (dashboard frame)', () => {
  it('maps screen breakpoints to container queries, the same as the Builder preview', async () => {
    const { toContainerClasses } = await import('./block-link')
    expect(toContainerClasses('col-span-12 sm:col-span-6 lg:col-span-3 lg:col-start-4')).toBe('col-span-12 @2xl:col-span-6 @5xl:col-span-3 @5xl:col-start-4')
    expect(toContainerClasses('col-span-12 md:col-span-6')).toBe('col-span-12 @3xl:col-span-6')
  })

  it('a container block is a query container with container-based columns', () => {
    const nodes = parseBlockLink('https://kliping.pro/builder/block?b=0s:card-07,6s:card-07').nodes
    const src = blockSource(nodes, { importOf: n => `@/components/${n}.vue`, container: true })
    expect(src).toContain('<section class="@container flex flex-col gap-4">')
    expect(src).toContain('@5xl:col-start-7')
    expect(src).not.toMatch(/\s(sm|md|lg):/)
  })
})
