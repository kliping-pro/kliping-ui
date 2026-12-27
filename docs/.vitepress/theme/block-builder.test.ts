import { describe, expect, it } from 'vitest'
import slots from '../../../src/registry/builder-slots.json'
import registry from '../../../registry.json'
import type { BlockState, SlotCatalog } from './block-builder'
import { blockSource as cliBlockSource, parseBlockLink, STRETCH_ITEMS } from '../../../packages/cli/src/utils/block-link'
import {
  addLayout,
  addNode,
  autoPlace,
  blockSource,
  clearNode,
  emptyHistory,
  emptyState,
  fileName,
  fits,
  installCommand,
  itemsFor,
  libraryGroups,
  MAX_ROWS,
  moveNode,
  moveRow,
  moveRowTo,
  nudge,
  parseState,
  PRESET_LABELS,
  presetSizes,
  record,
  redo,
  removeNode,
  removeRow,
  resizeNode,
  ROW_PRESETS,
  rowsOf,
  setItem,
  setTone,
  SIZE_COLUMNS,
  SLOT_SIZES,
  snapSize,
  STARTERS,
  stateQuery,
  undo,
  usedItems,
} from './block-builder'

const catalog = slots.items as SlotCatalog

describe('block builder data', () => {
  it('every slot item is a real registry item with valid sizes', () => {
    const names = new Set((registry as { items: { name: string }[] }).items.map(i => i.name))
    for (const [name, meta] of Object.entries(catalog)) {
      expect(names.has(name), name).toBe(true)
      expect(meta.sizes.length, name).toBeGreaterThan(0)
      expect(meta.sizes.every(s => (SLOT_SIZES as readonly string[]).includes(s)), name).toBe(true)
    }
  })

  it('every row preset fills exactly 12 columns', () => {
    for (const preset of ROW_PRESETS)
      expect(presetSizes(preset).reduce((n, s) => n + SIZE_COLUMNS[s], 0), preset).toBe(12)
  })

  it('every slot size has something to put in it', () => {
    for (const size of SLOT_SIZES)
      expect(itemsFor(catalog, size).length, size).toBeGreaterThan(2)
  })
})

/** Peta ringkas: tiap baris → `x+ukuran:item` urut kolom. */
const map = (s: BlockState) => rowsOf(s).map(r => r.map(n => `${n.x}${n.size}${n.item ? `:${n.item}` : ''}`).join(' '))
const idAt = (s: BlockState, y: number, x: number) => s.nodes.find(n => n.y === y && n.x === x)!.id

