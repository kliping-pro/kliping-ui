<script setup lang="ts">
import type { Component } from 'vue'
import type { BlockNode, BlockState, Direction, RowPreset, SlotCatalog, SlotSize, Starter, Target, Tone } from '../block-builder'
import {
  ArrowDownIcon,
  ArrowLeftIcon as MoveLeftIcon,
  ArrowRightIcon,
  ArrowLeftIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  EraserIcon,
  GaugeIcon,
  GripVerticalIcon,
  KeyboardIcon,
  LinkIcon,
  MenuIcon,
  MonitorIcon,
  MoonIcon,
  PackageIcon,
  PanelLeftIcon,
  PlusIcon,
  Redo2Icon,
  SearchIcon,
  SmartphoneIcon,
  SunIcon,
  TabletIcon,
  Trash2Icon,
  Undo2Icon,
  XIcon,
} from '@lucide/vue'
import { useMediaQuery, useMounted } from '@vueuse/core'
import { useData, withBase } from 'vitepress'
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { TreeItem, TreeRoot } from 'reka-ui'
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useClipboard } from '@/composables/use-clipboard'
import descriptions from '@/registry/descriptions.json'
import slots from '@/registry/builder-slots.json'
import {
  addLayout,
  addNode,
  autoPlace,
  blockSource,
  clearNode,
  DEFAULT_NAME,
  emptyHistory,
  emptyState,
  fileName,
  fits,
  installCommand,
  itemFolder,
  libraryGroups,
  MAX_ROWS,
  moveNode,
  moveRow,
  moveRowTo,
  nodeById,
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
  SIZE_HINTS,
  sizesFor,
  snapSize,
  DASHBOARD_STARTERS,
  addKpiRow,
  limitChartsPerRow,
  MAX_CHARTS_PER_ROW,
  startsWithKpis,
  STARTERS,
  stateQuery,
  STRETCH_CLASSES,
  TONE_CLASSES,
  TONES,
  undo,
  usedItems,
} from '../block-builder'
import type { Frame } from '../../../../packages/cli/src/utils/dashboard-frame'
import { dashboardSource, FRAME_ITEMS, FRAME_LABELS, FRAME_NAV, FRAMES, frameOf } from '../../../../packages/cli/src/utils/dashboard-frame'
import { klipingAdd, klipingAddBlock, klipingCreateFrom } from '../../kliping-command.mjs'
import PackageCommand from '../PackageCommand.vue'
import BuilderNav from './BuilderNav.vue'
import BuilderTheme from './BuilderTheme.vue'
import ThemeSetupStep from './ThemeSetupStep.vue'

/**
 * Block Builder (UI-8, KLIPING-BUILDER.md › 5): block dari varian dan grafik
 * sebagai node di grid 12 kolom (8.3c). Node diseret bebas dan menempel ke kolom;
 * yang tertimpa menyingkir ke bawah; lebar diubah dengan menarik tepi kanan, hanya
 * ke ukuran S/M/L/XL/XXL yang diizinkan item (`builder-slots.json`).
 *
 * - Pratinjau = komponen asli (bukan iframe, bukan gambar), dengan kelas nada dan
 *   regang yang sama dengan kode ekspor. Lebar kanvas Desktop/Tablet/Mobile
 *   memakai container query sebagai padanan breakpoint layar di kode ekspor
 *   (`sm`→`@2xl`, `md`→`@3xl`, `lg`→`@5xl`); isi varian sendiri tetap mengikuti
 *   lebar layar peramban.
 * - Isi node `inert`: mengeklik node = memilihnya, tidak menekan tombol demo.
 * - Keadaan di URL (`?n=…&b=…`), dibaca setelah terpasang (render server =
 *   kanvas kosong, hidrasi tidak berselisih).
 * - Seret: HTML5 drag & drop (pustaka → kanvas, node → tempat lain) dengan kotak
 *   tujuan yang menempel kolom; tarik tepi: pointer events. Keyboard: panah
 *   memindah, Shift+←/→ mengubah lebar.
 * - HP: ketuk node → panel bawah berisi item yang cocok, ukuran, dan nada.
 *
 * `mode="dashboard"` = Template Builder mode Dashboard (KLIPING-BUILDER.md › 6):
 * mesin yang sama, ditambah kerangka (`f=` di URL — sidebar + header, header saja,
 * atau sidebar + panel samping) yang tampil di sekeliling grid pada lebar yang
 * dipilih, aturan maksimal 3 grafik sebaris (R7), dan ekspor `Dashboard`
 * (`/builder/dashboard?…`, `create --from`).
 */
const props = withDefaults(defineProps<{ mode?: 'block' | 'dashboard' }>(), { mode: 'block' })
const dashboard = computed(() => props.mode === 'dashboard')
const catalog = slots.items as SlotCatalog
const describe = (name: string) => (descriptions as Record<string, string>)[name] ?? ''
const { isDark } = useData()
const mounted = useMounted()
const desktop = useMediaQuery('(min-width: 1024px)')
const isDesktop = computed(() => mounted.value && desktop.value)

// --- Komponen asli per item (dimuat saat dipakai) -----------------------------
const variantModules = import.meta.glob('@/variants/{card,stat,table}/*.vue')
const chartModules = import.meta.glob('@/charts/*.vue')
const kebab = (pascal: string) => pascal.replace(/(?<=[a-z\d])(?=[A-Z])/g, '-').toLowerCase()
const loaders: Record<string, () => Promise<unknown>> = {}
for (const [file, load] of Object.entries(variantModules))
  loaders[file.split('/').pop()!.replace(/\.vue$/, '')] = load
for (const [file, load] of Object.entries(chartModules))
  loaders[kebab(file.split('/').pop()!.replace(/\.vue$/, ''))] = load
const components = new Map<string, Component>()
function componentOf(name: string): Component | undefined {
  if (!components.has(name) && loaders[name])
    components.set(name, defineAsyncComponent(loaders[name] as () => Promise<Component>))
  return components.get(name)
}

/**
 * Kelas kolom pratinjau — padanan container query dari `SIZE_CLASSES` ekspor.
 * Kolom awal node (`--x`) baru berlaku di lebar `lg` (`@5xl`), sama dengan
 * `lg:col-start-*` di ekspor; di bawahnya node bertumpuk.
 */
const PREVIEW_SIZE: Record<SlotSize, string> = {
  S: 'col-span-12 @2xl:col-span-6 @5xl:col-span-3',
  M: 'col-span-12 @3xl:col-span-6 @5xl:col-span-4',
  L: 'col-span-12 @5xl:col-span-6',
  XL: 'col-span-12 @5xl:col-span-8',
  XXL: 'col-span-12',
}
const PREVIEW_START = '@5xl:col-start-(--x)'
const TONE_LABELS: Record<Tone, string> = { default: 'Default', muted: 'Muted', accent: 'Accent', inverted: 'Inverted' }
const SIZE_NAMES: Record<SlotSize, string> = { S: 'Small', M: 'Medium', L: 'Large', XL: 'Wide', XXL: 'Full width' }

// --- Keadaan -------------------------------------------------------------------
const state = ref<BlockState>(emptyState())
const rows = computed(() => rowsOf(state.value))
/** Node terpilih (id). */
const selected = ref<number | null>(null)
const selectedNode = computed(() => (selected.value === null ? undefined : nodeById(state.value, selected.value)))
const width = ref<'desktop' | 'tablet' | 'mobile'>('desktop')
/**
 * Grid pratinjau tiap baris dirender pada lebar sungguhan (1280 / 768 / 390) dan
 * diperkecil dengan CSS `zoom` agar muat di antara dua panel — container query
 * (susunan kolom) melihat lebar itu, tinggi baris ikut menyesuaikan sendiri.
 * Judul baris, contoh, dan "Quick layout" tidak ikut diperkecil; petunjuk node
 * kosong dan toolbar diperbesar balik agar tetap terbaca. HP: selebar layar.
 */
const WIDTHS = { desktop: 1280, tablet: 768, mobile: 390 }
const frame = ref<HTMLElement>()
const available = ref(0)
const target = computed(() => (isDesktop.value ? WIDTHS[width.value] : 0))
const scale = computed(() => (target.value && available.value ? Math.min(1, available.value / target.value) : 1))
const frameStyle = computed(() => (target.value && available.value ? { maxWidth: `${Math.min(target.value, available.value)}px` } : {}))
/**
 * Mode Dashboard: lebar kerangka pada lebar pratinjau yang dipilih — sama dengan
 * kode ekspor: sidebar 16rem mulai 768 px (di bawahnya laci), panel samping 20rem
 * mulai `xl` (1280 px), padding isi 24 px mulai `lg` (16 px di bawahnya). Grid
 * mendapat sisa lebarnya, jadi proporsi node sama dengan hasil jadinya.
 */
