// Block Builder (UI-8.5, KLIPING-BUILDER.md › 5): format tautan dan berkas block —
// satu sumber untuk situs (docs/.vitepress/theme/block-builder.ts) dan CLI
// (`create --from`, `add --block`), jadi Setup di situs dan hasil CLI tidak bisa beda.
// Murni, tanpa alias `@/` dan tanpa dependensi: situs mengimpor berkas ini apa adanya.

export const BLOCK_SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const
export type BlockSize = typeof BLOCK_SIZES[number]

/** Width of each size on wide screens, in 12-column grid columns. */
export const SIZE_COLUMNS: Record<BlockSize, number> = { S: 3, M: 4, L: 6, XL: 8, XXL: 12 }

/**
 * Kelas kolom tiap ukuran. Di layar sempit semua selebar penuh; S dan M berdua
 * lebih dulu (mulai `sm` / `md`), lalu lebar aslinya mulai `lg`.
 */
export const SIZE_CLASSES: Record<BlockSize, string> = {
  S: 'col-span-12 sm:col-span-6 lg:col-span-3',
  M: 'col-span-12 md:col-span-6 lg:col-span-4',
  L: 'col-span-12 lg:col-span-6',
  XL: 'col-span-12 lg:col-span-8',
  XXL: 'col-span-12',
}

export const BLOCK_TONES = ['default', 'muted', 'accent', 'inverted'] as const
export type BlockTone = typeof BLOCK_TONES[number]

/**
 * Nada per node lewat token. `accent` = nuansa warna utama (`--primary` 10% di atas
 * `--background`) — `--accent` Kliping abu-abu muda, hampir sama dengan `muted`.
 * `inverted` memakai subtree `.dark` (permukaan gelap; di mode gelap sama dengan
 * default) — menukar `--background` dan `--foreground` di satu elemen membuat
 * keduanya saling merujuk dan sama-sama tidak berlaku.
 */
export const TONE_CLASSES: Record<BlockTone, string> = {
  default: '',
  muted: '[--card:var(--muted)] [--card-foreground:var(--foreground)]',
  accent: '[--card:color-mix(in_oklab,var(--primary)_10%,var(--background))] [--border:color-mix(in_oklab,var(--primary)_25%,var(--background))]',
  inverted: 'dark text-foreground',
}

/** Varian berlebar tetap (`w-[350px]`, `max-w-xs`) diregangkan memenuhi node. */
export const STRETCH_CLASSES = '*:w-full *:max-w-none'

/**
 * Item that may stretch to fill its node (`stretch` in `src/registry/builder-slots.json`;
 * the site's tests keep the two lists equal). The CLI has no catalog of its own.
 */
export const STRETCH_ITEMS: readonly string[] = ['card-04', 'card-05', 'card-06', 'card-07', 'card-09', 'card-10', 'card-11', 'card-12']

export const MAX_ROWS = 12
export const MAX_NODES = 48

/** One node of a block: item (or empty), tone, size, first column `x` (0–11) and row `y`. */
export interface LinkNode { item: string | null, tone: BlockTone, size: BlockSize, x: number, y: number }

const ITEM_NAME = /^[a-z0-9][a-z0-9-]*$/
const NODE = /^(\d{1,2})(s|m|l|xl|xxl)(?::([a-z0-9-]*))?(?:~([a-z]+))?$/

const toneOf = (raw = ''): BlockTone => ((BLOCK_TONES as readonly string[]).includes(raw) ? raw as BlockTone : 'default')
const isSize = (raw: string): raw is BlockSize => (BLOCK_SIZES as readonly string[]).includes(raw)
const collide = (a: { x: number, size: BlockSize }, b: { x: number, size: BlockSize }) =>
  a.x < b.x + SIZE_COLUMNS[b.size] && b.x < a.x + SIZE_COLUMNS[a.size]

