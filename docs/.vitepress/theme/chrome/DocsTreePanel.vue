<script setup lang="ts">
import type { TreeNode } from './docs-tree'
import { CheckIcon, ChevronRightIcon, ChevronsUpDownIcon, FolderIcon, FolderOpenIcon, ListFilterIcon } from '@lucide/vue'
import { TreeItem, TreeRoot } from 'reka-ui'
import { useData, useRoute, useRouter, withBase } from 'vitepress'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { hookIcon } from '../hook-icons'
import { useSaved } from '../saved'
import { activeFolder, branches, buildTree, expandedKeys, fileCount, filterTree, openStateFrom } from './docs-tree'
import { DOCS_HEADER, folderIcon, SECTIONS, sectionKind, sectionOf } from './docs-sections'
import { normalizePath, sidebarFor } from './navigation'
import { useLongPressGuard } from './long-press'
import { copyCommand, copyLink, copyMarkdown, copyPath, openInBrowser } from './page-actions'
import { hasTabBar, isPane, openInNewTab, openToSide, revealPending } from './workspace-bus'
import { endPageDrag, startPageDrag } from './page-drag'

/**
 * Pohon dokumentasi ala Explorer VS Code (UI-7.1): kelompok sidebar = folder,
 * halaman = berkas. Dipakai sidebar desktop dan panel HP (`DocsBreadcrumb`).
 *
 * - Reka `Tree`: pola ARIA treeview — ↑/↓ pindah, →/← buka/tutup, Enter membuka
 *   halaman. Fokus berpindah antarbaris (roving), jadi tautan di dalamnya
 *   `tabindex="-1"` supaya Tab tidak berhenti dua kali.
 * - Tautan tetap `<a href>` sungguhan: klik tengah / Ctrl+klik membuka tab peramban.
 * - Hanya isi folder yang terbuka yang dirender.
 * - Folder terbuka diingat per bagian (`kliping:v1:docs-tree:<bagian>`); saat
 *   render server hanya folder halaman aktif yang terbuka, pilihan pembaca
 *   diterapkan setelah terpasang (hidrasi tidak berselisih).
 * - Kotak filter menyaring berkas; semua folder hasil saringan terbuka.
 * - Menu konteks (UI-7.5) pada baris bertautan: Open in New Tab, Open to the
 *   Side (split view 7.6; di HP "Split Down", 7.7) — keduanya tidak di panel
 *   split —, Open in Browser Tab, Copy Link / Path / Command / as Markdown,
 *   Save. Baris tanpa tautan memakai
 *   menu peramban.
 */
const emit = defineEmits<{ navigate: [] }>()

const { theme } = useData()
const route = useRoute()
const router = useRouter()

const section = computed(() => sectionOf(route.path))
const kind = computed(() => sectionKind(section.value))
const header = computed(() => section.value ?? DOCS_HEADER)
const groups = computed(() => sidebarFor(theme.value.sidebar, route.path) as { text?: string, categoryLink?: string, items?: { text?: string, link?: string, isNew?: boolean }[] }[])
const tree = computed(() => buildTree(groups.value))

/**
 * Semua bagian memakai pohon yang bisa dibuka-tutup (UI-11.3, keputusan pemilik
 * 28 Okt 2026 — menggantikan pohon datar UI-9.5): folder kategori Blocks,
 * Variants, Charts, Templates, dan Hooks berisi halamannya, seperti Docs. Nama
 * folder kategori tetap tautan ke halaman kategorinya; panah membuka-tutup.
 */
const query = ref('')
const visible = computed(() => filterTree(tree.value, query.value))

const storageKey = computed(() => `kliping:v1:docs-tree:${header.value.title.toLowerCase()}`)
const open = ref<Record<string, boolean>>({})

function loadOpen() {
  try {
    open.value = JSON.parse(localStorage.getItem(storageKey.value) ?? '{}')
  }
  catch {
    open.value = {}
  }
}

function saveOpen() {
  try {
    localStorage.setItem(storageKey.value, JSON.stringify(open.value))
  }
  catch {}
}

const expanded = computed(() => query.value.trim()
  ? visible.value.map(f => f.key)
  : expandedKeys(tree.value, route.path, open.value))

function onExpanded(keys: string[]) {
  if (query.value.trim())
    return
  open.value = openStateFrom(tree.value, keys, open.value)
  saveOpen()
}

const current = computed(() => normalizePath(route.path))

/** Cabang tiap halaman (UI-11.7, `specs/branch-tree.md`) — dari pohon yang tampil. */
const branchOf = computed(() => branches(visible.value, route.path))
const TRACE_STEP_MS = 25
/** Jeda tiap ruas jalur supaya garisnya tergambar dari atas ke bawah. */
const traceDelay = (key: string) => `${(branchOf.value.get(key)?.index ?? 0) * TRACE_STEP_MS}ms`
const isActive = (node: TreeNode) => !!node.href && normalizePath(node.href) === current.value
const activeNode = computed(() => {
  for (const f of tree.value) {
    if (isActive(f))
      return f
    const file = f.children?.find(isActive)
    if (file)
      return file
  }
  return undefined
})