const chrome = computed(() => {
  const t = target.value
  if (!dashboard.value)
    return { sidebar: 0, panel: 0, pad: 0 }
  return {
    sidebar: dashFrame.value !== 'header' && t >= 768 ? 256 : 0,
    panel: dashFrame.value === 'panel' && t >= 1280 ? 320 + 16 : 0,
    pad: t >= 1024 ? 48 : 32,
  }
})
const contentWidth = computed(() => target.value - chrome.value.sidebar - chrome.value.panel - chrome.value.pad)
const gridStyle = computed(() => (target.value ? { width: `${dashboard.value ? contentWidth.value : target.value}px`, zoom: scale.value < 1 ? scale.value : undefined } : {}))
const chromeZoom = computed(() => (scale.value < 1 ? { zoom: scale.value } : {}))
const compactFrame = computed(() => dashboard.value && (!target.value || target.value < 768))
const unzoom = computed(() => (scale.value < 1 ? { zoom: 1 / scale.value } : undefined))
let observer: ResizeObserver | undefined
onMounted(() => {
  const main = frame.value?.parentElement
  if (!main)
    return
  observer = new ResizeObserver(() => {
    const pad = Number.parseFloat(getComputedStyle(main).paddingLeft) + Number.parseFloat(getComputedStyle(main).paddingRight)
    available.value = main.clientWidth - pad
  })
  observer.observe(main)
})
onBeforeUnmount(() => observer?.disconnect())
const sheetOpen = ref(false)
const setupOpen = ref(false)

// Riwayat: setiap perubahan susunan bisa dibatalkan (Ctrl+Z) — nama tidak ikut.
const history = ref(emptyHistory())
const sameNodes = (a: BlockState, b: BlockState) => JSON.stringify(a.nodes) === JSON.stringify(b.nodes)
/** `true` bila keadaan benar-benar berubah (dan tercatat di riwayat). */
function update(next: BlockState) {
  if (dashboard.value) {
    const limited = limitChartsPerRow(next)
    if (limited.moved) {
      next = limited.state
      toast(`${MAX_CHARTS_PER_ROW} charts per row at most — the extra chart moved to a new row`)
    }
  }
  if (next === state.value || (next.name === state.value.name && sameNodes(next, state.value)))
    return false
  history.value = record(history.value, state.value)
  state.value = next
  return true
}
/** "Start with KPIs" (mode Dashboard): empat kartu statistik di baris paling atas. */
function startWithKpis() {
  if (update(addKpiRow(state.value)))
    toast('Four KPI cards added on top', { action: { label: 'Undo', onClick: () => step('undo') } })
  else
    toast('No room for another row — remove one first')
}
function step(dir: 'undo' | 'redo') {
  const result = (dir === 'undo' ? undo : redo)(history.value, state.value)
  if (!result)
    return
  history.value = result.history
  state.value = result.state
  if (selected.value !== null && !nodeById(state.value, selected.value))
    selected.value = null
}
const labelOf = (name: string) => catalog[name]?.label ?? name

function startFrom(starter: Starter) {
  update(parseState(starter.query, catalog))
  selected.value = null
}

// Kerangka mode Dashboard (`f=`), dibaca bersama keadaan setelah terpasang.
const dashFrame = ref<Frame>('sidebar')
const fullQuery = (s: BlockState) => {
  const q = stateQuery(s)
  return dashboard.value ? `${q}${q ? '&' : '?'}f=${dashFrame.value}` : q
}

onMounted(() => {
  const parsed = parseState(window.location.search, catalog)
  state.value = dashboard.value ? limitChartsPerRow(parsed).state : parsed
  dashFrame.value = frameOf(new URLSearchParams(window.location.search).get('f'))
})
watch([state, dashFrame], () => {
  if (!mounted.value)
    return
  const { pathname, hash } = window.location
  window.history.replaceState(window.history.state, '', `${pathname}${fullQuery(state.value)}${hash}`)
}, { deep: true })

function select(id: number) {
  selected.value = id
  if (!isDesktop.value)
    sheetOpen.value = true
}

// Pustaka: tersaring ukuran node terpilih + pencarian (nama ramah, nama kode, ukuran, keterangan).
const query = ref('')
const library = computed(() => libraryGroups(catalog, { size: selectedNode.value?.size, query: query.value, describe }))