/** Rows without nodes are closed up; nodes sorted by row, then column. */
export function compactNodes<T extends LinkNode>(nodes: T[]): T[] {
  const used = [...new Set(nodes.map(n => n.y))].sort((a, b) => a - b)
  const map = new Map(used.map((y, i) => [y, i]))
  return nodes.map(n => ({ ...n, y: map.get(n.y)! })).sort((a, b) => a.y - b.y || a.x - b.x)
}

/** Nodes per row, left to right. */
export function nodeRows<T extends LinkNode>(nodes: T[]): T[][] {
  const count = nodes.length ? Math.max(...nodes.map(n => n.y)) + 1 : 0
  const rows: T[][] = Array.from({ length: count }, () => [])
  for (const n of nodes)
    rows[n.y]?.push(n)
  return rows.map(r => r.sort((a, b) => a.x - b.x))
}

// `?n=Overview&b=0xl:chart-area-interactive,8m:chart-pie-donut-text~muted;0xxl:table-09`
// Baris dipisah `;`, node `,`: kolom awal + ukuran, `:` item (kosong boleh), `~` nada.
// Format lama (UI-8.2) `r=preset:item~nada,…;…` tetap terbaca.

/** The `b=` value of a set of nodes. */
export function nodesParam(nodes: LinkNode[]): string {
  return nodeRows(nodes).map(r => r.map(n =>
    `${n.x}${n.size.toLowerCase()}${n.item ? `:${n.item}` : ''}${n.tone !== 'default' ? `~${n.tone}` : ''}`).join(',')).join(';')
}

/**
 * Reads the nodes of a Block Builder query. Foreign data never throws: a broken
 * node, one outside the grid or overlapping an earlier node in its row is dropped;
 * an odd item name becomes an empty node; an unknown tone becomes `default`.
 * `accept` decides whether an item fits a size (the site checks its catalog).
 */
export function parseBlockQuery(search: string, accept: (item: string, size: BlockSize) => boolean = () => true): { name: string | undefined, nodes: LinkNode[] } {
  const params = new URLSearchParams(search)
  const name = (params.get('n') ?? '').trim().slice(0, 60) || undefined
  const nodes: LinkNode[] = []
  const push = (y: number, x: number, size: BlockSize, rawItem: string, tone: BlockTone) => {
    const item = ITEM_NAME.test(rawItem) && accept(rawItem, size) ? rawItem : null
    const node = { item, tone, size, x, y }
    if (x + SIZE_COLUMNS[size] <= 12 && nodes.length < MAX_NODES && !nodes.some(n => n.y === y && collide(n, node)))
      nodes.push(node)
  }
  const grid = params.get('b')
  if (grid !== null) {
    grid.split(';').slice(0, MAX_ROWS).forEach((row, y) => {
      for (const cell of row.split(',')) {
        const m = NODE.exec(cell.trim())
        if (m)
          push(y, Number(m[1]), m[2].toUpperCase() as BlockSize, m[3] ?? '', toneOf(m[4]))
      }
    })
  }
  else {
    let y = 0
    for (const chunk of (params.get('r') ?? '').split(';')) {
      const [preset = '', rest = ''] = chunk.split(':')
      const sizes = preset.split('-').map(s => s.toUpperCase())
      if (!preset || !sizes.every(isSize) || sizes.reduce((n, s) => n + SIZE_COLUMNS[s as BlockSize], 0) !== 12 || y >= MAX_ROWS)
        continue
      const cells = rest.split(',')
      let x = 0
      sizes.forEach((size, i) => {
        const [rawItem = '', rawTone] = (cells[i] ?? '').split('~')
        push(y, x, size as BlockSize, rawItem, toneOf(rawTone))
        x += SIZE_COLUMNS[size as BlockSize]
      })
      y++
    }
  }
  return { name, nodes: compactNodes(nodes) }
}

/** A Block Builder link (`…/builder/block?…`), as opposed to a Template Builder link (`…/builder?…`). */
export function isBlockLink(link: string): boolean {
  try {
    return /\/builder\/block\/?$/.test(new URL(link).pathname)
  }
  catch {
    return false
  }
}

