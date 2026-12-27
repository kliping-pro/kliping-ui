<script setup lang="ts">
import type { WorkspaceTab } from './workspace-tabs'
import { PinIcon, PlusIcon, XIcon } from '@lucide/vue'
import { DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'
import { computed, nextTick, ref, watch } from 'vue'
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from '@/components/ui/context-menu'
import TabMenuItems from './TabMenuItems.vue'
import { useLongPressGuard } from './long-press'
import { cardOffset, describeTab, shouldClose, swipeIntent } from './tab-switcher'
import { iconOf, useWorkspace } from './workspace'

/**
 * Pengalih kartu HP (UI-7.7) — pengganti bilah tab di bawah `lg`, ala *Recent
 * apps* Android, berisi tab workspace yang sama dengan bilah tab desktop.
 *
 * - Tombol melayang di kanan bawah (dekat ibu jari) menunjukkan jumlah tab.
 * - Satu kartu per layar, tetangganya mengintip; geser kiri/kanan = gulir asli
 *   (scroll-snap), ketuk = buka, geser ke atas = tutup, tekan lama = menu tab
 *   (`TabMenuItems`, dengan Split Down).
 * - Kartu = ikon kategori + nama + keterangan ala VS Code (bagian · mode), bukan
 *   pratinjau hidup (berat di HP).
 * - Keyboard: ←/→ pindah kartu, Enter buka, Delete tutup, Esc keluar.
 * - Tab terkunci dan tab terakhir tidak bisa ditutup dengan geser.
 */
const ws = useWorkspace()
const { state, tabs, ready } = ws

const open = ref(false)
const strip = ref<HTMLElement>()

watch(open, (isOpen) => {
  if (isOpen)
    nextTick(() => strip.value?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }))
})

const closable = (tab: WorkspaceTab) => !tab.pinned && tabs.value.length > 1

function openTab(tab: WorkspaceTab) {
  open.value = false
  ws.show(tab)
}

function newTab() {
  open.value = false
  ws.newTab()
}

// Geser ke atas untuk menutup.
const drag = ref<{ id: string, x: number, y: number, dy: number, intent: 'pending' | 'vertical' | 'horizontal' } | null>(null)
const leaving = ref<string | null>(null)
let suppressClick = false

function onPointerDown(event: PointerEvent, tab: WorkspaceTab) {
  if (event.pointerType === 'mouse' && event.button !== 0)
    return
  drag.value = { id: tab.id, x: event.clientX, y: event.clientY, dy: 0, intent: 'pending' }
}
function onPointerMove(event: PointerEvent) {
  const d = drag.value
  if (!d)
    return
  const dx = event.clientX - d.x
  const dy = event.clientY - d.y
  if (d.intent === 'pending') {
    d.intent = swipeIntent(dx, dy)
    if (d.intent === 'vertical')
      (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
  }
  if (d.intent === 'vertical')
    d.dy = dy
}
function onPointerUp(tab: WorkspaceTab) {
  const d = drag.value
  drag.value = null
  if (!d || d.intent !== 'vertical')
    return
  suppressClick = true
  setTimeout(() => (suppressClick = false))
  if (shouldClose(d.dy, closable(tab)))
    closeCard(tab)
}
function onCardClick(tab: WorkspaceTab) {
  if (!suppressClick)
    openTab(tab)
}

function closeCard(tab: WorkspaceTab) {
  if (!closable(tab))
    return
  leaving.value = tab.id
  setTimeout(() => {
    leaving.value = null
    ws.close(tab)
  }, 160)
}

const offset = (tab: WorkspaceTab) => {
  if (leaving.value === tab.id)
    return 'translateY(-110%)'
  return drag.value?.id === tab.id && drag.value.intent === 'vertical' ? `translateY(${cardOffset(drag.value.dy)}px)` : undefined
}

function onKeydown(event: KeyboardEvent, tab: WorkspaceTab) {
  if (event.key === 'Enter' || event.key === ' ')
    return
  const cards = [...(strip.value?.querySelectorAll<HTMLElement>('[data-open]') ?? [])]
  const i = cards.indexOf(event.currentTarget as HTMLElement)
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault()
    const next = cards[i + (event.key === 'ArrowRight' ? 1 : -1)]
    next?.focus()
    next?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }
  else if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault()
    closeCard(tab)
  }
}

/** Kartu yang ditekan lama (menu tab). */
const menuTab = ref<WorkspaceTab | null>(null)
const longPress = useLongPressGuard()

/** Dicatat saat `pointerdown` juga: tekan lama di layar sentuh membuka menu lewat timer Reka. */
function pickCard(event: Event) {
  longPress.onPointerDown(event as PointerEvent)
  const id = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-tab-id]')?.dataset.tabId
  menuTab.value = state.value.tabs.find(t => t.id === id) ?? null
}
function onMenu(event: Event) {
  pickCard(event)
  // Menu terbuka berarti bukan geser.
  drag.value = null
}

const label = computed(() => `${tabs.value.length} open ${tabs.value.length === 1 ? 'page' : 'pages'}`)
</script>

