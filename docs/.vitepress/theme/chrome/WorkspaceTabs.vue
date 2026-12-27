<script setup lang="ts">
import type { WorkspaceTab } from './workspace-tabs'
import { HouseIcon, KeyboardIcon, PinIcon, PlusIcon, XIcon } from '@lucide/vue'
import { withBase } from 'vitepress'
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from '@/components/ui/context-menu'
import TabMenuItems from './TabMenuItems.vue'
import { endPageDrag, isCopyDrop, pageDrag, startPageDrag } from './page-drag'
import { formatShortcut, isMac } from './shortcuts'
import { shortcutsOpen } from './workspace-bus'
import { useWorkspaceShortcuts } from './workspace-shortcuts'
import { iconOf, useWorkspace } from './workspace'
import { moveTab, togglePin } from './workspace-tabs'

/**
 * Bilah tab workspace ala VS Code (UI-7.4), hanya desktop (`lg`); HP memakai
 * pengalih kartu (`TabSwitcher`, 7.7) atas keadaan yang sama (`workspace.ts`).
 * Komponen ini dipasang di semua lebar layar dan yang memulai workspace.
 *
 * - Tab aktif = halaman sekarang: navigasi biasa mengganti isinya.
 * - `+` membuka tab baru (salinan halaman ini) lalu membuka pencarian — halaman
 *   yang dipilih mengisi tab baru itu.
 * - × atau klik tengah menutup tab; tab terakhir tidak bisa ditutup.
 * - Posisi gulir diingat per tab dan dipulihkan saat kembali ke tab itu.
 * - Seret untuk mengurutkan ulang.
 * - Disimpan di `localStorage`; render server hanya bilah kosong setinggi
 *   bilah sungguhan, tab digambar setelah terpasang (hidrasi tidak berselisih).
 * - Menu konteks (7.5, `TabMenuItems`). Tab yang dikunci berkumpul di kiri dan
 *   tidak tertutup oleh klik tengah / Close Others / Right.
 * - Split Right (7.6) membuka tab itu di panel kanan.
 * - Pintasan Alt (7.8, `shortcuts.ts`) dipasang di sini; tombol keyboard di ujung
 *   bilah membuka bantuannya. Ctrl+W/T/Tab tetap milik peramban.
 * - Mode Workspace (7.10): tab **Home** terkunci di paling kiri (beranda, satu-satunya
 *   tempat nav situs); bilah menerima seretan baris pohon (tab baru di posisi jatuh)
 *   dan tab grup kanan (pindah; Alt = salin). Maks 8 tab.
 */
const ws = useWorkspace()
const { state, tabs, ready: mounted, show, close, newTab, change } = ws

const bar = ref<HTMLElement>()
function revealActive() {
  nextTick(() => bar.value?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }))
}
watch(() => state.value.active, revealActive)

useWorkspaceShortcuts()
const helpOpen = shortcutsOpen
/** Label pintasan untuk tooltip — baru diketahui setelah terpasang (Mac atau bukan). */
const keys = ref({ newTab: '', help: '' })

onMounted(() => {
  ws.start()
  revealActive()
  const mac = isMac()
  keys.value = { newTab: formatShortcut('newTab', mac), help: formatShortcut('help', mac) }
})
onBeforeUnmount(ws.stop)

const dragging = ref<string | null>(null)
const dropAt = ref<number | null>(null)
function onDragStart(event: DragEvent, tab: WorkspaceTab) {
  dragging.value = tab.id
  startPageDrag(event, { url: tab.url, title: tab.title, source: { group: 'main', id: tab.id } }, withBase(tab.url))
}
function onDragOver(event: DragEvent, index: number) {
  if (!pageDrag.value)
    return
  event.preventDefault()
  event.stopPropagation()
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  dropAt.value = event.clientX < box.left + box.width / 2 ? index : index + 1
}
/** Ruang kosong bilah: jatuh di ujung kanan. */
function onBarOver(event: DragEvent) {
  if (!pageDrag.value)
    return
  event.preventDefault()
  if ((event.target as HTMLElement).closest('[data-tab-id]') === null)
    dropAt.value = tabs.value.length
}
function onDrop(event: DragEvent) {
  const drag = pageDrag.value
  const at = dropAt.value ?? tabs.value.length
  onDragEnd()
  if (!drag)
    return
  event.preventDefault()
  if (drag.source.group === 'main') {
    const id = drag.source.id
    const from = state.value.tabs.findIndex(t => t.id === id)
    ws.save(moveTab(state.value, id, from < at ? at - 1 : at))
  }
  else if (drag.source.group === 'pane') {
    ws.fromPane(drag.source.id, isCopyDrop(event), at)
  }
  else {
    ws.openLimited(drag.url, drag.title, at)
  }
}
function onDragEnd() {
  dragging.value = null
  dropAt.value = null
  endPageDrag()
}

/** Tab yang diklik kanan (null = ruang kosong bilah). */
const menuTab = ref<WorkspaceTab | null>(null)
function onMenu(event: MouseEvent) {
  const id = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-tab-id]')?.dataset.tabId
  menuTab.value = state.value.tabs.find(t => t.id === id) ?? null
}

