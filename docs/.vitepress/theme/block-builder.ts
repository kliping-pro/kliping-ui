import type { BlockSize, BlockTone, LinkNode } from '../../../packages/cli/src/utils/block-link'
import {
  BLOCK_SIZES,
  BLOCK_TONES,
  blockFileName,
  blockItems,
  blockSource as linkBlockSource,
  compactNodes,
  MAX_NODES,
  MAX_ROWS,
  nodeClasses,
  nodeRows,
  nodesParam,
  parseBlockQuery,
  SIZE_COLUMNS,
} from '../../../packages/cli/src/utils/block-link'
import { klipingAdd } from '../kliping-command.mjs'

// Format tautan, kelas kolom/nada, dan berkas block ada di modul bersama CLI
// (`packages/cli/src/utils/block-link.ts`) — `create --from` menulis berkas yang sama.
export { MAX_NODES, MAX_ROWS, SIZE_CLASSES, SIZE_COLUMNS, STRETCH_CLASSES, TONE_CLASSES } from '../../../packages/cli/src/utils/block-link'

/**
 * Block Builder (UI-8, KLIPING-BUILDER.md › 5) — logika murni, tanpa Vue.
 *
 * Block = node di grid 12 kolom (UI-8.3c): tiap node punya kolom awal, baris, dan
 * ukuran S/M/L/XL/XXL; isinya satu item (varian atau grafik) yang terdaftar untuk
 * ukuran itu di `src/registry/builder-slots.json`, plus satu nada. Node bebas
 * diseret; yang tertimpa menyingkir ke bawah, baris kosong dirapatkan. Kelas
 * kolom dan nada di sini dipakai bersama oleh pratinjau dan kode ekspor.
 */

export const SLOT_SIZES = BLOCK_SIZES
export type SlotSize = BlockSize

/** Tata letak cepat (satu baris node kosong) — id = ukuran node-nya, berurutan. */
export const ROW_PRESETS = ['s-s-s-s', 'm-m-m', 'l-l', 'l-s-s', 's-s-l', 'xl-m', 'm-xl', 'xxl'] as const
export type RowPreset = typeof ROW_PRESETS[number]

export const presetSizes = (preset: RowPreset): SlotSize[] =>
  preset.split('-').map(s => s.toUpperCase() as SlotSize)

/** Nama preset untuk pengguna (bukan "S S S S"). */
export const PRESET_LABELS: Record<RowPreset, string> = {
  's-s-s-s': 'Four equal',
  'm-m-m': 'Three equal',
  'l-l': 'Two halves',
  'l-s-s': 'Half + two small',
  's-s-l': 'Two small + half',
  'xl-m': 'Wide + side',
  'm-xl': 'Side + wide',
  'xxl': 'Full width',
}

/** Petunjuk di slot kosong: apa yang cocok, dalam bahasa pengguna. */
export const SIZE_HINTS: Record<SlotSize, string> = {
  S: 'Small card or pie chart',
  M: 'Card or chart',
  L: 'Chart, table or card',
  XL: 'Wide chart or table',
  XXL: 'Full-width chart or table',
}

export const isPreset = (value: string): value is RowPreset => (ROW_PRESETS as readonly string[]).includes(value)

export const TONES = BLOCK_TONES
export type Tone = BlockTone

/** `label` = nama ramah di pustaka (nama kode tetap tampil kecil di bawahnya). */
export interface SlotMeta { label: string, sizes: SlotSize[], stretch?: boolean }
export type SlotCatalog = Record<string, SlotMeta>

/**
 * Satu node di kanvas: item (atau kosong = tempat yang disiapkan tata letak cepat),
 * nada, ukuran, kolom awal `x` (0–11) dan baris `y`. Satu baris = satu grid 12
 * kolom; node di baris yang sama tidak pernah bertumpuk, boleh berjarak.
 * `id` hanya untuk Builder (kunci render, pilihan) — tidak masuk URL maupun ekspor.
 */
export interface BlockNode extends LinkNode { id: number }
export interface BlockState { name: string, nodes: BlockNode[] }

export const DEFAULT_NAME = 'Untitled block'

export const fits = (catalog: SlotCatalog, item: string, size: SlotSize) => !!catalog[item]?.sizes.includes(size)