/** Reads a Block Builder link; throws when it is not one or places no item. */
export function parseBlockLink(link: string): { name: string | undefined, nodes: LinkNode[] } {
  if (!isBlockLink(link))
    throw new Error(`Not a Block Builder link: ${link}`)
  const parsed = parseBlockQuery(new URL(link).search)
  if (!parsed.nodes.some(n => n.item))
    throw new Error(`The Block Builder link places no items (b=…): ${link}`)
  return parsed
}

/** Items on the block, once each, in reading order. */
export const blockItems = (nodes: LinkNode[]) =>
  [...new Set(nodeRows(nodes).flat().map(n => n.item).filter((n): n is string => !!n))]

/** `card-07` → `Card07`, `chart-area-interactive` → `ChartAreaInteractive`. */
export const componentName = (name: string) =>
  name.split(/[^a-z0-9]+/i).filter(Boolean).map(p => p[0]!.toUpperCase() + p.slice(1)).join('')

/** "Sales overview" → `SalesOverview.vue`; no name → `DashboardBlock.vue`. */
export function blockFileName(name?: string): string {
  const base = componentName(name || 'dashboard block') || 'DashboardBlock'
  return `${/^[a-z]/i.test(base) ? base : `Block${base}`}.vue`
}

/**
 * Breakpoint layar → container query (`sm`→`@2xl`, `md`→`@3xl`, `lg`→`@5xl`) — pemetaan
 * yang sama dengan pratinjau Builder. Dipakai block di dalam kerangka dashboard:
 * lebarnya ditentukan ruang di samping sidebar, bukan lebar layar.
 */
export function toContainerClasses(classes: string): string {
  return classes.replace(/(^|\s)(sm|md|lg):/g, (_, space, bp) => `${space}@${({ sm: '2xl', md: '3xl', lg: '5xl' } as Record<string, string>)[bp]}:`)
}

/** Classes of one node's wrapper — the same in the Builder preview and the block file. */
export function nodeClasses(size: BlockSize, tone: BlockTone, stretch: boolean): string {
  return [SIZE_CLASSES[size], TONE_CLASSES[tone], stretch ? STRETCH_CLASSES : ''].filter(Boolean).join(' ')
}

/**
 * The block SFC: one 12-column grid per row. Empty nodes are left out; gaps (empty
 * nodes or on purpose) are kept with `lg:col-start-*` — on narrow screens nodes stack.
 */
export function blockSource(nodes: LinkNode[], options: { importOf: (item: string) => string, stretch?: (item: string) => boolean, typescript?: boolean, container?: boolean }): string {
  const cls = (c: string) => (options.container ? toContainerClasses(c) : c)
  const stretch = options.stretch ?? (item => STRETCH_ITEMS.includes(item))
  const imports = blockItems(nodes).map(name => `import ${componentName(name)} from '${options.importOf(name)}'`).join('\n')
  const rows = nodeRows(nodes).map(r => r.filter(n => n.item)).filter(r => r.length).map((r) => {
    let end = 0
    const cells = r.map((n) => {
      const start = n.x !== end ? `lg:col-start-${n.x + 1}` : ''
      end = n.x + SIZE_COLUMNS[n.size]
      const classes = cls([nodeClasses(n.size, n.tone, stretch(n.item!)), start].filter(Boolean).join(' '))
      return `      <div class="${classes}">\n        <${componentName(n.item!)} />\n      </div>`
    })
    return `    <div class="grid grid-cols-12 gap-4">\n${cells.join('\n')}\n    </div>`
  }).join('\n')
  return `<script setup${options.typescript === false ? '' : ' lang="ts"'}>\n${imports}\n</script>\n\n<template>\n  <section class="${options.container ? '@container ' : ''}flex flex-col gap-4">\n${rows}\n  </section>\n</template>\n`
}