describe('block builder nodes', () => {
  const board = () => parseState('?b=0s:card-07,3s,6s:chart-pie-donut~muted,9s;0xl:chart-area-interactive,8m:card-05', catalog)

  it('quick layouts add a row of empty nodes', () => {
    const s = addLayout(addLayout(emptyState(), 's-s-s-s'), 'xl-m')
    expect(map(s)).toEqual(['0S 3S 6S 9S', '0XL 8M'])
    let full = emptyState()
    for (let i = 0; i < MAX_ROWS + 2; i++)
      full = addLayout(full, 'xxl')
    expect(rowsOf(full)).toHaveLength(MAX_ROWS)
  })

  it('only accepts items that fit the node size', () => {
    let s = addLayout(emptyState(), 'xl-m')
    const wide = idAt(s, 0, 0)
    s = setItem(s, catalog, wide, 'chart-area-interactive')
    expect(map(s)).toEqual(['0XL:chart-area-interactive 8M'])
    expect(setItem(s, catalog, idAt(s, 0, 8), 'chart-area-interactive')).toBe(s)
    expect(setItem(s, catalog, 999, 'card-07')).toBe(s)
    expect(fits(catalog, 'card-07', 'S')).toBe(true)
    expect(fits(catalog, 'nope', 'S')).toBe(false)
    expect(map(clearNode(s, wide))).toEqual(['0XL 8M'])
    expect(addNode(s, catalog, { item: 'table-09', size: 'S' }, { x: 0, y: 1 })).toBeNull()
  })

  it('drops into free columns of a row, keeping the gap', () => {
    const s = addNode(emptyState(), catalog, { item: 'card-07', size: 'S' }, { x: 5, y: 0 })!.state
    expect(map(s)).toEqual(['5S:card-07'])
    // Kolom dijepit ke dalam grid.
    expect(map(moveNode(s, s.nodes[0].id, { x: 11, y: 0 }))).toEqual(['9S:card-07'])
  })

  it('pushes the nodes it lands on down into a new row', () => {
    const b = board()
    const chart = idAt(b, 1, 0)
    // Grafik XL ke baris 1 kolom 0: card-07 (0–2) dan donut (6–8) turun bersama; node kosong (3–5) hilang.
    const s = moveNode(b, chart, { x: 0, y: 0 })
    expect(map(s)).toEqual(['0XL:chart-area-interactive 9S', '0S:card-07 6S:chart-pie-donut', '8M:card-05'])
    expect(s.nodes.find(n => n.item === 'chart-pie-donut')!.tone).toBe('muted')
  })

  it('inserts a new row between rows', () => {
    const b = board()
    const s = moveNode(b, idAt(b, 0, 0), { x: 4, y: 1, insert: true })
    expect(map(s)).toEqual(['3S 6S:chart-pie-donut 9S', '4S:card-07', '0XL:chart-area-interactive 8M:card-05'])
  })

  it('closes up rows that become empty', () => {
    let s = addNode(emptyState(), catalog, { item: 'table-09', size: 'XXL' }, { x: 0, y: 0 })!.state
    s = addNode(s, catalog, { item: 'card-07', size: 'S' }, { x: 0, y: 1 })!.state
    s = addNode(s, catalog, { item: 'card-12', size: 'S' }, { x: 0, y: 2 })!.state
    expect(map(removeNode(s, idAt(s, 1, 0)))).toEqual(['0XXL:table-09', '0S:card-12'])
    expect(map(moveNode(s, idAt(s, 1, 0), { x: 3, y: 2 }))).toEqual(['0XXL:table-09', '0S:card-12 3S:card-07'])
  })

  it('resizes only to sizes the item allows, pushing neighbours down', () => {
    const b = board()
    const card = idAt(b, 1, 8)
    // card-05: S atau M.
    expect(resizeNode(b, catalog, card, 'L')).toBe(b)
    expect(map(resizeNode(b, catalog, card, 'S'))[1]).toBe('0XL:chart-area-interactive 8S:card-05')
    // Melebar ke node kosong di kanannya: node kosong itu memberi tempat.
    const s = resizeNode(b, catalog, idAt(b, 0, 0), 'M')
    expect(map(s)).toEqual(['0M:card-07 6S:chart-pie-donut 9S', '0XL:chart-area-interactive 8M:card-05'])
    // Di tepi kanan, node bergeser ke kiri agar tetap di dalam grid (donut turun).
    expect(map(resizeNode(b, catalog, idAt(b, 0, 9), 'L'))).toEqual(['0S:card-07 3S 6L', '6S:chart-pie-donut', '0XL:chart-area-interactive 8M:card-05'])
    expect(snapSize(catalog, 'card-05', 7)).toBe('M')
    expect(snapSize(catalog, 'chart-area-interactive', 3)).toBe('XL')
    expect(snapSize(catalog, null, 7)).toBe('L')
  })

  it('arrows step a column, swap with a touching neighbour, or change rows', () => {
    const b = board()
    const card = idAt(b, 0, 0)
    // Kanan: menempel node kosong → bertukar.
    expect(map(nudge(b, card, 'right')!)[0]).toBe('0S 3S:card-07 6S:chart-pie-donut 9S')
    expect(nudge(b, card, 'left')).toBeNull()
    // Satu kolom bila ada ruang.
    const lone = addNode(emptyState(), catalog, { item: 'card-07', size: 'S' }, { x: 0, y: 0 })!.state
    expect(map(nudge(lone, lone.nodes[0].id, 'right')!)).toEqual(['1S:card-07'])
    expect(nudge(lone, lone.nodes[0].id, 'up')).toBeNull()
    expect(nudge(lone, lone.nodes[0].id, 'down')).toBeNull()
    // Bawah: ke baris berikut pada kolom yang sama; hanya yang tertimpa (grafik XL) turun.
    expect(map(nudge(b, card, 'down')!)).toEqual(['3S 6S:chart-pie-donut 9S', '0S:card-07 8M:card-05', '0XL:chart-area-interactive'])
    // Atas di baris pertama yang berbagi baris → baris sendiri di atas.
    expect(map(nudge(b, card, 'up')!)[0]).toBe('0S:card-07')
    // Bawah di baris terakhir yang berbagi baris → baris baru di bawah.
    expect(map(nudge(b, idAt(b, 1, 8), 'down')!)).toEqual(['0S:card-07 3S 6S:chart-pie-donut 9S', '0XL:chart-area-interactive', '8M:card-05'])
  })

  it('reorders and removes rows', () => {
    const b = board()
    expect(map(moveRowTo(b, 1, 0))[0]).toBe('0XL:chart-area-interactive 8M:card-05')
    expect(moveRowTo(b, 1, 1)).toBe(b)
    expect(moveRow(b, 0, -1)).toBe(b)
    expect(map(removeRow(b, 0))).toEqual(['0XL:chart-area-interactive 8M:card-05'])
  })
})

