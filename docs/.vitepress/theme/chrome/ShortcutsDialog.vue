<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Kbd } from '@/components/ui/kbd'
import { formatShortcut, isMac, SHORTCUTS } from './shortcuts'
import { shortcutsOpen } from './workspace-bus'

/**
 * Bantuan pintasan (UI-7.8), seperti "Keyboard Shortcuts" VS Code: pintasan
 * workspace (dari `SHORTCUTS`, jadi daftar ini tidak bisa basi) plus tombol yang
 * sudah ada di situs (pencarian, pohon, menu konteks).
 */
const open = shortcutsOpen
const mac = ref(false)
onMounted(() => (mac.value = isMac()))

const other = [
  { keys: () => [mac.value ? '⌘K' : 'Ctrl+K', '/'], label: 'Search the docs' },
  { keys: () => ['?'], label: 'Keyboard shortcuts' },
  { keys: () => ['Middle-click'], label: 'Close a tab' },
  { keys: () => ['Shift+F10'], label: 'Tab or tree menu (right-click)' },
  { keys: () => ['↑', '↓', '←', '→'], label: 'Move through the documentation tree' },
]
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="max-h-[85svh] overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Keyboard shortcuts</DialogTitle>
        <DialogDescription>
          Workspace tabs use {{ mac ? 'Option (⌥)' : 'Alt' }}, so your browser keeps Ctrl+W, Ctrl+T and Ctrl+Tab.
        </DialogDescription>
      </DialogHeader>
      <table class="w-full text-sm">
        <caption class="sr-only">
          Workspace shortcuts
        </caption>
        <tbody>
          <tr v-for="s in SHORTCUTS" :key="s.id" class="border-b last:border-0">
            <td class="py-2 pr-4">
              {{ s.label }}
            </td>
            <td class="py-2 text-right whitespace-nowrap">
              <Kbd>{{ formatShortcut(s.id, mac) }}</Kbd>
            </td>
          </tr>
        </tbody>
      </table>
      <table class="w-full text-sm">
        <caption class="text-muted-foreground pb-1 text-left text-xs font-medium">
          Elsewhere on the site
        </caption>
        <tbody>
          <tr v-for="o in other" :key="o.label" class="border-b last:border-0">
            <td class="py-2 pr-4">
              {{ o.label }}
            </td>
            <td class="py-2 text-right whitespace-nowrap">
              <span class="inline-flex flex-wrap justify-end gap-1">
                <Kbd v-for="k in o.keys()" :key="k">{{ k }}</Kbd>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </DialogContent>
  </Dialog>
</template>