// --- Outline ala VS Code (8.3b) ---------------------------------------------------
// Pohon `Row › node`: klik/Enter = pilih node (kanvas menggulir ke sana); Alt+↑/↓ =
// pindah node (atau baris) seperti panah di kanvas. Baris yang ditutup diingat per sesi.
interface OutlineItem { key: string, kind: 'row' | 'node', row: number, label: string, detail: string, node?: BlockNode, children?: OutlineItem[] }
const outline = computed<OutlineItem[]>(() => rows.value.map((row, r) => ({
  key: `row-${r}`,
  kind: 'row',
  row: r,
  label: `Row ${r + 1}`,
  detail: row.map(n => n.size).join(' '),
  children: row.map(n => ({ key: `node-${n.id}`, kind: 'node', row: r, label: n.item ? labelOf(n.item) : 'Empty', detail: `${n.size} · col ${n.x + 1}`, node: n })),
})))
const collapsedRows = ref<string[]>([])
const expandedRows = computed(() => outline.value.map(o => o.key).filter(k => !collapsedRows.value.includes(k)))
function onOutlineExpanded(keys: string[]) {
  collapsedRows.value = outline.value.map(o => o.key).filter(k => !keys.includes(k))
}
const outlineSelected = computed(() => outline.value.flatMap(o => o.children ?? []).find(o => o.node?.id === selected.value))
function onOutlineSelect(event: CustomEvent<{ originalEvent: Event, isExpanded: boolean }>, entry: OutlineItem) {
  event.preventDefault()
  if (entry.kind === 'row') {
    // Enter pada baris: buka/tutup (Reka hanya lewat panah dan klik).
    if (event.detail.originalEvent instanceof KeyboardEvent)
      onOutlineExpanded(event.detail.isExpanded ? expandedRows.value.filter(k => k !== entry.key) : [...expandedRows.value, entry.key])
    return
  }
  selected.value = entry.node!.id
  nextTick(() => document.querySelector(`[data-node-id="${entry.node!.id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
}
function outlineMove(entry: OutlineItem, dir: 1 | -1) {
  if (entry.kind === 'row') {
    if (update(moveRow(state.value, entry.row, dir)))
      nextTick(() => document.querySelector<HTMLElement>(`[data-outline="row-${entry.row + dir}"]`)?.focus())
    return
  }
  selected.value = entry.node!.id
  const next = nudge(state.value, entry.node!.id, dir === 1 ? 'down' : 'up')
  if (!next)
    return
  update(next)
  pulseGrid()
  const moved = nodeById(state.value, entry.node!.id)!
  announcement.value = `Moved to row ${moved.y + 1}, column ${moved.x + 1}`
  nextTick(() => document.querySelector<HTMLElement>(`[data-outline="node-${moved.id}"]`)?.focus())
}

// Bilah block: lebar kanvas, pratinjau gelap (kanvas saja), pintasan.
/**
 * Satu gaya kontrol bersegmen di seluruh Builder (sama dengan Template Builder): wadah
 * kapsul bergaris tepi, pilihan aktif `bg-pill` — bukan wadah abu-abu.
 */
const SEGMENTED = 'kliping-segmented flex items-center gap-0.5 border p-0.5'
const segment = (on: boolean) => (on ? 'bg-pill text-foreground font-medium' : 'text-muted-foreground hover:text-foreground')

const WIDTH_OPTIONS = [
  { id: 'desktop', label: 'Desktop', icon: MonitorIcon },
  { id: 'tablet', label: 'Tablet', icon: TabletIcon },
  { id: 'mobile', label: 'Mobile', icon: SmartphoneIcon },
] as const
const previewDark = ref(false)
// CSS tema pilihan (Theme color) untuk Setup.
const theme = ref<{ css: string, fontImport: string | null }>({ css: '', fontImport: null })
const helpOpen = ref(false)
const SHORTCUTS = [
  ['← →', 'Move one column (swaps with a touching neighbour)'],
  ['↑ ↓', 'Move to the row above / below'],
  ['Shift ← →', 'Narrower / wider (allowed sizes only)'],
  ['Delete', 'Remove the node'],
  ['Esc', 'Deselect'],
  ['Alt ↑ ↓', 'In the Outline: move a node or a row'],
  ['Ctrl Z', 'Undo'],
  ['Ctrl ⇧ Z', 'Redo'],
  ['?', 'This list'],
] as const

const focusNode = (id: number) => nextTick(() => {
  const el = document.querySelector<HTMLElement>(`[data-node-id="${id}"]`)
  el?.focus({ preventScroll: true })
  el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
})

/**
 * Menaruh item. Node terpilih → mengisinya (pustaka sudah tersaring ukurannya).
 * Tanpa pilihan: node kosong yang cocok, celah di baris, atau baris baru —
 * klik di pustaka tidak pernah "tidak terjadi apa-apa".
 */
function place(name: string) {
  const node = selectedNode.value
  if (node) {
    update(setItem(state.value, catalog, node.id, name))
    sheetOpen.value = false
    return
  }
  const placed = autoPlace(state.value, catalog, name)
  if (!placed) {
    toast(`This block is full — ${MAX_ROWS} rows at most`)
    return
  }
  update(placed.state)
  selected.value = placed.id
  pulseGrid()
  focusNode(placed.id)
}

function quickLayout(preset: RowPreset) {
  const before = state.value
  if (!update(addLayout(state.value, preset))) {
    toast(`This block is full — ${MAX_ROWS} rows at most`)
    return
  }
  const added = state.value.nodes.filter(n => !nodeById(before, n.id))
  selected.value = added[0]?.id ?? null
  if (selected.value !== null)
    focusNode(selected.value)
}

function deleteRow(row: number) {
  update(removeRow(state.value, row))
  if (selected.value !== null && !nodeById(state.value, selected.value))
    selected.value = null
  toast(`Row ${row + 1} deleted`, { action: { label: 'Undo', onClick: () => step('undo') } })
}

function tone(value: Tone) {
  if (selectedNode.value)
    update(setTone(state.value, selectedNode.value.id, value))
}

function resize(size: SlotSize) {
  const node = selectedNode.value
  if (node && update(resizeNode(state.value, catalog, node.id, size))) {
    pulseGrid()
    announcement.value = `${SIZE_NAMES[size]}, ${SIZE_COLUMNS[size]} of 12 columns`
  }
}

function clearSelected() {
  if (selectedNode.value)
    update(clearNode(state.value, selectedNode.value.id))
}

function removeSelected() {
  const node = selectedNode.value
  if (!node)
    return
  update(removeNode(state.value, node.id))
  selected.value = null
  sheetOpen.value = false
  toast(node.item ? `${labelOf(node.item)} removed` : 'Empty node removed', { action: { label: 'Undo', onClick: () => step('undo') } })
}

// --- Seret ala Canva (8.3c) -----------------------------------------------------
// Pustaka → kanvas dan node → tempat lain memakai satu perhitungan: kolom dari
// posisi pointer di grid baris (menempel ke 12 kolom), baris dari posisi vertikal —
// di tepi atas/bawah baris = sisipkan baris baru. Grid 12 kolom samar dan kotak
// tujuan tampil selama menyeret.
type Drag = { kind: 'library', item: string, size: SlotSize } | { kind: 'node', id: number, grab: number }
const drag = ref<Drag | null>(null)
/** Tujuan saat ini: posisi grid, atau `fill` = jatuh ke node kosong yang cocok. */
const dropAt = ref<(Target & { size: SlotSize }) | { fill: number } | null>(null)
const rowDrag = ref<number | null>(null)
const rowDropAt = ref<number | null>(null)
const resizing = ref<number | null>(null)
const gridPulse = ref(false)
let pulseTimer: ReturnType<typeof setTimeout> | undefined
function pulseGrid() {
  gridPulse.value = true
  clearTimeout(pulseTimer)
  pulseTimer = setTimeout(() => (gridPulse.value = false), 900)
}
const showGrid = computed(() => !!drag.value || resizing.value !== null || gridPulse.value)
/** Garis bantu hanya di lebar Desktop — di bawah `lg` kolom awal tidak berlaku, node bertumpuk. */
const showGuides = computed(() => isDesktop.value && width.value === 'desktop')
/**
 * Posisi 13 garis bantu tegak: tepi kiri, tengah tiap celah antar kolom, tepi kanan
 * (garis mendatar = tepi atas/bawah tiap baris, di templat). Putus-putus dan samar. Celah
 * grid 16px ikut diperkecil `zoom`, jadi dihitung dengan skala yang sama.
 */
const guideLines = computed(() => {
  const gap = 16 * scale.value
  return Array.from({ length: 13 }, (_, c) => {
    if (c === 0)
      return '0px'
    if (c === 12)
      return 'calc(100% - 1px)'
    return `calc((100% - ${11 * gap}px) / 12 * ${c} + ${gap * c - gap / 2}px)`
  })
})
const announcement = ref('')

const dropBox = computed(() => (dropAt.value && 'size' in dropAt.value ? dropAt.value : null))
const isFillTarget = (id: number) => !!dropAt.value && 'fill' in dropAt.value && dropAt.value.fill === id
const boxColumns = (box: { x: number, size: SlotSize }) => ({ gridColumn: `${box.x + 1} / span ${SIZE_COLUMNS[box.size]}` })
/** Node yang akan menyingkir ke bawah (berisi) atau hilang (kosong) bila dijatuhkan di sini. */
function displaced(node: BlockNode) {
  const box = dropBox.value
  if (!box || box.insert || box.y !== node.y || (drag.value?.kind === 'node' && drag.value.id === node.id))
    return false
  return node.x < box.x + SIZE_COLUMNS[box.size] && box.x < node.x + SIZE_COLUMNS[node.size]
}

const DIRECTIONS = [
  { dir: 'left' as const, key: '←', icon: MoveLeftIcon },
  { dir: 'up' as const, key: '↑', icon: ArrowUpIcon },
  { dir: 'down' as const, key: '↓', icon: ArrowDownIcon },
  { dir: 'right' as const, key: '→', icon: ArrowRightIcon },
]
/** Contoh warna tiap nada di toolbar — token yang sama dengan nadanya. */
const SWATCHES: Record<Tone, string> = {
  default: 'bg-card',
  muted: 'bg-muted',
  accent: 'bg-[color-mix(in_oklab,var(--primary)_30%,var(--background))]',
  inverted: 'bg-foreground',
}

/** Ukuran bawaan item dari pustaka: yang terbesar. */
const largest = (item: string) => [...catalog[item].sizes].sort((a, b) => SIZE_COLUMNS[b] - SIZE_COLUMNS[a])[0]

/**
 * Perubahan DOM di dalam `dragstart` (zona "New row", toolbar hilang) membuat Chrome
 * membatalkan seretan — `dragend` langsung menyusul, terutama saat halaman sudah
 * digulir. Keadaan seret baru dipasang sesudah seretan berjalan.
 */
let dragTimer: ReturnType<typeof setTimeout> | undefined
function beginDrag(apply: () => void) {
  clearTimeout(dragTimer)
  dragTimer = setTimeout(apply, 0)
}

function startLibraryDrag(event: DragEvent, item: string) {
  beginDrag(() => (drag.value = { kind: 'library', item, size: largest(item) }))
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData('text/plain', item)
  }
}

function startNodeDrag(event: DragEvent, node: BlockNode) {
  const el = (event.currentTarget as HTMLElement).parentElement
  const box = el?.getBoundingClientRect()
  // Kolom yang dipegang di dalam node — supaya node tidak "melompat" ke pointer.
  const grab = box ? Math.floor(((event.clientX - box.left) / box.width) * SIZE_COLUMNS[node.size]) : 0
  const grabbed = Math.max(0, Math.min(grab, SIZE_COLUMNS[node.size] - 1))
  beginDrag(() => {
    drag.value = { kind: 'node', id: node.id, grab: grabbed }
    selected.value = node.id
  })
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', node.item ?? 'empty')
    if (el && box)
      event.dataTransfer.setDragImage(el, event.clientX - box.left, event.clientY - box.top)
  }
}

/** Kotak grid tiap baris (atas → bawah) dan kotak acuan kolom. */
function laneBoxes() {
  const lanes = [...(frame.value?.querySelectorAll<HTMLElement>('[data-lane]') ?? [])]
  const reference = lanes[0] ?? frame.value?.querySelector<HTMLElement>('[data-lane-new]')
  return { rects: lanes.map(l => l.getBoundingClientRect()), reference: reference?.getBoundingClientRect() }
}

function targetAt(event: DragEvent, size: SlotSize, grab: number): Target | null {
  const { rects, reference } = laneBoxes()
  if (!reference)
    return null
  const col = Math.floor(((event.clientX - reference.left) / reference.width) * 12)
  const x = Math.max(0, Math.min(col - grab, 12 - SIZE_COLUMNS[size]))
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i]
    const edge = Math.min(20, r.height * 0.2)
    if (event.clientY < r.top + edge)
      return { x, y: i, insert: true }
    if (event.clientY <= r.bottom - edge)
      return { x, y: i }
    if (event.clientY <= r.bottom)
      return { x, y: i + 1, insert: i + 1 < rects.length }
  }
  return { x, y: rects.length }
}

function onCanvasDragOver(event: DragEvent) {
  if (rowDrag.value !== null) {
    onRowDragOver(event)
    return
  }
  const d = drag.value
  if (!d)
    return
  event.preventDefault()
  if (d.kind === 'library') {
    const over = (event.target as HTMLElement).closest<HTMLElement>('[data-node-id]')
    const node = over ? nodeById(state.value, Number(over.dataset.nodeId)) : undefined
    if (node && !node.item && fits(catalog, d.item, node.size)) {
      dropAt.value = { fill: node.id }
      return
    }
  }
  const size = d.kind === 'library' ? d.size : nodeById(state.value, d.id)?.size
  if (!size)
    return
  const grab = d.kind === 'library' ? Math.floor(SIZE_COLUMNS[size] / 2) : d.grab
  const t = targetAt(event, size, grab)
  dropAt.value = t && { ...t, size }
}

function onCanvasDrop(event: DragEvent) {
  if (rowDrag.value !== null) {
    onRowDrop()
    return
  }
  event.preventDefault()
  const d = drag.value
  const at = dropAt.value
  endDrag()
  if (!d || !at)
    return
  if ('fill' in at) {
    if (d.kind === 'library' && update(setItem(state.value, catalog, at.fill, d.item))) {
      selected.value = at.fill
      pulseGrid()
    }
    return
  }
  if (d.kind === 'library') {
    const added = addNode(state.value, catalog, { item: d.item, size: d.size }, at)
    if (!added) {
      toast(`This block is full — ${MAX_ROWS} rows at most`)
      return
    }
    update(added.state)
    selected.value = added.id
  }
  else if (update(moveNode(state.value, d.id, at))) {
    selected.value = d.id
  }
  else {
    return
  }
  pulseGrid()
  const node = selectedNode.value
  if (node)
    announcement.value = `Placed in row ${node.y + 1}, column ${node.x + 1}`
}

function endDrag() {
  clearTimeout(dragTimer)
  drag.value = null
  dropAt.value = null
}
function onCanvasDragLeave(event: DragEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null))
    dropAt.value = null
}

// Tarik tepi kanan: lebar menempel ke ukuran yang diizinkan item, langsung terlihat;
// satu langkah riwayat per tarikan.
function startResize(event: PointerEvent, node: BlockNode) {
  if (event.button !== 0)
    return
  const handle = event.currentTarget as HTMLElement
  const lane = handle.closest<HTMLElement>('[data-lane]')
  if (!lane)
    return
  event.preventDefault()
  const box = lane.getBoundingClientRect()
  const before = state.value
  handle.setPointerCapture(event.pointerId)
  resizing.value = node.id
  const move = (e: PointerEvent) => {
    const columns = Math.round(((e.clientX - box.left) / box.width) * 12) - node.x
    state.value = resizeNode(before, catalog, node.id, snapSize(catalog, node.item, columns))
  }
  const up = () => {
    handle.removeEventListener('pointermove', move)
    handle.removeEventListener('pointerup', up)
    handle.removeEventListener('pointercancel', up)
    resizing.value = null
    const after = state.value
    state.value = before
    if (update(after)) {
      pulseGrid()
      const n = nodeById(after, node.id)
      if (n)
        announcement.value = `${SIZE_NAMES[n.size]}, ${SIZE_COLUMNS[n.size]} of 12 columns`
    }
  }
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', up)
  handle.addEventListener('pointercancel', up)
}

const canNudge = (dir: Direction) => !!selectedNode.value && !!nudge(state.value, selectedNode.value.id, dir)
function nudgeSelected(dir: Direction) {
  const node = selectedNode.value
  if (!node)
    return
  const next = nudge(state.value, node.id, dir)
  if (!next) {
    announcement.value = `Can't move ${dir}`
    return
  }
  update(next)
  pulseGrid()
  const moved = nodeById(state.value, node.id)!
  announcement.value = `Moved to row ${moved.y + 1}, column ${moved.x + 1}`
  focusNode(node.id)
}

/** Shift+←/→: ukuran berikutnya yang diizinkan. */
function stepSize(dir: 1 | -1) {
  const node = selectedNode.value
  if (!node)
    return
  const sizes = sizesFor(catalog, node.item)
  const next = sizes[sizes.indexOf(node.size) + dir]
  if (next)
    resize(next)
}

/** Ganti isi: desktop → pustaka (sudah tersaring), HP → panel bawah. */
function replace() {
  if (!isDesktop.value) {
    sheetOpen.value = true
    return
  }
  document.querySelector<HTMLElement>('[aria-label="Library"] [data-item]')?.focus()
}

// Seret baris lewat pegangannya.
function startRowDrag(event: DragEvent, row: number) {
  beginDrag(() => {
    rowDrag.value = row
    selected.value = null
  })
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', `row-${row + 1}`)
    const section = document.getElementById(`block-row-${row}`)
    if (section)
      event.dataTransfer.setDragImage(section, 16, 16)
  }
}
function onRowDragOver(event: DragEvent) {
  event.preventDefault()
  const sections = [...(frame.value?.querySelectorAll<HTMLElement>('[data-row]') ?? [])]
  const at = sections.findIndex((s) => {
    const box = s.getBoundingClientRect()
    return event.clientY < box.top + box.height / 2
  })
  rowDropAt.value = at === -1 ? sections.length : at
}
function onRowDrop() {
  const from = rowDrag.value
  const at = rowDropAt.value
  if (from !== null && at !== null && update(moveRowTo(state.value, from, at > from ? at - 1 : at)))
    pulseGrid()
  endRowDrag()
}
function endRowDrag() {
  clearTimeout(dragTimer)
  rowDrag.value = null
  rowDropAt.value = null
}

