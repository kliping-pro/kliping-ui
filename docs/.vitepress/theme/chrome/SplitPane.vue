<script setup lang="ts">
import type { PaneTab } from './workspace-groups'
import type { SplitState } from './split-view'
import { AppWindowIcon, XIcon } from '@lucide/vue'
import { withBase } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@/components/ui/context-menu'
import { DOCS_HEADER, sectionOf } from './docs-sections'
import { copyLink } from './page-actions'
import { endPageDrag, isCopyDrop, pageDrag, startPageDrag } from './page-drag'
import { paneSrc, parsePaneMessage } from './split-view'
import { closeSplit, openToSide, pane, paneNavigated, setPane } from './workspace-bus'
import { newWindowFeatures, paneActivate, paneClose, paneFollow, paneMove } from './workspace-groups'
import { useWorkspace } from './workspace'

/**
 * Grup kanan mode Workspace (UI-7.6 → 7.10): bilah tab sendiri + iframe halaman
 * dokumentasi tanpa kerangka (`?pane=1`).
 *
 * - `src` hanya diganti saat tab aktif berganti ke halaman lain; navigasi di dalam
 *   iframe dilaporkan lewat `postMessage` dan hanya memperbarui judul tab.
 * - Menerima seretan: tab grup kiri (pindah, Alt = salin), baris pohon (tab baru di
 *   posisi jatuh), dan di area halaman (mengganti isi tab aktif). Selama apa pun
 *   diseret — dan selama pembatas digeser — iframe tidak menerima pointer, kalau
 *   tidak gerakan mouse di atasnya hilang; lapisan tipis di atasnya yang menerima.
 * - Bilah dibatasi 8 tab (`workspace-groups.ts`); tab terakhir ditutup = grup hilang.
 */
const props = defineProps<{
  state: SplitState
  dragging?: boolean
  /** `side` = kanan (desktop), `bottom` = bawah (HP, 7.7). */
  layout?: 'side' | 'bottom'
}>()

const ws = useWorkspace()
const frame = ref<HTMLIFrameElement>()
/** Halaman yang terakhir dilaporkan panel — bukan permintaan buka halaman baru. */
let reported = props.state.url
const src = ref(withBase(paneSrc(props.state.url)))
watch(() => props.state.url, (url) => {
  if (url !== reported) {
    reported = url
    src.value = withBase(paneSrc(url))
  }
})

function onMessage(event: MessageEvent) {
  if (event.origin !== window.location.origin || event.source !== frame.value?.contentWindow)
    return
  const next = parsePaneMessage(event.data)
  if (next) {
    reported = next.url
    paneNavigated(next)
  }
}
onMounted(() => window.addEventListener('message', onMessage))
onBeforeUnmount(() => window.removeEventListener('message', onMessage))

const iconOf = (url: string) => (sectionOf(url) ?? DOCS_HEADER).icon
const tabs = computed(() => pane.value.tabs)

function openAsTab(tab: PaneTab) {
  ws.fromPane(tab.id)
}