/** Item yang cocok untuk satu ukuran, urut nama. */
export const itemsFor = (catalog: SlotCatalog, size: SlotSize) =>
  Object.keys(catalog).filter(name => fits(catalog, name, size)).sort()

export const emptyState = (): BlockState => ({ name: DEFAULT_NAME, nodes: [] })

export const span = (n: Pick<BlockNode, 'size'>) => SIZE_COLUMNS[n.size]

/** Ukuran yang boleh dipakai node: ukuran item, atau semua bila kosong. */
export const sizesFor = (catalog: SlotCatalog, item: string | null): SlotSize[] =>
  item ? SLOT_SIZES.filter(size => fits(catalog, item, size)) : [...SLOT_SIZES]

/** Jumlah baris (node selalu dirapatkan: baris 0…n-1 tidak ada yang kosong). */
export const rowCount = (s: BlockState) => (s.nodes.length ? Math.max(...s.nodes.map(n => n.y)) + 1 : 0)

/** Node per baris, urut kiri ke kanan. */
export const rowsOf = (s: BlockState): BlockNode[][] => nodeRows(s.nodes)

export const nodeById = (s: BlockState, id: number) => s.nodes.find(n => n.id === id)

const nextId = (nodes: BlockNode[]) => nodes.reduce((m, n) => Math.max(m, n.id), 0) + 1

const collide = (a: { x: number, size: SlotSize }, b: { x: number, size: SlotSize }) =>
  a.x < b.x + SIZE_COLUMNS[b.size] && b.x < a.x + SIZE_COLUMNS[a.size]

const compact = compactNodes

function commit(s: BlockState, nodes: BlockNode[]): BlockState {
  const next = compact(nodes)
  if (next.length > MAX_NODES || (next.length && Math.max(...next.map(n => n.y)) >= MAX_ROWS))
    return s
  return { ...s, nodes: next }
}

/**
 * Tujuan penempatan. `insert` = baris baru disisipkan di `y` (baris lama turun);
 * tanpa `insert` = masuk ke baris `y` (baris setelah yang terakhir = baris baru).
 */
export interface Target { x: number, y: number, insert?: boolean }

const clampX = (x: number, size: SlotSize) => Math.max(0, Math.min(Math.round(x), 12 - SIZE_COLUMNS[size]))

/**
 * Menaruh node di tujuan. Node berisi di baris tujuan yang tertimpa menyingkir ke
 * bawah — semuanya pindah ke satu baris baru tepat di bawahnya, kolomnya tetap;
 * node kosong yang tertimpa hilang. Lalu baris kosong dirapatkan. Lewat batas
 * baris/node → keadaan tetap.
 */
function put(s: BlockState, others: BlockNode[], node: BlockNode, to: Target): BlockState {
  const x = clampX(to.x, node.size)
  const placed = { ...node, x, y: Math.max(0, Math.round(to.y)) }
  const shift = (from: number) => others.map(n => (n.y >= from ? { ...n, y: n.y + 1 } : n))
  if (to.insert)
    return commit(s, [...shift(placed.y), placed])
  const hit = others.filter(n => n.y === placed.y && collide(n, placed))
  // Node kosong hanya penanda tempat: yang tertimpa hilang, tidak ikut turun.
  const rest = others.filter(n => n.item || !hit.includes(n))
  const pushed = hit.filter(n => n.item)
  if (!pushed.length)
    return commit(s, [...rest, placed])
  const moved = rest.map(n => (n.y > placed.y ? { ...n, y: n.y + 1 } : pushed.includes(n) ? { ...n, y: placed.y + 1 } : n))
  return commit(s, [...moved, placed])
}

// ── Perubahan (selalu keadaan baru) ─────────────────────────────────────────

/** Node baru di tujuan (dari pustaka, atau kosong). Item yang tidak cocok ukurannya ditolak. */
export function addNode(s: BlockState, catalog: SlotCatalog, node: { item: string | null, size: SlotSize, tone?: Tone }, to: Target): { state: BlockState, id: number } | null {
  if (node.item && !fits(catalog, node.item, node.size))
    return null
  const id = nextId(s.nodes)
  const state = put(s, s.nodes, { id, item: node.item, tone: node.tone ?? 'default', size: node.size, x: 0, y: 0 }, to)
  return state === s ? null : { state, id }
}