// Keyboard: panah memindah node terpilih, Shift+←/→ lebarnya, Delete menghapusnya,
// Esc melepas pilihan.
const ARROWS: Record<string, Direction> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }
function onKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (target?.closest('input, textarea, [role="dialog"]') || helpOpen.value)
    return
  if (event.key === '?') {
    event.preventDefault()
    helpOpen.value = true
    return
  }
  // Outline mengatur panahnya sendiri (Reka Tree); Alt+↑/↓ ditangani di sana.
  if (target?.closest('[role="tree"]') && event.key in ARROWS)
    return
  const mod = event.ctrlKey || event.metaKey
  if (mod && event.key.toLowerCase() === 'z') {
    event.preventDefault()
    step(event.shiftKey ? 'redo' : 'undo')
  }
  else if (mod && event.key.toLowerCase() === 'y') {
    event.preventDefault()
    step('redo')
  }
  // Grup radio nada/ukuran tidak memakai panah sendiri, jadi panah tetap memindah node.
  else if (ARROWS[event.key] && selectedNode.value && !mod && !target?.closest('[aria-label="Library"], [aria-label="Canvas width"]')) {
    event.preventDefault()
    if (event.shiftKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight'))
      stepSize(event.key === 'ArrowRight' ? 1 : -1)
    else
      nudgeSelected(ARROWS[event.key])
  }
  else if ((event.key === 'Delete' || event.key === 'Backspace') && selectedNode.value) {
    event.preventDefault()
    removeSelected()
  }
  else if (event.key === 'Escape') {
    selected.value = null
  }
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

// --- Ekspor -----------------------------------------------------------------
const file = computed(() => fileName(state.value.name))
const command = computed(() => (dashboard.value ? klipingAdd([...usedItems(state.value), ...FRAME_ITEMS[dashFrame.value]]) : installCommand(state.value)))
// Satu perintah (kliping ≥ 0.4.0): tautan kanonis kliping.pro — CLI hanya membaca
// query-nya, jadi pratinjau lokal pun menghasilkan perintah yang sama.
const setupMode = ref<'new' | 'existing'>('new')
const blockLink = computed(() => `https://kliping.pro/builder/${dashboard.value ? 'dashboard' : 'block'}${fullQuery(state.value)}`)
const oneCommand = computed(() => (setupMode.value === 'new' || dashboard.value ? klipingCreateFrom(blockLink.value) : klipingAddBlock(blockLink.value)))
// Mode Dashboard: kolom block mengikuti lebar isi di samping sidebar (container query), sama dengan pratinjau.
const source = computed(() => blockSource(state.value, catalog, '@/components', dashboard.value))
const usage = computed(() => {
  const component = file.value.replace(/\.vue$/, '')
  if (dashboard.value)
    return dashboardSource({ name: state.value.name, frame: dashFrame.value, block: { component, importPath: `./components/${file.value}` }, uiAlias: '@/components/ui' })
  return `<script setup lang="ts">\nimport ${component} from './components/${file.value}'\n</${'script'}>\n\n<template>\n  <${component} />\n</template>\n`
})
const filled = computed(() => usedItems(state.value).length)
const { copy, copied } = useClipboard({ copiedDuring: 1600 })
const linkCopied = ref(false)
async function copyLink() {
  await navigator.clipboard.writeText(window.location.href)
  linkCopied.value = true
  setTimeout(() => (linkCopied.value = false), 1600)
}
function clearAll() {
  update({ ...emptyState(), name: state.value.name })
  selected.value = null
  toast('Block cleared', { action: { label: 'Undo', onClick: () => step('undo') } })
}

const thumb = (name: string) => withBase(`/thumbs/${itemFolder(name)}/${name}${isDark.value ? '-dark' : ''}.webp`)
const docsOf = (name: string) => withBase(itemFolder(name) === 'charts' ? `/charts/docs/${name}` : `/variants/docs/${name}`)
const sizeLabel = (size: SlotSize) => `${size} · ${SIZE_COLUMNS[size]} of 12`
const nodeLabel = (n: BlockNode) =>
  `Row ${n.y + 1}, column ${n.x + 1} (${n.size}): ${n.item ? labelOf(n.item) : 'empty'}${n.tone !== 'default' ? `, ${n.tone}` : ''}`
</script>

<template>
  <!-- `relative`: elemen absolut (mis. sr-only) tidak lolos keluar dan memanjangkan halaman. -->
  <div class="bg-background text-foreground relative flex h-svh flex-col overflow-hidden">
    <!-- Pengumuman pembaca layar saat node dipindah atau diubah lebarnya. -->
    <p class="sr-only" aria-live="polite">
      {{ announcement }}
    </p>
    <!-- Bilah atas bersama dengan Template Builder. -->
    <BuilderNav :current="dashboard ? 'dashboard' : 'block'" />

    <!-- Bilah block: susunan sama dengan Template Builder. -->
    <div class="flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:px-4">
      <a v-if="!dashboard" :href="withBase('/variants')" class="text-muted-foreground hover:text-foreground hidden items-center gap-1.5 text-sm whitespace-nowrap no-underline md:flex">
        <ArrowLeftIcon class="size-4" /> Back to Variants
      </a>
      <!-- Mode Dashboard: kerangka di sekeliling grid (R2/R3, KLIPING-BUILDER.md › 6). -->
      <template v-else>
        <div role="radiogroup" aria-label="Frame" data-frame-picker :class="[SEGMENTED, 'max-md:hidden']">
          <button
            v-for="f in FRAMES"
            :key="f"
            type="button"
            role="radio"
            :aria-checked="dashFrame === f"
            class="h-7 px-2.5 text-xs whitespace-nowrap"
            :class="segment(dashFrame === f)"
            @click="dashFrame = f"
          >
            {{ FRAME_LABELS[f] }}
          </button>
        </div>
        <select v-model="dashFrame" aria-label="Frame" class="border-input bg-background h-8 shrink-0 rounded-md border px-2 text-base md:text-sm md:hidden max-sm:min-h-11">
          <option v-for="f in FRAMES" :key="f" :value="f">
            {{ FRAME_LABELS[f] }}
          </option>
        </select>
      </template>
      <span class="bg-border mx-2 hidden h-5 w-px md:block" />
      <input
        v-model="state.name"
        :aria-label="dashboard ? 'Dashboard name' : 'Block name'"
        maxlength="60"
        class="hover:bg-pill focus-visible:ring-ring h-8 w-full max-w-64 min-w-0 rounded-md bg-transparent px-2 text-lg font-semibold outline-none focus-visible:ring-2"
        @blur="state.name = state.name.trim() || DEFAULT_NAME"
      >
      <div class="ml-auto flex items-center gap-1">
        <Button variant="ghost" size="icon-sm" class="max-sm:size-11" aria-label="Undo" title="Undo (Ctrl Z)" :disabled="!history.past.length" @click="step('undo')">
          <Undo2Icon />
        </Button>
        <Button variant="ghost" size="icon-sm" class="max-sm:hidden" aria-label="Redo" title="Redo (Ctrl ⇧ Z)" :disabled="!history.future.length" @click="step('redo')">
          <Redo2Icon />
        </Button>
        <span class="bg-border mx-1 h-5 w-px max-sm:hidden" />
        <div role="radiogroup" aria-label="Canvas width" :class="[SEGMENTED, 'max-lg:hidden']">
          <button
            v-for="w in WIDTH_OPTIONS"
            :key="w.id"
            type="button"
            role="radio"
            :aria-checked="width === w.id"
            :aria-label="`${w.label} width`"
            :title="`${w.label} · ${WIDTHS[w.id]}px`"
            class="flex h-7 items-center gap-1 px-2 text-xs"
            :class="segment(width === w.id)"
            @click="width = w.id"
          >
            <component :is="w.icon" class="size-3.5" />
            <span class="hidden xl:inline">{{ w.label }}</span>
          </button>
        </div>
        <Button variant="ghost" size="icon-sm" class="max-sm:hidden" :aria-label="previewDark ? 'Light preview' : 'Dark preview'" :title="previewDark ? 'Light preview' : 'Dark preview'" :aria-pressed="previewDark" @click="previewDark = !previewDark">
          <SunIcon v-if="previewDark" />
          <MoonIcon v-else />
        </Button>
        <BuilderTheme @change="theme = $event" />
        <Button variant="ghost" size="icon-sm" class="hidden sm:inline-flex" aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)" @click="helpOpen = true">
          <KeyboardIcon />
        </Button>
        <span class="bg-border mx-1 h-5 w-px max-sm:hidden" />
        <Button variant="ghost" size="sm" class="max-sm:min-h-11" :aria-label="linkCopied ? 'Link copied' : 'Copy link'" @click="copyLink">
          <CheckIcon v-if="linkCopied" />
          <LinkIcon v-else />
          <span class="hidden sm:inline">{{ linkCopied ? 'Copied' : 'Copy link' }}</span>
        </Button>
        <Button variant="ghost" size="sm" class="hidden sm:inline-flex" :disabled="!state.nodes.length" @click="clearAll">
          Clear
        </Button>
        <Button size="sm" class="gap-1.5 max-sm:min-h-11" :disabled="!filled" @click="setupOpen = true">
          <PackageIcon />
          Setup
        </Button>
      </div>
    </div>

    <div class="flex min-h-0 flex-1">
      <!-- Pustaka (desktop): cari + kelompok (Charts per jenis · Tables · Cards). -->
      <aside v-if="isDesktop" aria-label="Library" class="flex w-72 shrink-0 flex-col border-r">
        <div class="flex flex-col gap-2 border-b p-3">
          <label class="relative block">
            <SearchIcon class="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <input v-model="query" type="search" placeholder="Search items…" aria-label="Search items" class="bg-background focus-visible:ring-ring border-input h-8 w-full rounded-md border pr-2 pl-8 text-base md:text-sm outline-none focus-visible:ring-2">
          </label>
          <p class="text-muted-foreground text-xs">
            <template v-if="selectedNode">
              <span class="text-foreground font-medium">Fits {{ sizeLabel(selectedNode.size) }}</span> — click an item to put it in the selected node.
            </template>
            <template v-else>
              Drag an item onto the canvas — it snaps to the 12-column grid. Or click to add it where it fits.
            </template>
          </p>
        </div>
        <div class="scrollbar-none relative min-h-0 flex-1 overflow-y-auto p-3">
          <p v-if="!library.length" class="text-muted-foreground p-2 text-sm">
            No items match “{{ query }}”{{ selectedNode ? ` in size ${selectedNode.size}` : '' }}.
          </p>
          <section v-for="group in library" :key="group.title" class="mb-4">
            <h2 class="text-muted-foreground mb-2 text-xs font-medium">
              {{ group.title }} · {{ group.subgroups.reduce((n, sg) => n + sg.items.length, 0) }}
            </h2>
            <template v-for="sub in group.subgroups" :key="sub.title ?? group.title">
              <h3 v-if="sub.title" class="text-muted-foreground mt-3 mb-1.5 text-[11px] font-medium tracking-wide uppercase first:mt-0">
                {{ sub.title }}
              </h3>
              <ul class="grid grid-cols-2 gap-2">
                <li v-for="name in sub.items" :key="name">
                  <!-- Nama tombol = teks yang terlihat (WCAG "label in name");
                       keterangan dan ukurannya lewat aria-describedby. -->
                  <button
                    type="button"
                    draggable="true"
                    :data-item="name"
                    :aria-describedby="`item-${name}`"
                    class="hover:bg-pill focus-visible:ring-ring flex w-full cursor-grab flex-col gap-1 rounded-lg border p-1.5 text-left outline-none focus-visible:ring-2 active:cursor-grabbing"
                    :class="selectedNode?.item === name && 'border-primary'"
                    @click="place(name)"
                    @dragstart="startLibraryDrag($event, name)"
                    @dragend="endDrag"
                  >
                    <img :src="thumb(name)" alt="" loading="lazy" draggable="false" class="bg-muted aspect-[4/3] w-full rounded-md object-cover">
                    <span class="line-clamp-2 text-xs leading-tight font-medium">{{ labelOf(name) }}</span>
                    <span class="text-muted-foreground truncate font-mono text-[10px]">{{ name }}</span>
                    <span class="flex gap-1" aria-hidden="true">
                      <span v-for="sz in catalog[name].sizes" :key="sz" class="bg-muted text-muted-foreground rounded px-1 text-[10px] font-medium">{{ sz }}</span>
                    </span>
                  </button>
                  <span :id="`item-${name}`" class="sr-only">{{ describe(name) }} Fits {{ catalog[name].sizes.join(', ') }}.</span>
                </li>
              </ul>
            </template>
          </section>
        </div>
      </aside>

      <!-- Kanvas -->
      <main class="bg-background text-foreground min-w-0 flex-1 overflow-y-auto p-3 sm:p-6" :class="previewDark && 'dark'">
        <div
          ref="frame"
          class="@container mx-auto"
          :style="frameStyle"
          @dragover="onCanvasDragOver"
          @drop="onCanvasDrop"
          @dragleave="onCanvasDragLeave"
        >
          <!-- Layar awal: mulai dari contoh, seret item ke kanvas, atau tata letak cepat. -->
          <section v-if="!state.nodes.length" aria-labelledby="starters-title" class="mb-6">
            <h2 id="starters-title" class="mb-1 text-lg font-semibold">
              Start from an example
            </h2>
            <p class="text-muted-foreground mb-4 text-sm">
              Every example is real Kliping code — change anything, or drag items from the library onto the grid below.
            </p>
            <div class="grid gap-3 @3xl:grid-cols-3">
              <button
                v-for="starter in (dashboard ? DASHBOARD_STARTERS : STARTERS)"
                :key="starter.id"
                type="button"
                class="kliping-card bg-background hover:bg-pill focus-visible:ring-ring flex min-h-11 flex-col gap-1 rounded-lg border p-4 text-left outline-none focus-visible:ring-2"
                @click="startFrom(starter)"
              >
                <span class="text-sm font-semibold">{{ starter.title }}</span>
                <span class="text-muted-foreground text-xs">{{ starter.description }}</span>
              </button>
            </div>
          </section>

          <!-- Area node. Garis bantu kolom ada di belakang node (z-0): terlihat hanya di
               ruang kosong, tidak menimpa isi; kanvas tetap putih saat diam. -->
          <!-- Mode Dashboard: kerangka tiruan (tanpa interaksi) pada lebar yang dipilih;
               di mode block pembungkus ini netral. -->
          <!-- R5/R6: dashboard dibuka dengan angka kunci. Tawaran sekali klik bila baris
               pertama belum memuat kartu statistik (bisa di-undo). -->
          <div v-if="dashboard && !startsWithKpis(state)" data-kpi-hint class="border-input mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-dashed px-4 py-3 text-sm">
            <GaugeIcon class="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
            <span class="text-muted-foreground min-w-0 flex-1">Dashboards read best with the key numbers first.</span>
            <Button size="sm" variant="outline" class="max-sm:min-h-11" @click="startWithKpis">
              Start with KPIs
            </Button>
          </div>
          <!-- `data-my-theme`: kanvas ikut Theme color / My theme (pratinjau dirender langsung, bukan iframe). -->
          <div data-my-theme :data-frame="dashboard ? dashFrame : undefined" :class="dashboard && 'bg-background flex overflow-hidden rounded-lg border'">
            <aside v-if="chrome.sidebar" aria-hidden="true" data-frame-sidebar class="bg-sidebar text-sidebar-foreground shrink-0 border-r p-2" :style="[{ width: '256px' }, chromeZoom]">
              <p class="truncate px-2 py-1.5 text-sm font-semibold">
                Acme Inc.
              </p>
              <ul class="mt-2 flex flex-col gap-1">
                <li v-for="(n, i) in FRAME_NAV" :key="n.title" class="flex h-8 items-center gap-2 rounded-md px-2 text-sm" :class="i === 0 && 'bg-sidebar-accent font-medium'">
                  <span class="bg-muted-foreground/40 size-4 rounded" /> {{ n.title }}
                </li>
              </ul>
            </aside>
            <div :class="dashboard && 'min-w-0 flex-1'">
              <div v-if="dashboard" aria-hidden="true" data-frame-header class="flex h-14 items-center gap-2 border-b px-4" :style="chromeZoom">
                <template v-if="dashFrame === 'header'">
                  <span class="font-semibold">Acme Inc.</span>
                  <span v-if="!compactFrame" class="ml-2 flex gap-1 text-sm">
                    <span v-for="(n, i) in FRAME_NAV" :key="n.title" class="rounded-md px-2.5 py-1" :class="i === 0 && 'bg-secondary'">{{ n.title }}</span>
                  </span>
                  <MenuIcon v-else class="ml-auto size-5" />
                </template>
                <template v-else>
                  <MenuIcon v-if="compactFrame" class="size-4" />
                  <PanelLeftIcon v-else class="size-4" />
                  <span class="bg-border h-4 w-px" />
                  <span class="text-base font-medium">{{ state.name }}</span>
                </template>
              </div>
              <div :class="dashboard && 'flex items-start gap-4'" :style="dashboard ? { padding: `${(chrome.pad / 2) * Math.min(1, scale)}px` } : undefined">
          <div class="relative min-w-0 flex-1">
            <div
              v-if="showGuides"
              aria-hidden="true"
              data-guides
              class="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300 motion-reduce:transition-none"
              :class="showGrid ? 'opacity-100' : 'opacity-0'"
            >
              <span v-for="(left, i) in guideLines" :key="i" class="border-primary/30 absolute inset-y-0 w-0 border-l border-dashed" :style="{ left }" />
            </div>
            <section
              v-for="(row, r) in rows"
              :id="`block-row-${r}`"
              :key="r"
              data-row
              :aria-label="`Row ${r + 1}`"
              class="relative mb-4"
              :class="rowDrag === r && 'opacity-50'"
            >
              <!-- Garis tempat baris yang diseret akan jatuh. -->
              <div v-if="rowDropAt === r" class="bg-primary absolute inset-x-0 -top-2.5 h-0.5 rounded-full" aria-hidden="true" />
              <div v-if="rowDropAt === r + 1 && r === rows.length - 1" class="bg-primary absolute inset-x-0 -bottom-2.5 h-0.5 rounded-full" aria-hidden="true" />
              <div class="mb-1.5 flex items-center gap-1">
                <button
                  type="button"
                  draggable="true"
                  :aria-label="`Drag row ${r + 1}`"
                  title="Drag to reorder rows"
                  class="text-muted-foreground hover:bg-pill hover:text-foreground focus-visible:ring-ring hidden size-7 cursor-grab items-center justify-center rounded-md outline-none focus-visible:ring-2 lg:flex"
                  @dragstart="startRowDrag($event, r)"
                  @dragend="endRowDrag"
                >
                  <GripVerticalIcon class="size-4" />
                </button>
                <span class="text-muted-foreground text-xs">Row {{ r + 1 }} · {{ row.map(n => n.size).join(' ') }}</span>
                <span class="flex-1" />
                <Button variant="ghost" size="icon" class="size-11 sm:size-7" :aria-label="`Move row ${r + 1} up`" :disabled="r === 0" @click="update(moveRow(state, r, -1))">
                  <ArrowUpIcon />
                </Button>
                <Button variant="ghost" size="icon" class="size-11 sm:size-7" :aria-label="`Move row ${r + 1} down`" :disabled="r === rows.length - 1" @click="update(moveRow(state, r, 1))">
                  <ArrowDownIcon />
                </Button>
                <Button variant="ghost" size="icon" class="size-11 sm:size-7" :aria-label="`Delete row ${r + 1}`" @click="deleteRow(r)">
                  <Trash2Icon />
                </Button>
              </div>
              <!-- Hanya grid pratinjau yang dirender pada lebar sungguhan lalu di-`zoom`;
                   judul baris dan kontrol builder tetap berukuran normal. -->
              <div class="@container relative z-10" :style="gridStyle">
                <!-- Sisipkan baris baru di sini: garis + bayangan node pada kolomnya. -->
                <div v-if="dropBox?.insert && dropBox.y === r" data-drop-insert class="pointer-events-none absolute inset-x-0 -top-5 z-20 grid h-2 grid-cols-12 gap-4" aria-hidden="true">
                  <span class="bg-ring absolute inset-x-0 top-1/2 h-px" />
                  <span class="bg-primary row-start-1 rounded-full" :style="boxColumns(dropBox)" />
                </div>
                <!-- Garis bantu horizontal: tepi atas dan bawah baris, putus-putus, di belakang node. -->
                <div
                  v-if="showGuides"
                  aria-hidden="true"
                  data-guides-row
                  class="border-primary/30 pointer-events-none absolute inset-0 z-0 border-y border-dashed transition-opacity duration-300 motion-reduce:transition-none"
                  :class="showGrid ? 'opacity-100' : 'opacity-0'"
                />
                <div data-lane class="relative z-10 grid grid-cols-12 gap-4">
                  <div
                    v-for="node in row"
                    :key="node.id"
                    class="relative min-h-28 rounded-lg transition-opacity"
                    :class="[
                      PREVIEW_SIZE[node.size],
                      PREVIEW_START,
                      ((drag?.kind === 'node' && drag.id === node.id) || displaced(node)) && 'opacity-40',
                    ]"
                    :style="{ '--x': node.x + 1 }"
                  >
                    <!-- Nada + regang di pembungkus isi (di kode ekspor: pembungkus node);
                         toolbar mini di luarnya supaya tidak ikut bernada gelap. -->
                    <div
                      v-if="node.item"
                      inert
                      data-slot-content
                      class="pointer-events-none"
                      :class="[TONE_CLASSES[node.tone], catalog[node.item]?.stretch && STRETCH_CLASSES]"
                    >
                      <component :is="componentOf(node.item)" />
                    </div>
                    <div
                      v-else
                      class="text-muted-foreground flex h-full min-h-28 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-xs"
                      :style="unzoom"
                      :class="[
                        isFillTarget(node.id) && 'border-primary bg-pill',
                        drag?.kind === 'library' && !fits(catalog, drag.item, node.size) && 'opacity-40',
                      ]"
                    >
                      <PlusIcon class="text-foreground size-5" />
                      <span class="text-foreground px-2 text-center text-sm font-medium">{{ SIZE_HINTS[node.size] }}</span>
                      <span class="font-mono text-[11px]">{{ node.size }} · {{ SIZE_COLUMNS[node.size] }} cols</span>
                    </div>
                    <!-- Pemilih node menutupi isinya: klik = pilih, seret = pindah. -->
                    <button
                      type="button"
                      :draggable="isDesktop"
                      :data-node-id="node.id"
                      class="focus-visible:ring-ring absolute inset-0 z-10 rounded-lg outline-none focus-visible:ring-2"
                      :class="[selected === node.id ? 'ring-primary ring-offset-background ring-2 ring-offset-2' : 'hover:ring-border hover:ring-2', isDesktop && 'cursor-grab active:cursor-grabbing']"
                      :aria-pressed="selected === node.id"
                      :aria-label="nodeLabel(node)"
                      @click="select(node.id)"
                      @dragstart="startNodeDrag($event, node)"
                      @dragend="endDrag"
                    />
                    <!-- Pegangan tepi kanan: tarik untuk mengubah lebar (menempel ke ukuran yang diizinkan). -->
                    <div
                      v-if="selected === node.id && isDesktop && sizesFor(catalog, node.item).length > 1"
                      aria-hidden="true"
                      title="Drag to resize"
                      data-resize-handle
                      class="absolute top-1/2 -right-2.5 z-20 flex h-12 w-5 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center"
                      :style="unzoom"
                      @pointerdown="startResize($event, node)"
                    >
                      <span class="bg-primary ring-background h-10 w-1.5 rounded-full ring-2" />
                    </div>
                    <!-- Toolbar mini ala Canva di atas node terpilih: nada, panah, ukuran, ganti, hapus. -->
                    <div
                      v-if="selected === node.id && !drag && resizing === null"
                      class="absolute bottom-full z-30 mb-2"
                      :class="isDesktop && node.x >= 6 ? 'right-0' : 'left-0'"
                      :style="unzoom"
                    >
                      <div role="toolbar" aria-label="Node tools" class="bg-popover text-popover-foreground flex items-center gap-0.5 rounded-full border p-1 whitespace-nowrap shadow-md">
                        <!-- HP: nada dan ukuran ada di panel bawah; toolbar cukup panah + ganti + hapus. -->
                        <div v-if="isDesktop" role="radiogroup" aria-label="Tone" class="flex items-center gap-1 px-1">
                          <button
                            v-for="t in TONES"
                            :key="t"
                            type="button"
                            role="radio"
                            :aria-checked="node.tone === t"
                            :aria-label="TONE_LABELS[t]"
                            :title="TONE_LABELS[t]"
                            class="focus-visible:ring-ring size-6 rounded-full border-2 outline-none focus-visible:ring-2"
                            :class="[SWATCHES[t], node.tone === t ? 'border-primary' : 'border-background ring-border ring-1']"
                            @click.stop="tone(t)"
                          />
                        </div>
                        <span v-if="isDesktop" class="bg-border mx-1 h-5 w-px" aria-hidden="true" />
                        <Button
                          v-for="d in DIRECTIONS"
                          :key="d.dir"
                          variant="ghost"
                          size="icon"
                          class="size-8 rounded-md"
                          :aria-label="`Move ${d.dir}`"
                          :title="`Move ${d.dir} (${d.key})`"
                          :disabled="!canNudge(d.dir)"
                          @click.stop="nudgeSelected(d.dir)"
                        >
                          <component :is="d.icon" />
                        </Button>
                        <template v-if="isDesktop && sizesFor(catalog, node.item).length > 1">
                          <span class="bg-border mx-1 h-5 w-px" aria-hidden="true" />
                          <div role="radiogroup" aria-label="Size" class="flex items-center gap-0.5">
                            <button
                              v-for="size in sizesFor(catalog, node.item)"
                              :key="size"
                              type="button"
                              role="radio"
                              :aria-checked="node.size === size"
                              :aria-label="`${SIZE_NAMES[size]} (${size})`"
                              :title="`${SIZE_NAMES[size]} · ${SIZE_COLUMNS[size]} of 12 columns (Shift+← →)`"
                              class="focus-visible:ring-ring h-8 min-w-8 rounded-md px-1.5 font-mono text-xs font-medium outline-none focus-visible:ring-2"
                              :class="node.size === size ? 'bg-primary text-primary-foreground' : 'hover:bg-pill'"
                              @click.stop="resize(size)"
                            >
                              {{ size }}
                            </button>
                          </div>
                        </template>
                        <span class="bg-border mx-1 h-5 w-px" aria-hidden="true" />
                        <Button variant="ghost" size="sm" class="h-8 rounded-md px-3" @click.stop="replace">
                          {{ node.item ? 'Replace' : 'Choose' }}
                        </Button>
                        <Button variant="ghost" size="icon" class="size-8 rounded-md" aria-label="Remove node" title="Remove (Delete)" @click.stop="removeSelected">
                          <Trash2Icon />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
                <!-- Kotak tujuan (menempel kolom) di atas isi — satu-satunya sorotan saat menyeret. -->
                <div
                  v-if="dropBox && !dropBox.insert && dropBox.y === r"
                  aria-hidden="true"
                  class="pointer-events-none absolute inset-0 z-20 grid grid-cols-12 gap-4"
                >
                  <span
                    data-drop-box
                    class="border-primary bg-accent row-start-1 rounded-lg border-2 border-dashed"
                    :style="boxColumns(dropBox)"
                  />
                </div>
              </div>
            </section>

            <!-- Baris baru di bawah: selalu jadi tempat jatuh saat menyeret (dan di kanvas kosong). -->
            <div v-if="drag || !state.nodes.length" class="relative z-10 mb-4">
              <p class="text-muted-foreground mb-1.5 text-xs">
                {{ state.nodes.length ? 'New row' : 'Drop items here' }}
              </p>
              <div class="@container relative" :style="gridStyle">
                <div
                  data-lane-new
                  class="grid min-h-28 grid-cols-12 gap-4 rounded-lg border-2 border-dashed"
                  :class="dropBox && !dropBox.insert && dropBox.y === rows.length ? 'border-primary' : 'border-border'"
                >
                  <span
                    v-if="dropBox && !dropBox.insert && dropBox.y === rows.length"
                    data-drop-box
                    class="bg-accent row-start-1 rounded-lg"
                    :style="boxColumns(dropBox)"
                  />
                </div>
              </div>
            </div>
          </div>
                <aside v-if="chrome.panel" aria-hidden="true" data-frame-panel class="shrink-0 rounded-lg border p-4" :style="[{ width: '320px' }, chromeZoom]">
                  <p class="font-semibold">
                    Details
                  </p>
                  <p class="text-muted-foreground text-sm">
                    Select a row to see its details here.
                  </p>
                </aside>
              </div>
            </div>
          </div>

          <!-- Tata letak cepat: satu baris node kosong sekaligus, lalu semuanya bebas diseret. -->
          <section aria-label="Quick layout" class="rounded-lg border border-dashed p-3">
            <p class="mb-2 text-sm font-medium">
              <PlusIcon class="inline size-4" /> Quick layout
              <span class="text-muted-foreground font-normal">— {{ rows.length >= MAX_ROWS ? `${MAX_ROWS} rows at most` : 'adds a row of empty nodes to fill and move' }}</span>
            </p>
            <div class="grid grid-cols-2 gap-2 @xl:grid-cols-4">
              <button
                v-for="preset in ROW_PRESETS"
                :key="preset"
                type="button"
                :disabled="rows.length >= MAX_ROWS"
                class="hover:bg-pill focus-visible:ring-ring bg-background flex min-h-11 flex-col gap-1 rounded-lg border p-2 outline-none focus-visible:ring-2 disabled:opacity-50"
                @click="quickLayout(preset)"
              >
                <span class="grid w-full grid-cols-12 gap-0.5" aria-hidden="true">
                  <span v-for="(size, i) in presetSizes(preset)" :key="i" class="bg-muted-foreground/30 h-3 rounded-sm" :style="{ gridColumn: `span ${SIZE_COLUMNS[size]}` }" />
                </span>
                <span class="text-xs font-medium"><span class="sr-only">Add row: </span>{{ PRESET_LABELS[preset] }}</span>
                <span class="text-muted-foreground font-mono text-[10px]">{{ presetSizes(preset).join(' ') }}</span>
              </button>
            </div>
          </section>
        </div>
      </main>

      <!-- Kanan (desktop): Outline ala VS Code di atas, node terpilih di bawah. -->
      <div v-if="isDesktop" class="flex w-64 shrink-0 flex-col border-l">
        <section aria-labelledby="outline-title" class="flex max-h-[45%] min-h-24 flex-col border-b">
          <div class="flex items-center gap-2 px-3 pt-3 pb-1.5">
            <h2 id="outline-title" class="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
              Outline
            </h2>
            <span class="text-muted-foreground truncate text-xs">· {{ state.name }}</span>
          </div>
          <div class="scrollbar-none min-h-0 flex-1 overflow-y-auto px-2 pb-2">
            <p v-if="!outline.length" class="text-muted-foreground px-1 text-xs">
              Empty — rows and nodes show up here.
            </p>
            <!-- Panah: pindah baris pohon; Alt+↑/↓: memindah node/baris (sama dengan kanvas). -->
            <TreeRoot
              v-else
              v-slot="{ flattenItems }"
              :items="outline"
              :get-key="(o: OutlineItem) => o.key"
              :get-children="(o: OutlineItem) => o.children"
              :expanded="expandedRows"
              :model-value="outlineSelected"
              aria-label="Block outline"
              class="flex flex-col gap-px"
              @update:expanded="onOutlineExpanded"
            >
              <TreeItem
                v-for="entry in flattenItems"
                :key="entry._id"
                v-slot="{ isExpanded }"
                v-bind="entry.bind"
                :data-outline="entry.value.key"
                class="hover:bg-pill focus-visible:ring-ring data-[selected]:bg-pill flex h-7 cursor-pointer items-center gap-1.5 rounded-md pr-2 text-xs outline-none select-none focus-visible:ring-2"
                :class="entry.level === 1 ? 'pl-1 font-medium' : 'pl-7'"
                @select="onOutlineSelect($event, entry.value)"
                @keydown.alt.up.prevent.stop="outlineMove(entry.value, -1)"
                @keydown.alt.down.prevent.stop="outlineMove(entry.value, 1)"
              >
                <template v-if="entry.value.kind === 'row'">
                  <ChevronRightIcon class="text-muted-foreground size-3.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none" :class="isExpanded && 'rotate-90'" />
                  <span class="truncate">{{ entry.value.label }}</span>
                  <span class="text-muted-foreground ml-auto shrink-0 font-mono text-[10px] whitespace-nowrap">{{ entry.value.detail }}</span>
                </template>
                <template v-else>
                  <span class="size-2.5 shrink-0 rounded-full border" :class="SWATCHES[entry.value.node!.tone]" aria-hidden="true" />
                  <span class="min-w-0 truncate" :class="!entry.value.node!.item && 'text-muted-foreground italic'">{{ entry.value.label }}</span>
                  <span class="text-muted-foreground ml-auto shrink-0 font-mono text-[10px] whitespace-nowrap">{{ entry.value.detail }}</span>
                </template>
              </TreeItem>
            </TreeRoot>
          </div>
        </section>
        <aside aria-label="Node" class="min-h-0 flex-1 overflow-y-auto p-3">
          <template v-if="selectedNode">
            <p class="text-sm font-semibold">
              Row {{ selectedNode.y + 1 }} · column {{ selectedNode.x + 1 }}
            </p>
            <p class="text-muted-foreground mb-3 text-xs">
              {{ sizeLabel(selectedNode.size) }}
            </p>
            <template v-if="selectedNode.item">
              <a :href="docsOf(selectedNode.item)" class="mb-1 block truncate text-sm font-medium underline-offset-4 hover:underline">{{ selectedNode.item }}</a>
              <p class="text-muted-foreground mb-3 text-xs">
                {{ describe(selectedNode.item) }}
              </p>
            </template>
            <p v-else class="text-muted-foreground mb-3 text-xs">
              Empty — pick an item from the library.
            </p>
            <p id="size-label" class="mb-1.5 text-xs font-medium">
              Size
            </p>
            <div role="radiogroup" aria-labelledby="size-label" :class="[SEGMENTED, 'mb-3']">
              <button
                v-for="size in sizesFor(catalog, selectedNode.item)"
                :key="size"
                type="button"
                role="radio"
                :aria-checked="selectedNode.size === size"
                :title="`${SIZE_NAMES[size]} · ${SIZE_COLUMNS[size]} of 12 columns`"
                class="h-7 flex-1 px-1 font-mono text-xs"
                :class="segment(selectedNode.size === size)"
                @click="resize(size)"
              >
                {{ size }}
              </button>
            </div>
            <p id="tone-label" class="mb-1.5 text-xs font-medium">
              Tone
            </p>
            <div role="radiogroup" aria-labelledby="tone-label" :class="[SEGMENTED, 'mb-3']">
              <button
                v-for="t in TONES"
                :key="t"
                type="button"
                role="radio"
                :aria-checked="selectedNode.tone === t"
                class="h-7 flex-1 px-1 text-xs"
                :class="segment(selectedNode.tone === t)"
                @click="tone(t)"
              >
                {{ TONE_LABELS[t] }}
              </button>
            </div>
            <div class="flex flex-col gap-2">
              <Button v-if="selectedNode.item" variant="outline" size="sm" class="w-full gap-1.5 shadow-none" @click="clearSelected">
                <XIcon />
                Clear item
              </Button>
              <Button variant="outline" size="sm" class="w-full gap-1.5 shadow-none" @click="removeSelected">
                <Trash2Icon />
                Remove node
              </Button>
            </div>
            <p class="text-muted-foreground mt-4 text-xs">
              Drag a node anywhere on the grid; filled nodes it lands on move down. Drag its right edge to resize. Keys: arrows move, Shift+← → resize, Delete removes.
            </p>
          </template>
          <p v-else class="text-muted-foreground text-sm">
            Select a node to change what's in it, its size and its tone.
          </p>
        </aside>
      </div>
    </div>

    <!-- HP: ketuk node → item yang cocok, ukuran, nada -->
    <Sheet v-model:open="sheetOpen">
      <SheetContent side="bottom" class="max-h-[80svh] gap-0 rounded-t-lg p-0">
        <SheetHeader class="border-b p-4">
          <SheetTitle>{{ selectedNode ? `Node ${sizeLabel(selectedNode.size)}` : 'Node' }}</SheetTitle>
          <SheetDescription>Tap an item to place it. Only items that fit this size are listed.</SheetDescription>
        </SheetHeader>
        <div v-if="selectedNode" class="min-h-0 overflow-y-auto p-4">
          <div role="radiogroup" aria-label="Size" :class="[SEGMENTED, 'mb-3']">
            <button
              v-for="size in sizesFor(catalog, selectedNode.item)"
              :key="size"
              type="button"
              role="radio"
              :aria-checked="selectedNode.size === size"
              class="min-h-11 flex-1 font-mono text-xs"
              :class="segment(selectedNode.size === size)"
              @click="resize(size)"
            >
              {{ size }}
            </button>
          </div>
          <div role="radiogroup" aria-label="Tone" :class="[SEGMENTED, 'mb-4']">
            <button
              v-for="t in TONES"
              :key="t"
              type="button"
              role="radio"
              :aria-checked="selectedNode.tone === t"
              class="min-h-11 flex-1 text-xs"
              :class="segment(selectedNode.tone === t)"
              @click="tone(t)"
            >
              {{ TONE_LABELS[t] }}
            </button>
          </div>
          <div class="mb-4 grid grid-cols-2 gap-2">
            <Button v-if="selectedNode.item" variant="outline" class="min-h-11 gap-1.5 shadow-none" @click="clearSelected(); sheetOpen = false">
              <XIcon />
              Clear item
            </Button>
            <Button variant="outline" class="min-h-11 gap-1.5 shadow-none" :class="!selectedNode.item && 'col-span-2'" @click="removeSelected">
              <Trash2Icon />
              Remove node
            </Button>
          </div>
          <label class="relative mb-4 block">
            <SearchIcon class="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <input v-model="query" type="search" placeholder="Search items…" aria-label="Search items" class="bg-background focus-visible:ring-ring border-input h-11 w-full rounded-md border pr-2 pl-9 text-base outline-none focus-visible:ring-2">
          </label>
          <p v-if="!library.length" class="text-muted-foreground mb-4 text-sm">
            No items match “{{ query }}” in size {{ selectedNode.size }}.
          </p>
          <section v-for="group in library" :key="group.title" class="mb-4">
            <h2 class="text-muted-foreground mb-2 text-xs font-medium">
              {{ group.title }}
            </h2>
            <ul class="grid grid-cols-2 gap-2">
              <li v-for="name in group.subgroups.flatMap(sg => sg.items)" :key="name">
                <button type="button" :data-item="name" class="flex w-full flex-col gap-1 rounded-lg border p-1.5 text-left" :class="selectedNode.item === name && 'border-primary'" @click="place(name)">
                  <img :src="thumb(name)" alt="" loading="lazy" class="bg-muted aspect-[4/3] w-full rounded-md object-cover">
                  <span class="line-clamp-2 text-xs leading-tight font-medium">{{ labelOf(name) }}</span>
                  <span class="text-muted-foreground truncate font-mono text-[10px]">{{ name }}</span>
                </button>
              </li>
            </ul>
          </section>
        </div>
      </SheetContent>
    </Sheet>

    <!-- Pintasan keyboard -->
    <Dialog v-model:open="helpOpen">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>Select a node on the canvas or in the Outline first.</DialogDescription>
        </DialogHeader>
        <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <template v-for="[keysLabel, label] in SHORTCUTS" :key="keysLabel">
            <dt><kbd class="bg-muted rounded border px-1.5 py-0.5 font-mono text-xs">{{ keysLabel }}</kbd></dt>
            <dd class="text-muted-foreground">
              {{ label }}
            </dd>
          </template>
        </dl>
      </DialogContent>
    </Dialog>

    <!-- Setup -->
    <Dialog v-model:open="setupOpen">
      <DialogContent class="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Set up {{ state.name }}</DialogTitle>
          <DialogDescription>One command does it all — or follow the steps below.</DialogDescription>
        </DialogHeader>
        <section aria-labelledby="one-command-title" class="min-w-0 text-sm">
          <div class="mb-2 flex flex-wrap items-center gap-2">
            <p id="one-command-title" class="flex-1 font-medium">
              One command
            </p>
            <div role="radiogroup" aria-label="Project" :class="SEGMENTED">
              <button
                v-for="m in (dashboard ? ['new'] as const : ['new', 'existing'] as const)"
                :key="m"
                type="button"
                role="radio"
                :aria-checked="setupMode === m"
                class="h-7 px-2.5 text-xs"
                :class="segment(setupMode === m)"
                @click="setupMode = m"
              >
                {{ m === 'new' ? 'New project' : 'Existing project' }}
              </button>
            </div>
          </div>
          <PackageCommand :command="oneCommand" />
          <p class="text-muted-foreground text-xs">
            <template v-if="dashboard">
              Creates a Vite project with the items installed, <code>src/components/{{ file }}</code>, and <code>src/App.vue</code> as the dashboard frame around it.
              Needs <code>kliping</code> 0.5.0 or newer — with an older version, create a project with <code>npx kliping@latest create</code> and follow steps 1–3 below.
            </template>
            <template v-else-if="setupMode === 'new'">
              Creates a Vite project with the items installed, <code>src/components/{{ file }}</code>, and a first page that renders it.
            </template>
            <template v-else>
              Installs the items and writes <code>src/components/{{ file }}</code> — render it anywhere.
            </template>
          </p>
        </section>
        <ThemeSetupStep :css="theme.css" :font-import="theme.fontImport" />
        <p class="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
          Or step by step
        </p>
        <ol class="flex min-w-0 flex-col gap-4 text-sm">
          <li class="min-w-0">
            <p class="mb-2 font-medium">
              1. Install {{ filled }} {{ filled === 1 ? 'item' : 'items' }}
            </p>
            <PackageCommand :command="command" />
          </li>
          <li class="min-w-0">
            <div class="mb-2 flex items-center gap-2">
              <p class="flex-1 font-medium">
                2. Add <code>src/components/{{ file }}</code>
              </p>
              <Button variant="outline" size="sm" class="gap-1.5 shadow-none" :aria-label="copied ? 'Block file copied' : 'Copy block file'" @click="copy(source)">
                <CheckIcon v-if="copied" />
                <CopyIcon v-else />
                {{ copied ? 'Copied' : 'Copy' }}
              </Button>
            </div>
            <pre class="bg-muted max-h-72 overflow-auto rounded-lg p-3 text-xs"><code>{{ source }}</code></pre>
          </li>
          <li class="min-w-0">
            <p class="mb-2 font-medium">
              {{ dashboard ? '3. Use it as src/App.vue (the frame)' : '3. Render it' }}
            </p>
            <pre class="bg-muted overflow-auto rounded-lg p-3 text-xs"><code>{{ usage }}</code></pre>
          </li>
        </ol>
      </DialogContent>
    </Dialog>
  </div>
</template>