// --- Seret ke grup ini ---------------------------------------------------------
const dropAt = ref<number | null>(null)
const overPage = ref(false)
function onTabDragStart(event: DragEvent, tab: PaneTab) {
  startPageDrag(event, { url: tab.url, title: tab.title, source: { group: 'pane', id: tab.id } }, withBase(tab.url))
}
function onBarOver(event: DragEvent) {
  if (!pageDrag.value)
    return
  event.preventDefault()
  const tabEls = [...(event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[data-pane-tab]')]
  const i = tabEls.findIndex(el => event.clientX < el.getBoundingClientRect().left + el.offsetWidth / 2)
  dropAt.value = i < 0 ? tabEls.length : i
}
function onBarDrop(event: DragEvent) {
  const drag = pageDrag.value
  const at = dropAt.value ?? tabs.value.length
  reset()
  if (!drag)
    return
  event.preventDefault()
  if (drag.source.group === 'pane') {
    const from = tabs.value.findIndex(t => t.id === (drag.source as { id: string }).id)
    setPane(paneMove(pane.value, (drag.source as { id: string }).id, from < at ? at - 1 : at))
  }
  else if (drag.source.group === 'main') {
    ws.toPane(drag.source.id, isCopyDrop(event), at)
  }
  else {
    openToSide(drag.url, drag.title, at)
  }
}
function onPageOver(event: DragEvent) {
  if (!pageDrag.value || pageDrag.value.source.group === 'pane')
    return
  event.preventDefault()
  overPage.value = true
}
/** Ke area halaman: halaman dari pohon mengganti isi tab aktif; tab kiri pindah ke sini. */
function onPageDrop(event: DragEvent) {
  const drag = pageDrag.value
  reset()
  if (!drag)
    return
  event.preventDefault()
  if (drag.source.group === 'tree')
    setPane(paneFollow(pane.value, drag.url, drag.title))
  else if (drag.source.group === 'main')
    ws.toPane(drag.source.id, isCopyDrop(event))
}
function reset() {
  dropAt.value = null
  overPage.value = false
}
function onDragEnd() {
  reset()
  endPageDrag()
}

// --- Menu tab ------------------------------------------------------------------
const menuTab = ref<PaneTab | null>(null)
function onMenu(event: MouseEvent) {
  const id = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-pane-tab]')?.dataset.paneTab
  menuTab.value = tabs.value.find(t => t.id === id) ?? null
}
function toNewWindow(tab: PaneTab, move: boolean) {
  window.open(withBase(tab.url), '_blank', newWindowFeatures(window.screen.availWidth, window.screen.availHeight))
  if (move)
    setPane(paneClose(pane.value, tab.id))
}
</script>

<template>
  <section
    aria-label="Side panel"
    class="flex flex-col"
    :class="layout === 'bottom' ? 'bg-background min-h-0 flex-1' : 'sticky top-(--header-height) h-[calc(100svh-var(--header-height))] border-l'"
  >
    <ContextMenu>
      <ContextMenuTrigger as-child>
        <nav
          aria-label="Side panel pages"
          data-pane-bar
          class="flex h-11 shrink-0 items-end gap-px overflow-x-auto overflow-y-hidden border-b pr-1 pl-2 scrollbar-none lg:h-10"
          :class="pageDrag && 'bg-pill/40'"
          @dragover="onBarOver"
          @dragleave="dropAt = null"
          @drop="onBarDrop"
          @contextmenu.capture="onMenu"
          @pointerdown.capture="onMenu"
        >
          <div
            v-for="(tab, i) in tabs"
            :key="tab.id"
            :data-pane-tab="tab.id"
            :data-active="tab.id === pane.active"
            :data-drop="dropAt === i ? 'before' : dropAt === i + 1 && i === tabs.length - 1 ? 'after' : undefined"
            draggable="true"
            class="group/tab relative flex h-9 max-w-44 min-w-0 shrink-0 items-center rounded-t-md border border-b-0 border-transparent text-sm hover:bg-pill data-[active=true]:border-border data-[active=true]:bg-background data-[drop=after]:after:bg-ring data-[drop=before]:before:bg-ring data-[drop=after]:after:absolute data-[drop=after]:after:inset-y-1 data-[drop=after]:after:-right-px data-[drop=after]:after:w-0.5 data-[drop=before]:before:absolute data-[drop=before]:before:inset-y-1 data-[drop=before]:before:-left-px data-[drop=before]:before:w-0.5"
            :class="pageDrag?.source.group === 'pane' && (pageDrag.source as { id: string }).id === tab.id && 'opacity-50'"
            @dragstart="onTabDragStart($event, tab)"
            @dragend="onDragEnd"
            @mousedown.middle.prevent
            @auxclick.prevent="$event.button === 1 && setPane(paneClose(pane, tab.id))"
          >
            <span v-if="tab.id === pane.active" class="bg-primary absolute inset-x-0 top-0 h-0.5 rounded-t-md" aria-hidden="true" />
            <button
              type="button"
              :aria-current="tab.id === pane.active ? 'page' : undefined"
              :title="tab.title"
              class="flex h-full min-w-0 items-center gap-1.5 rounded-t-md pr-1 pl-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              :class="tab.id === pane.active ? 'text-foreground font-medium' : 'text-muted-foreground'"
              @click="setPane(paneActivate(pane, tab.id))"
            >
              <component :is="iconOf(tab.url)" class="size-3.5 shrink-0" aria-hidden="true" />
              <span class="truncate">{{ tab.title }}</span>
            </button>
            <button
              type="button"
              :aria-label="`Close ${tab.title}`"
              title="Close (middle-click)"
              class="text-muted-foreground hover:text-foreground hover:bg-muted mr-1 flex size-5 shrink-0 items-center justify-center rounded-sm opacity-0 outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring group-hover/tab:opacity-100 group-data-[active=true]/tab:opacity-100"
              @click="setPane(paneClose(pane, tab.id))"
            >
              <XIcon class="size-3.5" />
            </button>
          </div>
          <span class="flex-1" />
          <button
            type="button"
            title="Move to the left group"
            :aria-label="`Move ${state.title} to the left group`"
            class="text-muted-foreground hover:text-foreground hover:bg-pill mb-1 flex size-11 shrink-0 items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring lg:size-7"
            @click="tabs.find(t => t.id === pane.active) && openAsTab(tabs.find(t => t.id === pane.active)!)"
          >
            <AppWindowIcon class="size-4" />
          </button>
          <button
            type="button"
            title="Close side panel"
            aria-label="Close side panel"
            class="text-muted-foreground hover:text-foreground hover:bg-pill mb-1 flex size-11 shrink-0 items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring lg:size-7"
            @click="closeSplit"
          >
            <XIcon class="size-4" />
          </button>
        </nav>
      </ContextMenuTrigger>
      <ContextMenuContent v-if="menuTab" class="w-56">
        <ContextMenuItem @select="setPane(paneClose(pane, menuTab.id))">
          Close
        </ContextMenuItem>
        <ContextMenuItem @select="closeSplit()">
          Close All
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem @select="openAsTab(menuTab)">
          Move to the Left Group
        </ContextMenuItem>
        <ContextMenuItem @select="ws.openLimited(menuTab.url, menuTab.title)">
          Copy to the Left Group
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem @select="toNewWindow(menuTab, true)">
          Move into New Window
        </ContextMenuItem>
        <ContextMenuItem @select="toNewWindow(menuTab, false)">
          Copy into New Window
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem @select="copyLink(menuTab.url)">
          Copy Link
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
    <div class="relative min-h-0 flex-1">
      <iframe
        ref="frame"
        :src="src"
        :title="`Side panel: ${state.title}`"
        class="bg-background size-full"
        :class="(dragging || pageDrag) && 'pointer-events-none'"
      />
      <!-- Lapisan jatuh di atas iframe selama menyeret halaman/tab. -->
      <div
        v-if="pageDrag && pageDrag.source.group !== 'pane'"
        data-pane-drop
        class="absolute inset-0 flex items-center justify-center rounded-md border-2 border-dashed transition-colors"
        :class="overPage ? 'border-primary bg-accent/80' : 'border-transparent'"
        @dragover="onPageOver"
        @dragleave="overPage = false"
        @drop="onPageDrop"
      >
        <span v-if="overPage" class="bg-background rounded-full border px-3 py-1 text-sm shadow-xs">
          {{ pageDrag.source.group === 'tree' ? `Show ${pageDrag.title} here` : `Move ${pageDrag.title} here` }}
        </span>
      </div>
    </div>
  </section>
</template>