/** Memindah node (seret atau panah). */
export function moveNode(s: BlockState, id: number, to: Target): BlockState {
  const node = nodeById(s, id)
  if (!node)
    return s
  const same = !to.insert && node.y === to.y && node.x === clampX(to.x, node.size)
  return same ? s : put(s, s.nodes.filter(n => n.id !== id), node, to)
}

/** Ubah lebar (tarik tepi kanan): hanya ke ukuran yang diizinkan item; tetangga yang tertimpa turun. */
export function resizeNode(s: BlockState, catalog: SlotCatalog, id: number, size: SlotSize): BlockState {
  const node = nodeById(s, id)
  if (!node || node.size === size || !sizesFor(catalog, node.item).includes(size))
    return s
  return put(s, s.nodes.filter(n => n.id !== id), { ...node, size }, { x: node.x, y: node.y })
}

/** Ukuran yang diizinkan, terdekat dengan lebar `columns`. */
export function snapSize(catalog: SlotCatalog, item: string | null, columns: number): SlotSize {
  return sizesFor(catalog, item).reduce((best, size) =>
    Math.abs(SIZE_COLUMNS[size] - columns) < Math.abs(SIZE_COLUMNS[best] - columns) ? size : best)
}

export const removeNode = (s: BlockState, id: number): BlockState =>
  nodeById(s, id) ? { ...s, nodes: compact(s.nodes.filter(n => n.id !== id)) } : s

function updateNode(s: BlockState, id: number, change: (n: BlockNode) => BlockNode): BlockState {
  return nodeById(s, id) ? { ...s, nodes: s.nodes.map(n => (n.id === id ? change(n) : n)) } : s
}

/** Mengisi node — ditolak (keadaan tetap) bila item tidak cocok untuk ukurannya. */
export function setItem(s: BlockState, catalog: SlotCatalog, id: number, item: string): BlockState {
  const node = nodeById(s, id)
  if (!node || node.item === item || !fits(catalog, item, node.size))
    return s
  return updateNode(s, id, n => ({ ...n, item }))
}

/** Mengosongkan node; tempatnya tetap ada. */
export const clearNode = (s: BlockState, id: number) =>
  nodeById(s, id)?.item ? updateNode(s, id, n => ({ ...n, item: null })) : s

export const setTone = (s: BlockState, id: number, tone: Tone) =>
  nodeById(s, id)?.tone === tone ? s : updateNode(s, id, n => ({ ...n, tone }))

// ── Tata letak cepat & baris ────────────────────────────────────────────────

/** Tata letak cepat: satu baris baru di bawah berisi node kosong sesuai preset. */
export function addLayout(s: BlockState, preset: RowPreset): BlockState {
  const y = rowCount(s)
  let x = 0
  let id = nextId(s.nodes)
  const added = presetSizes(preset).map((size) => {
    const node: BlockNode = { id: id++, item: null, tone: 'default', size, x, y }
    x += SIZE_COLUMNS[size]
    return node
  })
  return commit(s, [...s.nodes, ...added])
}

export const removeRow = (s: BlockState, row: number): BlockState =>
  s.nodes.some(n => n.y === row) ? { ...s, nodes: compact(s.nodes.filter(n => n.y !== row)) } : s

/** Pindahkan baris `from` sehingga berada di posisi `to` (0 = paling atas). */
export function moveRowTo(s: BlockState, from: number, to: number): BlockState {
  const count = rowCount(s)
  if (from < 0 || from >= count)
    return s
  const target = Math.max(0, Math.min(to, count - 1))
  if (target === from)
    return s
  const order = Array.from({ length: count }, (_, i) => i)
  order.splice(from, 1)
  order.splice(target, 0, from)
  const map = new Map(order.map((old, i) => [old, i]))
  return { ...s, nodes: compact(s.nodes.map(n => ({ ...n, y: map.get(n.y)! }))) }
}

export const moveRow = (s: BlockState, row: number, dir: 1 | -1) => moveRowTo(s, row, row + dir)

// ── Panah (keyboard & toolbar) ──────────────────────────────────────────────

export type Direction = 'left' | 'right' | 'up' | 'down'

/**
 * Hasil satu tekan panah, atau `null` bila tidak bisa.
 * - Kiri/kanan: geser satu kolom; bila menempel tetangga, bertukar tempat dengannya.
 * - Atas/bawah: ke baris di atas/bawah pada kolom yang sama (yang tertimpa turun);
 *   di baris paling atas/bawah yang masih berbagi baris → baris sendiri.
 */