function onMiddle(tab: WorkspaceTab) {
  if (!tab.pinned)
    close(tab)
}
</script>

<template>
  <ContextMenu>
    <ContextMenuTrigger as-child>
      <nav
        ref="bar"
        data-pane-hide
        aria-label="Open pages"
        class="bg-background sticky top-(--header-height) z-20 hidden h-10 items-end gap-px overflow-x-auto overflow-y-hidden border-b px-2 scrollbar-none lg:flex"
        :class="pageDrag && pageDrag.source.group !== 'main' && 'bg-pill/40'"
        @dragover="onBarOver"
        @dragleave="dropAt = null"
        @drop="onDrop"
        @contextmenu.capture="onMenu"
        @pointerdown.capture="onMenu"
      >
        <!-- Home: terkunci, selalu paling kiri — beranda dengan nav situs (7.10). -->
        <a
          v-if="mounted"
          :href="withBase('/')"
          data-home-tab
          aria-label="Home"
          title="Home — site navigation"
          class="text-muted-foreground hover:text-foreground hover:bg-pill mr-1 flex h-8 shrink-0 items-center rounded-t-md px-2.5 no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          <HouseIcon class="size-4" />
        </a>
        <div
          v-for="(tab, i) in tabs"
          :key="tab.id"
          :data-tab-id="tab.id"
          :data-pinned="tab.pinned || undefined"
          :data-active="tab.id === state.active"
          :data-drop="dropAt === i ? 'before' : dropAt === i + 1 && i === tabs.length - 1 ? 'after' : undefined"
          draggable="true"
          class="group/tab relative flex h-8 max-w-52 min-w-0 shrink-0 items-center rounded-t-md border border-b-0 border-transparent text-sm transition-colors data-[active=true]:border-border data-[active=true]:bg-background hover:bg-pill data-[drop=after]:after:bg-ring data-[drop=before]:before:bg-ring data-[drop=after]:after:absolute data-[drop=after]:after:inset-y-1 data-[drop=after]:after:-right-px data-[drop=after]:after:w-0.5 data-[drop=before]:before:absolute data-[drop=before]:before:inset-y-1 data-[drop=before]:before:-left-px data-[drop=before]:before:w-0.5"
          :class="dragging === tab.id && 'opacity-50'"
          @dragstart="onDragStart($event, tab)"
          @dragover="onDragOver($event, i)"
          @dragend="onDragEnd"
          @mousedown.middle.prevent
          @auxclick.prevent="$event.button === 1 && onMiddle(tab)"
        >
          <!-- Garis atas tab aktif, seperti VS Code. -->
          <span v-if="tab.id === state.active" class="bg-primary absolute inset-x-0 top-0 h-0.5 rounded-t-md" aria-hidden="true" />
          <button
            type="button"
            :aria-current="tab.id === state.active ? 'page' : undefined"
            :title="tab.title"
            class="flex h-full min-w-0 items-center gap-1.5 rounded-t-md pr-1 pl-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            :class="tab.id === state.active ? 'text-foreground font-medium' : 'text-muted-foreground'"
            @click="show(tab)"
          >
            <component :is="iconOf(tab)" class="size-3.5 shrink-0" aria-hidden="true" />
            <span class="truncate">{{ tab.title }}</span>
          </button>
          <button
            v-if="tab.pinned"
            type="button"
            :aria-label="`Unpin ${tab.title}`"
            title="Unpin"
            class="text-muted-foreground hover:text-foreground hover:bg-muted mr-1 flex size-5 shrink-0 items-center justify-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            @click="change(togglePin(state, tab.id))"
          >
            <PinIcon class="size-3.5" />
          </button>
          <button
            v-else-if="tabs.length > 1"
            type="button"
            :aria-label="`Close ${tab.title}`"
            title="Close (middle-click)"
            class="text-muted-foreground hover:text-foreground hover:bg-muted mr-1 flex size-5 shrink-0 items-center justify-center rounded-sm outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring group-hover/tab:opacity-100 group-data-[active=true]/tab:opacity-100 opacity-0"
            @click="close(tab)"
          >
            <XIcon class="size-3.5" />
          </button>
        </div>
        <button
          v-if="mounted"
          type="button"
          aria-label="New tab"
          :title="`New tab — pick a page from search (${keys.newTab})`"
          class="text-muted-foreground hover:text-foreground hover:bg-pill mb-1.5 ml-1 flex size-7 shrink-0 items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          @click="newTab"
        >
          <PlusIcon class="size-4" />
        </button>
        <button
          v-if="mounted"
          type="button"
          aria-label="Keyboard shortcuts"
          :title="`Keyboard shortcuts (${keys.help} or ?)`"
          class="text-muted-foreground hover:text-foreground hover:bg-pill mb-1.5 ml-auto flex size-7 shrink-0 items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          @click="helpOpen = true"
        >
          <KeyboardIcon class="size-4" />
        </button>
      </nav>
    </ContextMenuTrigger>
    <ContextMenuContent class="w-56">
      <TabMenuItems :tab="menuTab" />
    </ContextMenuContent>
  </ContextMenu>
</template>