const panel = ref<HTMLElement>()
function revealActive() {
  nextTick(() => panel.value?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' }))
}

onMounted(() => {
  loadOpen()
  revealActive()
  tryReveal()
})

// Pindah ke halaman di folder lain membuka folder itu lagi, meski sebelumnya ditutup.
watch(() => route.path, () => {
  const folder = activeFolder(tree.value, route.path)
  if (folder && open.value[folder.key] === false) {
    open.value = { ...open.value, [folder.key]: true }
    saveOpen()
  }
  revealActive()
})
watch(storageKey, loadOpen)

const fromLink = (event: Event) => !!(event.target as HTMLElement | null)?.closest?.('a')

interface TreeEventDetail { originalEvent: Event, isExpanded: boolean }

function onSelect(event: CustomEvent<TreeEventDetail>, node: TreeNode) {
  // Seleksi dikendalikan rute, bukan klik.
  event.preventDefault()
  const original = event.detail.originalEvent
  // Klik pada tautan sudah ditangani router VitePress.
  if (fromLink(original))
    return emit('navigate')
  if (node.kind === 'folder') {
    // Enter pada folder: buka/tutup (Reka hanya membuka/menutup lewat panah).
    if (original instanceof KeyboardEvent)
      onExpanded(event.detail.isExpanded ? expanded.value.filter(k => k !== node.key) : [...expanded.value, node.key])
    return
  }
  if (node.href) {
    router.go(withBase(node.href))
    emit('navigate')
  }
}

function onToggle(event: CustomEvent<TreeEventDetail>, node: TreeNode) {
  // Mengeklik nama folder-kategori membuka halamannya; folder yang sudah terbuka tidak ikut tertutup.
  if (node.kind === 'folder' && fromLink(event.detail.originalEvent) && event.detail.isExpanded)
    event.preventDefault()
}

const saved = useSaved()
const menu = ref<{ href: string, label: string, name: string, tabs: boolean, desktop: boolean } | null>(null)
/**
 * Mencatat baris yang menjadi sasaran menu. Dipanggil saat `contextmenu` dan
 * juga `pointerdown`: di layar sentuh Reka membuka menu dari tekan lama (timer
 * pointer), tanpa menunggu event `contextmenu`.
 */
function pickRow(event: Event) {
  const row = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-href]')
  const href = row?.dataset.href
  menu.value = href
    ? { href, label: row!.dataset.label ?? href, name: normalizePath(href).split('/').filter(Boolean).at(-1) ?? '', tabs: !isPane(), desktop: hasTabBar() }
    : null
}
const longPress = useLongPressGuard()
function onPointerDown(event: PointerEvent) {
  longPress.onPointerDown(event)
  pickRow(event)
}
function onMenu(event: MouseEvent) {
  pickRow(event)
  // Bukan halaman: biarkan menu peramban.
  if (!menu.value)
    event.stopPropagation()
}
/**
 * Seret halaman dari pohon (7.10, desktop): ke bilah tab = tab baru, ke area halaman =
 * tampil di sana, ke tepi kanan = grup kanan. Di panel split dan HP tidak (sentuh).
 */
const dragPages = ref(false)
onMounted(() => (dragPages.value = !isPane() && hasTabBar()))
function onRowDrag(event: DragEvent, node: { href?: string, label: string }) {
  if (!node.href || !dragPages.value) {
    event.preventDefault()
    return
  }
  startPageDrag(event, { url: normalizePath(node.href), title: node.label, source: { group: 'tree' } }, withBase(node.href))
}
function openTab(href: string, label: string) {
  openInNewTab(href, label)
  emit('navigate')
}
function openSide(href: string, label: string) {
  openToSide(href, label)
  emit('navigate')
}

/**
 * Reveal in Explorer (menu tab): hanya pohon yang terlihat (pohon desktop, atau
 * panel pohon HP yang baru dibuka) yang menjawab — filter dikosongkan, folder
 * halaman aktif dibuka, barisnya digulir ke tengah, difokuskan, dan disorot.
 */