export function nudge(s: BlockState, id: number, dir: Direction): BlockState | null {
  const node = nodeById(s, id)
  if (!node)
    return null
  const lane = s.nodes.filter(n => n.y === node.y && n.id !== id)
  const w = span(node)
  if (dir === 'left' || dir === 'right') {
    const right = dir === 'right'
    const neighbour = lane.find(n => (right ? n.x === node.x + w : n.x + span(n) === node.x))
    if (neighbour) {
      const start = right ? node.x : neighbour.x
      const first = right ? neighbour : node
      const second = right ? node : neighbour
      return {
        ...s,
        nodes: s.nodes.map((n) => {
          if (n.id === first.id)
            return { ...n, x: start }
          if (n.id === second.id)
            return { ...n, x: start + span(first) }
          return n
        }),
      }
    }
    const x = node.x + (right ? 1 : -1)
    return x < 0 || x + w > 12 ? null : moveNode(s, id, { x, y: node.y })
  }
  const last = rowCount(s) - 1
  if (dir === 'up') {
    if (node.y === 0)
      return lane.length ? moveNode(s, id, { x: node.x, y: 0, insert: true }) : null
    return moveNode(s, id, { x: node.x, y: node.y - 1 })
  }
  if (node.y === last)
    return lane.length ? moveNode(s, id, { x: node.x, y: last + 1 }) : null
  // Baris sendiri yang hilang saat node pergi menggeser indeks — `put` merapatkan setelahnya.
  return moveNode(s, id, { x: node.x, y: node.y + 1 })
}

// ── URL ─────────────────────────────────────────────────────────────────────
// `?n=Overview&b=0xl:chart-area-interactive,8m:card-05~muted;0xxl:table-09` — format
// dan pembacanya di modul bersama (`nodesParam`, `parseBlockQuery`); tautan lama `r=`
// (baris preset) tetap terbaca.

export function stateQuery(s: BlockState): string {
  const rows = nodesParam(s.nodes)
  const parts = []
  if (s.name && s.name !== DEFAULT_NAME)
    parts.push(`n=${encodeURIComponent(s.name)}`)
  if (rows)
    parts.push(`b=${rows}`)
  return parts.length ? `?${parts.join('&')}` : ''
}

/**
 * Membaca keadaan dari query. Data asing tidak pernah galat: node rusak, keluar
 * grid, atau menimpa node sebelumnya di baris yang sama → dibuang; item tak dikenal
 * atau salah ukuran → node kosong; nada tak dikenal → default.
 */
export function parseState(search: string, catalog: SlotCatalog): BlockState {
  const { name, nodes } = parseBlockQuery(search, (item, size) => fits(catalog, item, size))
  return { name: name ?? DEFAULT_NAME, nodes: nodes.map((n, i) => ({ ...n, id: i + 1 })) }
}

// ── Ekspor ──────────────────────────────────────────────────────────────────

/** Grafik dipasang ke `components/charts/`, varian ke `components/variants/`. */
export const itemFolder = (name: string) => (name.startsWith('chart-') ? 'charts' : 'variants')

export { componentName } from '../../../packages/cli/src/utils/block-link'

/** "Sales overview" → `SalesOverview.vue`; nama kosong/bawaan → `DashboardBlock.vue`. */
export const fileName = (name: string) => blockFileName(name === DEFAULT_NAME ? undefined : name)

export const usedItems = (s: BlockState) => blockItems(s.nodes)

export const installCommand = (s: BlockState) => klipingAdd(usedItems(s))

/** Kelas pembungkus satu node — sama di pratinjau dan di kode ekspor. */
export const slotClasses = nodeClasses

/** Berkas SFC block — sama persis dengan yang ditulis `kliping create --from`. */
export function blockSource(s: BlockState, catalog: SlotCatalog, componentsAlias = '@/components', container = false): string {
  return linkBlockSource(s.nodes, {
    importOf: name => `${componentsAlias}/${itemFolder(name)}/${name}/${name}.vue`,
    stretch: name => !!catalog[name]?.stretch,
    container,
  })
}

// ── Contoh siap pakai (layar awal) ──────────────────────────────────────────

export interface Starter { id: string, title: string, description: string, query: string }