<template>
  <button
    v-if="ready"
    type="button"
    data-pane-hide
    :aria-label="`Show ${label}`"
    class="bg-background text-foreground fixed right-4 bottom-[calc(1rem+var(--bottom-bar-height,env(safe-area-inset-bottom))+var(--split-pane-height,0px))] z-40 flex size-12 items-center justify-center rounded-full border shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
    @click="open = true"
  >
    <span class="flex size-6 items-center justify-center rounded-md border-2 border-current text-xs font-semibold tabular-nums">{{ tabs.length }}</span>
  </button>

  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay class="bg-background/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 backdrop-blur-sm" />
      <DialogContent
        class="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] outline-none"
      >
        <div class="flex h-14 shrink-0 items-center gap-1 px-4">
          <DialogTitle class="flex-1 text-base font-semibold">
            {{ label }}
          </DialogTitle>
          <DialogDescription class="sr-only">
            Swipe sideways to browse, tap a card to open it, swipe a card up to close it, press and hold for more.
          </DialogDescription>
          <button
            type="button"
            aria-label="New tab"
            class="hover:bg-pill flex size-11 items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
            @click="newTab"
          >
            <PlusIcon class="size-5" />
          </button>
          <button
            type="button"
            aria-label="Close switcher"
            class="hover:bg-pill flex size-11 items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
            @click="open = false"
          >
            <XIcon class="size-5" />
          </button>
        </div>

        <ContextMenu @update:open="longPress.onOpen">
          <ContextMenuTrigger as-child>
            <ul
              ref="strip"
              aria-label="Open pages"
              class="scrollbar-none flex min-h-0 flex-1 snap-x snap-mandatory items-center gap-4 overflow-x-auto overflow-y-hidden px-[11vw] pb-10"
              @contextmenu.capture="onMenu"
              @pointerdown.capture="pickCard"
              @click.capture="longPress.onClick"
              @touchend.capture="longPress.onTouchEnd"
            >
              <li
                v-for="tab in tabs"
                :key="tab.id"
                :data-tab-id="tab.id"
                class="flex h-full max-h-[34rem] w-[78vw] max-w-sm shrink-0 snap-center items-center"
              >
                <!-- Kartu bukan tombol (tombol tidak boleh berisi tombol ×): tombol
                     "buka" menutupi seluruh kartu di bawah isinya, × di atasnya. -->
                <div
                  data-card
                  :data-active="tab.id === state.active"
                  class="kliping-card bg-card relative flex size-full touch-pan-x flex-col overflow-hidden rounded-lg border shadow-xs select-none has-[[data-open]:focus-visible]:ring-2 has-[[data-open]:focus-visible]:ring-ring data-[active=true]:ring-2 data-[active=true]:ring-primary"
                  :class="drag?.id === tab.id ? '' : 'transition-[transform,opacity] duration-200 motion-reduce:transition-none'"
                  :style="{ transform: offset(tab), opacity: leaving === tab.id ? 0 : undefined }"
                  @pointerdown="onPointerDown($event, tab)"
                  @pointermove="onPointerMove"
                  @pointerup="onPointerUp(tab)"
                  @pointercancel="drag = null"
                >
                  <button
                    data-open
                    type="button"
                    :aria-current="tab.id === state.active ? 'page' : undefined"
                    :aria-label="`${tab.title}, ${describeTab(tab)}${tab.pinned ? ', pinned' : ''}`"
                    class="absolute inset-0 outline-none"
                    @click="onCardClick(tab)"
                    @keydown="onKeydown($event, tab)"
                  />
                  <div class="pointer-events-none relative flex h-12 shrink-0 items-center gap-2 border-b pr-1 pl-3" aria-hidden="true">
                    <component :is="iconOf(tab)" class="text-muted-foreground size-4 shrink-0" />
                    <span class="min-w-0 flex-1 truncate text-sm font-medium">{{ tab.title }}</span>
                    <PinIcon v-if="tab.pinned" class="text-muted-foreground size-4 shrink-0" />
                    <span v-else-if="tabs.length > 1" class="size-11 shrink-0" />
                  </div>
                  <button
                    v-if="!tab.pinned && tabs.length > 1"
                    type="button"
                    :aria-label="`Close ${tab.title}`"
                    class="text-muted-foreground hover:text-foreground absolute top-0.5 right-1 flex size-11 items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    @pointerdown.stop
                    @click.stop="closeCard(tab)"
                  >
                    <XIcon class="size-4" />
                  </button>
                  <div class="text-muted-foreground pointer-events-none relative flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center" aria-hidden="true">
                    <component :is="iconOf(tab)" class="size-12 opacity-60" stroke-width="1.25" />
                    <span class="text-foreground text-lg font-semibold break-words">{{ tab.title }}</span>
                    <span class="text-sm">{{ describeTab(tab) }}</span>
                    <span class="font-mono text-xs break-all opacity-70">{{ tab.url }}</span>
                  </div>
                </div>
              </li>
            </ul>
          </ContextMenuTrigger>
          <ContextMenuContent class="z-[60] w-56">
            <TabMenuItems :tab="menuTab" split-label="Split Down" @navigate="open = false" />
          </ContextMenuContent>
        </ContextMenu>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