function tryReveal() {
  if (!revealPending.value || !panel.value || panel.value.offsetParent === null)
    return
  revealPending.value = false
  query.value = ''
  const folder = activeFolder(tree.value, route.path)
  if (folder && open.value[folder.key] === false) {
    open.value = { ...open.value, [folder.key]: true }
    saveOpen()
  }
  nextTick(() => requestAnimationFrame(() => {
    const row = panel.value?.querySelector<HTMLElement>('[data-active="true"]')
    if (!row)
      return
    row.scrollIntoView({ block: 'center' })
    row.focus({ preventScroll: true })
    // Menu konteks yang menutup mengembalikan fokus ke pemicunya (bilah tab);
    // setelah animasinya selesai fokus dikembalikan ke baris — kecuali pembaca
    // sudah pindah ke kolom isian.
    setTimeout(() => {
      const now = document.activeElement
      if (now !== row && !now?.closest('input, textarea, select'))
        row.focus({ preventScroll: true })
    }, 350)
    row.classList.add('kliping-flash')
    setTimeout(() => row.classList.remove('kliping-flash'), 2300)
  }))
}
watch(revealPending, tryReveal)

const total = computed(() => fileCount(tree.value))
const row = 'group/row relative flex h-8 cursor-pointer select-none items-center gap-1.5 rounded-md pr-2 text-sm outline-none transition-colors duration-150 hover:bg-pill focus-visible:ring-2 focus-visible:ring-ring data-[active=true]:bg-pill data-[active=true]:font-medium data-[active=true]:text-foreground'
</script>