/** Titik mulai di kanvas kosong — bentuk URL yang sama dengan tautan bagikan. */
export const STARTERS: Starter[] = [
  {
    id: 'sales',
    title: 'Sales overview',
    description: 'A wide trend chart, a donut total and a data table.',
    query: '?n=Sales%20overview&b=0xl:chart-area-interactive,8m:chart-pie-donut-text~muted;0xxl:table-09',
  },
  {
    id: 'analytics',
    title: 'Analytics',
    description: 'Two charts side by side, three small charts, one full-width trend.',
    query: '?n=Analytics&b=0l:chart-bar-multiple,6l:chart-line-default;0m:chart-pie-simple,4m:chart-bar-horizontal,8m:chart-pie-stacked~muted;0xxl:chart-line-interactive',
  },
  {
    id: 'products',
    title: 'Product grid',
    description: 'Product and promo cards in a row, then two content cards.',
    query: '?n=Product%20grid&b=0s:card-12,3s:card-12~muted,6s:card-06,9s:card-07~accent;0l:card-11,6l:card-10',
  },
]

/**
 * Contoh awal mode Dashboard (Template Builder, KLIPING-BUILDER.md › 6): baris kartu
 * KPI di atas, lalu tren, rincian, dan tabel (R6).
 */
export const DASHBOARD_STARTERS: Starter[] = [
  {
    id: 'sales-dashboard',
    title: 'Sales dashboard',
    description: 'Four KPI cards, a wide trend chart and a bar breakdown, then the orders table.',
    query: '?n=Sales%20dashboard&b=0s:stat-01,3s:stat-02,6s:stat-03,9s:stat-04;0xl:chart-bar-interactive,8m:chart-bar-horizontal~muted;0xxl:table-09',
  },
  {
    id: 'analytics-dashboard',
    title: 'Analytics dashboard',
    description: 'Three KPI cards, three charts side by side, then one full-width trend.',
    query: '?n=Analytics&b=0m:stat-02,4m:stat-04,8m:stat-01;0m:chart-bar-default,4m:chart-line-default,8m:chart-bar-multiple~muted;0xxl:chart-line-interactive',
  },
]

// ── Baris KPI (R5/R6, KLIPING-BUILDER.md › 6.1) ─────────────────────────────

const isStat = (item: string | null) => !!item?.startsWith('stat-')

/** Kartu yang dipakai "Start with KPIs": empat S, satu dari tiap kartu statistik. */
export const KPI_ROW = ['stat-01', 'stat-02', 'stat-03', 'stat-04'] as const

/** Baris pertama sudah memuat kartu statistik (atau kanvas masih kosong). */
export const startsWithKpis = (s: BlockState) =>
  !s.nodes.length || s.nodes.some(n => n.y === 0 && isStat(n.item))

/**
 * "Start with KPIs": baris empat kartu statistik S disisipkan paling atas, baris
 * lain turun satu. Lewat batas baris/node → keadaan tetap.
 */
export function addKpiRow(s: BlockState): BlockState {
  let id = nextId(s.nodes)
  const row: BlockNode[] = KPI_ROW.map((item, i) => ({ id: id++, item, tone: 'default', size: 'S', x: i * 3, y: 0 }))
  return commit(s, [...row, ...s.nodes.map(n => ({ ...n, y: n.y + 1 }))])
}

/** Paling banyak grafik sebaris di mode Dashboard (R7, KLIPING-BUILDER.md › 6.1). */
export const MAX_CHARTS_PER_ROW = 3
const isChart = (item: string | null) => !!item?.startsWith('chart-')

/**
 * Menegakkan R7: grafik ke-4 dst. di satu baris turun ke baris baru tepat di
 * bawahnya (yang paling kanan lebih dulu). Mengembalikan jumlah node yang dipindah.
 */
export function limitChartsPerRow(s: BlockState): { state: BlockState, moved: number } {
  let state = s
  let moved = 0
  for (let guard = 0; guard < MAX_NODES; guard++) {
    const rows = rowsOf(state)
    const y = rows.findIndex(r => r.filter(n => isChart(n.item)).length > MAX_CHARTS_PER_ROW)
    if (y < 0)
      break
    const extra = rows[y].filter(n => isChart(n.item)).at(-1)!
    const next = moveNode(state, extra.id, { x: extra.x, y: y + 1, insert: true })
    if (next === state)
      break
    state = next
    moved++
  }
  return { state, moved }
}

// ── Penempatan otomatis ─────────────────────────────────────────────────────

