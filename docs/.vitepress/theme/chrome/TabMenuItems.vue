<script setup lang="ts">
import type { WorkspaceTab } from './workspace-tabs'
import type { ShortcutId } from './shortcuts'
import { computed, onMounted, ref } from 'vue'
import { ContextMenuItem, ContextMenuSeparator, ContextMenuShortcut } from '@/components/ui/context-menu'
import { formatShortcut, isMac } from './shortcuts'
import { useSaved } from '../saved'
import { copyCommand, copyLink, copyMarkdown, copyPath, openInBrowser } from './page-actions'
import { itemOf } from './view-mode'
import { openToSide } from './workspace-bus'
import { closeAll, closeOthers, closeRight, closeTab, duplicateTab, reopenClosed, togglePin } from './workspace-tabs'
import { newWindowFeatures } from './workspace-groups'
import { withBase } from 'vitepress'
import { useWorkspace } from './workspace'

/**
 * Isi menu konteks tab (UI-7.5), dipakai bilah tab desktop dan kartu pengalih
 * HP (tekan lama). Urutan dan nama mengikuti menu tab VS Code (Close All tanpa
 * menutup tab terkunci; Copy Path = jalur halaman, mis. `/components/button`).
 */
const props = defineProps<{
  /** Tab yang diklik kanan / ditekan lama; null = ruang kosong bilah. */
  tab: WorkspaceTab | null
  /** "Split Right" di desktop, "Split Down" di HP. */
  splitLabel?: string
}>()

/** Aksi yang menampilkan halaman lain (pengalih kartu HP lalu menutup diri). */
const emit = defineEmits<{ navigate: [] }>()

const ws = useWorkspace()
/** Pintasan ditulis di kanan item seperti menu VS Code (berlaku untuk tab aktif). */
const mac = ref(false)
onMounted(() => (mac.value = isMac()))
const key = (id: ShortcutId) => formatShortcut(id, mac.value)
/** Untuk pembaca layar: nama item tetap "Close", pintasannya lewat `aria-keyshortcuts`. */
const aria = (id: ShortcutId) => formatShortcut(id, false)
const tabs = computed(() => ws.state.value.tabs)
const index = computed(() => tabs.value.findIndex(t => t.id === props.tab?.id))
const canCloseOthers = computed(() => !!props.tab && tabs.value.some(t => t.id !== props.tab!.id && !t.pinned))
const canCloseRight = computed(() => tabs.value.slice(index.value + 1).some(t => !t.pinned))
const canCloseAll = computed(() => closeAll(ws.state.value) !== ws.state.value)

/**
 * Move / Copy into New Window (7.10): jendela peramban terpisah setengah layar.
 * Pindah menutup tab di sini — kecuali tab terakhir (workspace selalu punya satu tab).
 */
function toNewWindow(tab: WorkspaceTab, move: boolean) {
  window.open(withBase(tab.url), '_blank', newWindowFeatures(window.screen.availWidth, window.screen.availHeight))
  if (move && tabs.value.length > 1)
    ws.change(closeTab(ws.state.value, tab.id))
}

/** Copy Command hanya untuk halaman item registry. */
const saved = useSaved()
const item = computed(() => {
  const name = props.tab ? itemOf(props.tab.url)?.name : undefined
  return name && saved.isItem(name) ? name : null
})
</script>

<template>
  <template v-if="tab">
    <ContextMenuItem :aria-keyshortcuts="aria('close')" :disabled="tabs.length < 2" @select="ws.close(tab)">
      Close
      <ContextMenuShortcut aria-hidden="true">{{ key('close') }}</ContextMenuShortcut>
    </ContextMenuItem>
    <ContextMenuItem :disabled="!canCloseOthers" @select="ws.run(closeOthers, tab)">
      Close Others
    </ContextMenuItem>
    <ContextMenuItem :disabled="!canCloseRight" @select="ws.run(closeRight, tab)">
      Close to the Right
    </ContextMenuItem>
    <ContextMenuItem :disabled="!canCloseAll" @select="ws.change(closeAll(ws.state.value))">
      Close All
    </ContextMenuItem>
    <ContextMenuSeparator />
  </template>
  <ContextMenuItem :aria-keyshortcuts="aria('reopen')" :disabled="!ws.state.value.closed.length" @select="ws.change(reopenClosed(ws.state.value, ws.newId())); emit('navigate')">
    Reopen Closed Tab
    <ContextMenuShortcut aria-hidden="true">{{ key('reopen') }}</ContextMenuShortcut>
  </ContextMenuItem>
  <ContextMenuItem :aria-keyshortcuts="aria('newTab')" @select="ws.newTab(); emit('navigate')">
    New Tab
    <ContextMenuShortcut aria-hidden="true">{{ key('newTab') }}</ContextMenuShortcut>
  </ContextMenuItem>
  <template v-if="tab">
    <ContextMenuSeparator />
    <ContextMenuItem :aria-keyshortcuts="aria('pin')" @select="ws.run((s, id) => togglePin(s, id), tab)">
      {{ tab.pinned ? 'Unpin' : 'Pin' }}
      <ContextMenuShortcut aria-hidden="true">{{ key('pin') }}</ContextMenuShortcut>
    </ContextMenuItem>
    <ContextMenuItem @select="ws.run(duplicateTab, tab); emit('navigate')">
      Duplicate
    </ContextMenuItem>
    <ContextMenuItem :aria-keyshortcuts="aria('split')" @select="openToSide(tab.url, tab.title); emit('navigate')">
      {{ splitLabel ?? 'Split Right' }}
      <ContextMenuShortcut aria-hidden="true">{{ key('split') }}</ContextMenuShortcut>
    </ContextMenuItem>
    <ContextMenuSeparator />
    <ContextMenuItem @select="ws.reveal(tab); emit('navigate')">
      Reveal in Explorer
    </ContextMenuItem>
    <ContextMenuSeparator />
    <ContextMenuItem @select="copyLink(tab.url)">
      Copy Link
    </ContextMenuItem>
    <ContextMenuItem @select="copyPath(tab.url)">
      Copy Path
    </ContextMenuItem>
    <ContextMenuItem v-if="item" @select="copyCommand(item)">
      Copy Command
    </ContextMenuItem>
    <ContextMenuItem @select="copyMarkdown(tab.url)">
      Copy as Markdown
    </ContextMenuItem>
    <ContextMenuSeparator />
    <ContextMenuItem :disabled="tabs.length < 2" @select="toNewWindow(tab, true)">
      Move into New Window
    </ContextMenuItem>
    <ContextMenuItem @select="toNewWindow(tab, false)">
      Copy into New Window
    </ContextMenuItem>
    <ContextMenuItem @select="openInBrowser(tab.url)">
      Open in Browser Tab
    </ContextMenuItem>
  </template>
</template>