<template>
  <div ref="panel" class="flex h-full min-h-0 flex-col">
    <!-- Kepala sidebar seperti shadcn.io: pemilih bagian dengan jumlah halaman, lalu saringan. -->
    <div class="flex shrink-0 flex-col gap-2 p-2">
      <DropdownMenu>
        <DropdownMenuTrigger
          data-docs-section
          class="bg-muted hover:bg-pill flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <component :is="header.icon" class="size-4 shrink-0" />
          <span class="truncate">{{ header.title }}</span>
          <span class="text-muted-foreground ml-auto text-xs font-normal">{{ total }}<span class="sr-only"> pages, switch section</span></span>
          <ChevronsUpDownIcon class="text-muted-foreground size-3.5 shrink-0" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" class="w-(--reka-dropdown-menu-trigger-width)">
          <DropdownMenuItem v-for="s in [DOCS_HEADER, ...SECTIONS]" :key="s.href" as-child>
            <a :href="withBase(s.href)" @click="emit('navigate')">
              <component :is="s.icon" /> {{ s.title }}
              <CheckIcon v-if="s.title === header.title" class="ml-auto" />
            </a>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <div class="relative">
        <ListFilterIcon class="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" aria-hidden="true" />
        <input
          v-model="query"
          type="search"
          placeholder="Filter pages"
          aria-label="Filter pages"
          class="bg-muted placeholder:text-muted-foreground h-8 w-full rounded-md pr-2.5 pl-9 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
        >
      </div>
    </div>

    <ContextMenu @update:open="longPress.onOpen">
      <ContextMenuTrigger as-child>
        <div class="scroll-fade scrollbar-none min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-2" @contextmenu.capture="onMenu" @pointerdown.capture="onPointerDown" @click.capture="longPress.onClick" @touchend.capture="longPress.onTouchEnd">
          <p v-if="!visible.length" class="text-muted-foreground px-2 py-1.5 text-sm" role="status">
            No pages match “{{ query }}”.
          </p>
          <TreeRoot
            v-slot="{ flattenItems }"
            :items="visible"
            :get-key="(n: TreeNode) => n.key"
            :get-children="(n: TreeNode) => (n.kind === 'folder' ? n.children : undefined)"
            :expanded="expanded"
            :model-value="activeNode"
            :aria-label="`${header.title} pages`"
            class="flex flex-col gap-px"
            @update:expanded="onExpanded"
          >
            <TreeItem
              v-for="item in flattenItems"
              :key="item._id"
              v-slot="{ isExpanded }"
              v-bind="item.bind"
              :data-href="item.value.href"
              :data-label="item.value.label"
              :data-active="isActive(item.value)"
              :draggable="!!item.value.href && dragPages"
              :class="[row, item.level === 1 ? 'pl-1 font-medium text-sidebar-foreground' : 'pl-[3.375rem] text-sidebar-foreground']"
              @dragstart="onRowDrag($event, item.value)"
              @dragend="endPageDrag"
              @select="onSelect($event, item.value)"
              @toggle="onToggle($event, item.value)"
            >
              <template v-if="item.value.kind === 'folder'">
                <ChevronRightIcon class="text-muted-foreground size-3.5 shrink-0 transition-transform duration-200 motion-reduce:transition-none" :class="isExpanded && 'rotate-90'" />
                <!-- Ikon folder hijau (token --folder, UI-9.6), solid, dalam kotak
                     kecil bergaya kartu (UI-11.4) supaya semua baris sejajar. Glif
                     kategori digambar dengan warna latar di atas folder pejal. -->
                <span data-folder-icon class="bg-card relative flex size-6 shrink-0 items-center justify-center rounded-sm border shadow-xs" aria-hidden="true">
                  <FolderOpenIcon v-if="isExpanded" class="text-folder size-4" fill="currentColor" stroke-width="1.5" />
                  <FolderIcon v-else class="text-folder size-4" fill="currentColor" stroke-width="1.5" />
                  <component
                    :is="folderIcon(section, item.value.label, item.value.href).icon"
                    :name="folderIcon(section, item.value.label, item.value.href).name"
                    class="text-background absolute top-[0.56rem] left-1/2 size-2 -translate-x-1/2"
                  />
                </span>
                <a
                  v-if="item.value.href"
                  :href="withBase(item.value.href)"
                  tabindex="-1"
                  :aria-current="isActive(item.value) ? 'page' : undefined"
                  class="min-w-0 flex-1 truncate no-underline"
                >{{ item.value.label }}</a>
                <span v-else class="min-w-0 flex-1 truncate">{{ item.value.label }}</span>
                <span class="text-muted-foreground text-xs font-normal tabular-nums">{{ item.value.children?.length }}</span>
              </template>
              <template v-else>
                <!-- Pohon bercabang (UI-11.7): batang di bawah chevron folder, cabang
                     melengkung ke tiap halaman; jalur ke halaman aktif ditelusur
                     dengan warna aksen, ruas demi ruas dari atas. -->
                <span
                  v-if="branchOf.get(item.value.key)"
                  data-branch
                  :data-state="branchOf.get(item.value.key)!.state"
                  class="pointer-events-none absolute inset-y-0 left-[0.6rem]"
                  :style="{ '--trace-delay': traceDelay(item.value.key) }"
                  aria-hidden="true"
                >
                  <span class="kliping-twig absolute top-0 left-0 h-1/2 w-[2rem] rounded-bl-md border-b border-l" />
                  <span v-if="!branchOf.get(item.value.key)!.last" class="kliping-trunk absolute top-0 -bottom-px left-0 w-px" />
                </span>
                <component :is="hookIcon(item.value.href!)" v-if="kind === 'hooks'" class="size-4 shrink-0" />
                <a
                  :href="withBase(item.value.href!)"
                  tabindex="-1"
                  :aria-current="isActive(item.value) ? 'page' : undefined"
                  class="min-w-0 flex-1 truncate no-underline"
                >{{ item.value.label }}</a>
                <span v-if="item.value.isNew" class="flex size-2 shrink-0 rounded-full bg-primary" title="New" />
              </template>
            </TreeItem>
          </TreeRoot>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent v-if="menu" class="w-56">
        <ContextMenuItem v-if="menu.tabs" @select="openTab(menu.href, menu.label)">
          Open in New Tab
        </ContextMenuItem>
        <ContextMenuItem v-if="menu.tabs" @select="openSide(menu.href, menu.label)">
          {{ menu.desktop ? 'Open to the Side' : 'Split Down' }}
        </ContextMenuItem>
        <ContextMenuItem @select="openInBrowser(menu.href)">
          Open in Browser Tab
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem @select="copyLink(menu.href)">
          Copy Link
        </ContextMenuItem>
        <ContextMenuItem @select="copyPath(menu.href)">
          Copy Path
        </ContextMenuItem>
        <ContextMenuItem v-if="saved.isItem(menu.name)" @select="copyCommand(menu.name)">
          Copy Command
        </ContextMenuItem>
        <ContextMenuItem @select="copyMarkdown(menu.href)">
          Copy as Markdown
        </ContextMenuItem>
        <template v-if="saved.isItem(menu.name)">
          <ContextMenuSeparator />
          <ContextMenuItem @select="saved.toggle(menu.name)">
            {{ saved.has(menu.name) ? 'Remove from Saved' : 'Save' }}
          </ContextMenuItem>
        </template>
      </ContextMenuContent>
    </ContextMenu>
  </div>
</template>

<style>
/* Pohon bercabang (UI-11.7). Batang & cabang memakai --border; jalur ke halaman
   aktif memakai --primary dan tergambar dari atas lewat jeda per baris. */
[data-branch] .kliping-trunk {
  background: var(--border);
}
[data-branch] .kliping-trunk::after {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--primary);
  transform: scaleY(0);
  transform-origin: top;
  transition: transform 120ms linear;
}
[data-branch][data-state='traced'] .kliping-trunk::after {
  transform: scaleY(1);
  transition-delay: var(--trace-delay);
}
[data-branch] .kliping-twig {
  border-color: var(--border);
  transition: border-color 120ms linear;
}
[data-branch][data-state='current'] .kliping-twig {
  border-color: var(--primary);
  transition-delay: var(--trace-delay);
}
@media (prefers-reduced-motion: reduce) {
  [data-branch] .kliping-trunk::after,
  [data-branch] .kliping-twig {
    transition: none;
  }
}
</style>