describe('block builder links', () => {
  it('round-trips through the URL', () => {
    let s = parseState('?b=0s:card-07,3s:card-07~muted,6s~accent;2xl:chart-area-interactive', catalog)
    s = { ...s, name: 'Sales overview' }
    const query = stateQuery(s)
    expect(query).toBe('?n=Sales%20overview&b=0s:card-07,3s:card-07~muted,6s~accent;2xl:chart-area-interactive')
    expect(parseState(query, catalog)).toEqual(s)
    s = setTone(s, idAt(s, 0, 0), 'inverted')
    expect(stateQuery(s)).toContain('b=0s:card-07~inverted,')
  })

  it('reads foreign or broken links without failing', () => {
    const s = parseState('?b=0s:chart-area-interactive,3s:card-07~loud,2s:card-12,<script>,10m:card-05,9s:card-05~inverted;;0zz', catalog)
    // Item salah ukuran → kosong; menimpa / keluar grid / rusak → dibuang; baris kosong dirapatkan.
    expect(map(s)).toEqual(['0S 3S:card-07 9S:card-05'])
    expect(s.nodes.find(n => n.x === 9)!.tone).toBe('inverted')
    expect(parseState('', catalog)).toEqual(emptyState())
  })

  it('still opens links from the row-preset format', () => {
    const s = parseState('?n=Old&r=bogus:x;s-s-s-s:chart-area-interactive,card-07~muted,,card-05;xl-m:chart-area-interactive,', catalog)
    expect(s.name).toBe('Old')
    expect(map(s)).toEqual(['0S 3S:card-07 6S 9S:card-05', '0XL:chart-area-interactive 8M'])
    expect(s.nodes.find(n => n.item === 'card-07')!.tone).toBe('muted')
  })
})

describe('block builder export', () => {
  const built = () => ({ ...parseState('?b=0xl:chart-area-interactive,8m:card-05~muted;0s:card-07,3s,6s:card-07;3l:card-11', catalog), name: 'Sales overview' })

  it('installs each item once', () => {
    expect(installCommand(built())).toBe('npx kliping@latest add chart-area-interactive card-05 card-07 card-11')
  })

  it('writes one 12-column grid per row with the same classes as the preview', () => {
    const src = blockSource(built(), catalog)
    expect(src).toContain('import ChartAreaInteractive from \'@/components/charts/chart-area-interactive/chart-area-interactive.vue\'')
    expect(src).toContain('import Card05 from \'@/components/variants/card-05/card-05.vue\'')
    expect(src.match(/import Card07/g)).toHaveLength(1)
    expect(src).toContain('<section class="flex flex-col gap-4">')
    expect(src.match(/<div class="grid grid-cols-12 gap-4">/g)).toHaveLength(3)
    expect(src).toContain('<div class="col-span-12 lg:col-span-8">\n        <ChartAreaInteractive />')
    expect(src).toContain('<div class="col-span-12 md:col-span-6 lg:col-span-4 [--card:var(--muted)] [--card-foreground:var(--foreground)] *:w-full *:max-w-none">\n        <Card05 />')
    expect(src.match(/<Card07 \/>/g)).toHaveLength(2)
    // Node kosong tidak ikut; jaraknya dijaga dengan col-start.
    expect(src).toContain('<div class="col-span-12 sm:col-span-6 lg:col-span-3 *:w-full *:max-w-none lg:col-start-7">\n        <Card07 />')
    expect(src).toContain('lg:col-span-6 *:w-full *:max-w-none lg:col-start-4">\n        <Card11 />')
    expect(src).not.toContain('" />')
  })

  it('names the file after the block', () => {
    expect(fileName('Sales overview')).toBe('SalesOverview.vue')
    expect(fileName('Untitled block')).toBe('DashboardBlock.vue')
    expect(fileName('2025 report')).toBe('Block2025Report.vue')
  })
})

