import type { ShortcutId } from './shortcuts'
import { onBeforeUnmount, onMounted } from 'vue'
import { toast } from 'vue-sonner'
import { formatShortcut, isHelpKey, isMac, isTyping, matchShortcut } from './shortcuts'
import { closeSplit, isPane, openToSide, shortcutsOpen, split } from './workspace-bus'
import { activeTab, closeTab, neighbour, reopenClosed, shiftActive, togglePin } from './workspace-tabs'
import { useWorkspace } from './workspace'

/**
 * Memasang pintasan workspace (UI-7.8) di jendela. Dipanggil sekali oleh
 * `WorkspaceTabs` (ada di semua lebar layar; keyboard fisik di tablet juga
 * kena). Tidak aktif saat mengetik, saat dialog terbuka (pencarian, pengalih
 * kartu), atau di panel split.
 */
export function useWorkspaceShortcuts() {
  const ws = useWorkspace()

  function run(id: ShortcutId) {
    const s = ws.state.value
    const tab = activeTab(s)
    switch (id) {
      case 'next':
      case 'previous': {
        const next = neighbour(s, id === 'next' ? 1 : -1)
        if (next)
          ws.show(next)
        break
      }
      case 'moveRight':
      case 'moveLeft':
        ws.save(shiftActive(s, id === 'moveRight' ? 1 : -1))
        break
      case 'close':
        if (tab?.pinned)
          toast(`Pinned tabs stay open — unpin with ${formatShortcut('pin', isMac())}`)
        else if (tab)
          ws.change(closeTab(s, tab.id))
        break
      case 'reopen':
        ws.change(reopenClosed(s, ws.newId()))
        break
      case 'pin':
        if (tab)
          ws.save(togglePin(s, tab.id))
        break
      case 'newTab':
        ws.newTab()
        break
      case 'split':
        if (split.value)
          closeSplit()
        else if (tab)
          openToSide(tab.url, tab.title)
        break
      case 'help':
        shortcutsOpen.value = true
        break
    }
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.repeat || isPane() || !ws.ready.value || isTyping(event.target))
      return
    const id = matchShortcut(event) ?? (isHelpKey(event) ? 'help' : null)
    if (!id)
      return
    // Dialog terbuka (pencarian, pengalih kartu, bantuan) punya keyboard sendiri.
    if (document.querySelector('[role="dialog"][data-state="open"], .VPLocalSearchBox'))
      return
    event.preventDefault()
    run(id)
  }

  onMounted(() => window.addEventListener('keydown', onKeydown))
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
}