/**
 * Mengeklik item tanpa node terpilih: ke node kosong pertama yang ukurannya cocok;
 * lalu ke celah di baris yang ada (ukuran terbesar yang muat lebih dulu); lalu baris
 * baru di bawah. `null` bila block sudah penuh.
 */
export function autoPlace(s: BlockState, catalog: SlotCatalog, item: string): { state: BlockState, id: number } | null {
  const meta = catalog[item]
  if (!meta)
    return null
  const empty = rowsOf(s).flat().find(n => !n.item && meta.sizes.includes(n.size))
  if (empty)
    return { state: setItem(s, catalog, empty.id, item), id: empty.id }
  const sizes = [...meta.sizes].sort((a, b) => SIZE_COLUMNS[b] - SIZE_COLUMNS[a])
  const rows = rowsOf(s)
  for (const size of sizes) {
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x + SIZE_COLUMNS[size] <= 12; x++) {
        if (!rows[y].some(n => collide(n, { x, size })))
          return addNode(s, catalog, { item, size }, { x, y })
      }
    }
  }
  return addNode(s, catalog, { item, size: sizes[0] }, { x: 0, y: rows.length })
}

// ── Riwayat (undo / redo) ───────────────────────────────────────────────────

export interface History { past: BlockState[], future: BlockState[] }
export const HISTORY_LIMIT = 100
export const emptyHistory = (): History => ({ past: [], future: [] })

/** Mencatat keadaan sebelum perubahan; perubahan baru menghapus jalur redo. */
export const record = (h: History, before: BlockState): History =>
  ({ past: [...h.past, before].slice(-HISTORY_LIMIT), future: [] })

export function undo(h: History, current: BlockState): { history: History, state: BlockState } | null {
  const prev = h.past.at(-1)
  return prev ? { history: { past: h.past.slice(0, -1), future: [current, ...h.future] }, state: prev } : null
}

export function redo(h: History, current: BlockState): { history: History, state: BlockState } | null {
  const [next, ...future] = h.future
  return next ? { history: { past: [...h.past, current], future }, state: next } : null
}

// ── Pustaka: cari & kelompok (UI-8.3b) ──────────────────────────────────────

export interface LibraryGroup { title: string, subgroups: { title: string | null, items: string[] }[] }

const GROUP_ORDER = [
  { title: 'Stats', prefix: 'stat-' },
  { title: 'Charts', prefix: 'chart-' },
  { title: 'Tables', prefix: 'table-' },
  { title: 'Cards', prefix: 'card-' },
]
/** Subkelompok grafik dari namanya: `chart-area-…` → Area. */
const CHART_KINDS: Record<string, string> = { area: 'Area', bar: 'Bar', line: 'Line', pie: 'Pie' }

/** Cocok dengan pencarian: setiap kata ada di nama ramah, nama kode, ukuran, atau keterangan. */
export function matchesQuery(catalog: SlotCatalog, name: string, query: string, description = ''): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length)
    return true
  const meta = catalog[name]
  const haystack = `${meta?.label ?? ''} ${name} ${meta?.sizes.join(' ') ?? ''} ${description}`.toLowerCase()
  return words.every(w => haystack.includes(w))
}

/**
 * Isi pustaka: hanya item yang cocok ukuran node terpilih (bila ada) dan pencarian,
 * dikelompokkan Stats · Charts (per jenis) · Tables · Cards. Kelompok kosong tidak ikut.
 */
export function libraryGroups(catalog: SlotCatalog, options: { size?: SlotSize, query?: string, describe?: (name: string) => string } = {}): LibraryGroup[] {
  const names = Object.keys(catalog)
    .filter(n => !options.size || fits(catalog, n, options.size))
    .filter(n => matchesQuery(catalog, n, options.query ?? '', options.describe?.(n)))
    .sort()
  return GROUP_ORDER.map(({ title, prefix }) => {
    const items = names.filter(n => n.startsWith(prefix))
    if (prefix !== 'chart-')
      return { title, subgroups: items.length ? [{ title: null, items }] : [] }
    const kinds = [...new Set(items.map(n => n.split('-')[1]))]
    return { title, subgroups: kinds.map(k => ({ title: CHART_KINDS[k] ?? k, items: items.filter(n => n.split('-')[1] === k) })) }
  }).filter(g => g.subgroups.length)
}