describe('block builder helpers', () => {
  it('every item has a friendly label and every preset a name', () => {
    for (const [name, meta] of Object.entries(catalog))
      expect(meta.label?.length, name).toBeGreaterThan(3)
    for (const preset of ROW_PRESETS)
      expect(PRESET_LABELS[preset]).toBeTruthy()
  })

  it('starters load completely: every item fits its node', () => {
    for (const starter of STARTERS) {
      const s = parseState(starter.query, catalog)
      const declared = new URLSearchParams(starter.query).get('b')!.split(/[;,]/).filter(c => c.includes(':')).length
      expect(s.nodes.filter(n => n.item)).toHaveLength(declared)
      expect(s.name).toBe(starter.title)
    }
  })

  it('places a clicked item in the first empty node that fits, then a free gap, then a new row', () => {
    let s = addLayout(addLayout(emptyState(), 's-s-s-s'), 'xl-m')
    s = setItem(s, catalog, idAt(s, 0, 0), 'card-07')
    const a = autoPlace(s, catalog, 'card-12')!
    expect(map(a.state)[0]).toBe('0S:card-07 3S:card-12 6S 9S')
    const b = autoPlace(s, catalog, 'chart-area-interactive')!
    expect(map(b.state)[1]).toBe('0XL:chart-area-interactive 8M')
    const gap = parseState('?b=0l:card-11', catalog)
    expect(map(autoPlace(gap, catalog, 'card-10')!.state)).toEqual(['0L:card-11 6L:card-10'])
    expect(map(autoPlace(gap, catalog, 'table-09')!.state)).toEqual(['0L:card-11', '0XXL:table-09'])
    expect(map(autoPlace(emptyState(), catalog, 'chart-pie-donut')!.state)).toEqual(['0M:chart-pie-donut'])
    let full = emptyState()
    for (let i = 0; i < MAX_ROWS; i++)
      full = autoPlace(full, catalog, 'table-09')!.state
    expect(autoPlace(full, catalog, 'card-07')).toBeNull()
    expect(usedItems(full)).toEqual(['table-09'])
  })

  it('undoes and redoes', () => {
    const s0 = emptyState()
    const s1 = addLayout(s0, 'l-l')
    let h = record(emptyHistory(), s0)
    const back = undo(h, s1)!
    expect(back.state).toBe(s0)
    const again = redo(back.history, back.state)!
    expect(again.state).toBe(s1)
    h = record(back.history, s0)
    expect(h.future).toEqual([])
    expect(undo(emptyHistory(), s0)).toBeNull()
  })
})

describe('library (8.3b)', () => {
  it('groups stats, charts by kind, then tables and cards', () => {
    const groups = libraryGroups(catalog)
    expect(groups.map(g => g.title)).toEqual(['Stats', 'Charts', 'Tables', 'Cards'])
    expect(groups[0].subgroups).toEqual([{ title: null, items: ['stat-01', 'stat-02', 'stat-03', 'stat-04'] }])
    expect(groups[1].subgroups.map(s => s.title)).toEqual(['Area', 'Bar', 'Line', 'Pie'])
    expect(groups[1].subgroups[3].items).toContain('chart-pie-donut')
    expect(groups[2].subgroups).toEqual([{ title: null, items: ['table-04', 'table-05', 'table-06', 'table-08', 'table-09', 'table-10'] }])
    const all = groups.flatMap(g => g.subgroups.flatMap(s => s.items))
    expect(all.sort()).toEqual(Object.keys(catalog).sort())
  })

  it('searches labels, code names, sizes and descriptions; every word must match', () => {
    const names = (q: string, describe?: (n: string) => string) => libraryGroups(catalog, { query: q, describe }).flatMap(g => g.subgroups.flatMap(s => s.items))
    expect(names('donut')).toEqual(['chart-pie-donut', 'chart-pie-donut-text'])
    expect(names('DONUT total')).toEqual(['chart-pie-donut-text'])
    expect(names('table-05')).toEqual(['table-05'])
    expect(names('pricing')).toEqual(['card-05'])
    expect(names('xxl table')).toEqual(['table-04', 'table-05', 'table-09', 'table-10'])
    expect(names('hollow', n => (n === 'chart-pie-donut' ? 'A donut chart with a hollow center.' : ''))).toEqual(['chart-pie-donut'])
    expect(libraryGroups(catalog, { query: 'nothing-like-this' })).toEqual([])
  })

  it('combines search with the selected node size', () => {
    const groups = libraryGroups(catalog, { size: 'S', query: 'card' })
    expect(groups.map(g => g.title)).toEqual(['Cards'])
    expect(groups[0].subgroups[0].items).toEqual(['card-05', 'card-06', 'card-07', 'card-12'])
  })
})

describe('shared with the CLI (8.5)', () => {
  it('the CLI knows exactly the items that stretch', () => {
    const stretching = Object.entries(catalog).filter(([, m]) => m.stretch).map(([n]) => n).sort()
    expect([...STRETCH_ITEMS].sort()).toEqual(stretching)
  })

  it('a Block Builder link becomes the same block file in the CLI as in Setup', () => {
    for (const starter of STARTERS) {
      const site = blockSource(parseState(starter.query, catalog), catalog)
      const { nodes } = parseBlockLink(`https://kliping.pro/builder/block${starter.query}`)
      const cli = cliBlockSource(nodes, { importOf: n => `@/components/${n.startsWith('chart-') ? 'charts' : 'variants'}/${n}/${n}.vue` })
      expect(cli, starter.id).toBe(site)
    }
  })
})

describe('dashboard mode (Template Builder, KLIPING-BUILDER.md › 6)', () => {
  it('a fourth chart in a row drops to a new row below (R7)', async () => {
    const { limitChartsPerRow, parseState } = await import('./block-builder')
    const s = parseState('?b=0s:chart-pie-simple,3s:chart-pie-donut,6s:chart-pie-stacked,9s:chart-pie-donut-text;0xxl:table-09', catalog)
    const { state, moved } = limitChartsPerRow(s)
    expect(moved).toBe(1)
    const rows = state.nodes.reduce<string[][]>((acc, n) => ((acc[n.y] ??= []).push(n.item ?? ''), acc), [])
    expect(rows[0]).toEqual(['chart-pie-simple', 'chart-pie-donut', 'chart-pie-stacked'])
    expect(rows[1]).toEqual(['chart-pie-donut-text'])
    expect(rows[2]).toEqual(['table-09'])
    expect(limitChartsPerRow(state).moved).toBe(0)
  })

  it('cards do not count as charts', async () => {
    const { limitChartsPerRow, parseState } = await import('./block-builder')
    const s = parseState('?b=0s:card-07,3s:chart-pie-simple,6s:chart-pie-donut,9s:chart-pie-stacked', catalog)
    expect(limitChartsPerRow(s).moved).toBe(0)
  })

  it('the dashboard starters are valid, follow R7, and open with KPI cards (R6)', async () => {
    const { DASHBOARD_STARTERS, limitChartsPerRow, parseState, startsWithKpis } = await import('./block-builder')
    for (const st of DASHBOARD_STARTERS) {
      const s = parseState(st.query, catalog)
      expect(s.nodes.every(n => n.item)).toBe(true)
      expect(limitChartsPerRow(s).moved).toBe(0)
      expect(startsWithKpis(s)).toBe(true)
    }
  })

  it('"Start with KPIs" inserts four stat cards on top and pushes the rest down', async () => {
    const { addKpiRow, KPI_ROW, parseState, startsWithKpis } = await import('./block-builder')
    const s = parseState('?b=0xl:chart-bar-interactive,8m:chart-bar-horizontal;0xxl:table-09', catalog)
    expect(startsWithKpis(s)).toBe(false)
    const next = addKpiRow(s)
    expect(startsWithKpis(next)).toBe(true)
    const rows = next.nodes.reduce<string[][]>((acc, n) => ((acc[n.y] ??= []).push(`${n.x}${n.size}:${n.item}`), acc), [])
    expect(rows[0]).toEqual(KPI_ROW.map((item, i) => `${i * 3}S:${item}`))
    expect(rows[1]).toEqual(['0XL:chart-bar-interactive', '8M:chart-bar-horizontal'])
    expect(rows[2]).toEqual(['0XXL:table-09'])
    expect(new Set(next.nodes.map(n => n.id)).size).toBe(next.nodes.length)
    // Kanvas kosong tidak ditawari; baris penuh (batas 12) tidak berubah.
    expect(startsWithKpis({ ...s, nodes: [] })).toBe(true)
    const full = parseState(`?b=${Array.from({ length: 12 }, () => '0xxl:table-09').join(';')}`, catalog)
    expect(addKpiRow(full)).toBe(full)
  })

  it('every stat card fits small and medium nodes', () => {
    for (const n of ['stat-01', 'stat-02', 'stat-03', 'stat-04'])
      expect(catalog[n].sizes).toEqual(['S', 'M'])
  })
})
