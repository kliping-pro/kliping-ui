<script setup lang="ts">
import { SearchIcon } from '@lucide/vue'
import { useData } from 'vitepress'
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { klipingAdd } from '../../kliping-command.mjs'
import { useSaved } from '../saved'
import { docsItemOf } from './agent-prompt'
import { resultPath, searchAction } from './search-actions'
import { searchOpen } from './search-state'
import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'

/**
 * Kotak pencarian bawaan VitePress, dibungkus tombol bergaya Kliping.
 *
 * Yang diganti cuma pemicunya. Mesin pencarinya sendiri — indeks yang ikut
 * dibangun, MiniSearch, dan penyorotan hasilnya — tetap milik VitePress, jadi
 * pencarian tetap berjalan di sisi pembaca tanpa menghubungi layanan luar.
 *
 * Dimuat malas: modalnya membawa serta MiniSearch dan mark.js, dan pembaca yang
 * tidak pernah menekan tombolnya tidak perlu ikut mengunduhnya.
 */
const LocalSearchBox = defineAsyncComponent(
  () => import('vitepress/dist/client/theme-default/components/VPLocalSearchBox.vue'),
)

const { theme, site } = useData()
const open = searchOpen
const mac = ref(false)

const label = computed(() => theme.value.search?.options?.translations?.button?.buttonText ?? 'Search')

function onShortcut(e: KeyboardEvent) {
  // Halaman yang punya pencarian sendiri (Blocks, Variants, Hooks) memakai `/`
  // untuk dialognya, dan menandai event-nya lebih dulu. Dua dialog yang terbuka
  // bersamaan saling merebut fokus tanpa henti dan membekukan tab.
  if (e.defaultPrevented)
    return
  // Panel split (iframe `?pane=1`) tidak membuka pencarian sendiri.
  if (document.documentElement.hasAttribute('data-pane'))
    return
  const target = e.target as HTMLElement | null
  const isTyping = target?.isContentEditable
    || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName ?? '')

  // `/` hanya tanpa pengubah: Alt+/ milik bantuan pintasan workspace (UI-7.8).
  const plainSlash = e.key === '/' && !e.altKey && !e.ctrlKey && !e.metaKey
  if ((e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) || (!isTyping && plainSlash)) {
    e.preventDefault()
    open.value = true
  }
}

/**
 * Aksi di dalam dialog (UI-10.6): ⌘/Ctrl+S menyimpan hasil terpilih ke Saved,
 * ⌘/Ctrl+C menyalin perintah pasangnya — hanya bila hasil itu halaman sebuah
 * item registry. Enter (buka) tetap milik VitePress. Petunjuknya ditambahkan ke
 * baris pintasan di kaki dialog.
 */
const saved = useSaved()

function selectedItem() {
  const href = document.querySelector<HTMLAnchorElement>('.VPLocalSearchBox a.result.selected')?.getAttribute('href')
  return href ? docsItemOf(resultPath(href, site.value.base), saved.pageOf) : null
}

function onAction(e: KeyboardEvent) {
  const input = document.querySelector<HTMLInputElement>('.VPLocalSearchBox input')
  const selecting = !!input && document.activeElement === input && input.selectionStart !== input.selectionEnd
  const action = searchAction(e, selecting || !!window.getSelection()?.toString())
  if (!action)
    return
  const item = selectedItem()
  if (!item) {
    // Ctrl+S tidak boleh membuka dialog "simpan halaman" peramban di sini.
    if (action === 'save') {
      e.preventDefault()
      toast('Only components, blocks, variants, charts and hooks can be saved')
    }
    return
  }
  e.preventDefault()
  e.stopPropagation()
  if (action === 'save') {
    const wasSaved = saved.has(item.name)
    saved.toggle(item.name)
    toast.success(wasSaved ? `Removed “${item.name}” from Saved` : `Saved “${item.name}”`)
  }
  else {
    const command = klipingAdd(item.name)
    navigator.clipboard.writeText(command).then(
      () => toast.success('Command copied', { description: command }),
      () => toast('Could not copy to the clipboard'),
    )
  }
}

/** Petunjuk ⌘S / ⌘C di kaki dialog, setelah modal (dimuat malas) tergambar. */
function addHints(tries = 20) {
  const footer = document.querySelector('.VPLocalSearchBox .search-keyboard-shortcuts')
  if (!footer)
    return tries > 0 && setTimeout(() => addHints(tries - 1), 50)
  if (footer.querySelector('[data-kliping-hint]'))
    return
  const mod = mac.value ? '⌘' : 'Ctrl'
  for (const [keys, text] of [[`${mod} S`, 'save'], [`${mod} C`, 'copy']]) {
    const span = document.createElement('span')
    span.dataset.klipingHint = ''
    const kbd = document.createElement('kbd')
    kbd.textContent = keys
    span.append(kbd, ` ${text}`)
    footer.append(span)
  }
}

watch(open, (isOpen) => {
  if (typeof window === 'undefined')
    return
  if (isOpen) {
    window.addEventListener('keydown', onAction, true)
    addHints()
  }
  else {
    window.removeEventListener('keydown', onAction, true)
  }
})

onMounted(() => {
  mac.value = /Mac|iPhone|iPod|iPad/i.test(navigator.platform)
  window.addEventListener('keydown', onShortcut)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onShortcut)
  window.removeEventListener('keydown', onAction, true)
})
</script>

<template>
  <Button
    variant="outline"
    size="sm"
    class="@container text-muted-foreground h-8 w-full min-w-0 shrink justify-start gap-2 rounded-full px-2.5 font-normal shadow-none md:w-52 lg:w-56 xl:w-64"
    @click="open = true"
  >
    <SearchIcon class="size-4 shrink-0" />
    <!-- Lebar tombolnya tidak selalu sebesar kelasnya: header yang sesak
         menyusutkannya. Label pendek dipilih menurut lebar tombol yang
         sebenarnya, bukan lebar layar, supaya tidak terpotong di tengah kata.
         Sesempit-sempitnya — nav di tengah memakan ruangnya di sekitar 1024px —
         yang tersisa cuma ikonnya; namanya tetap ada lewat aria-label. -->
    <!-- Nama yang dibaca pembaca layar = teks yang terlihat (WCAG "label in
         name"); saat hanya ikon yang tampil, teks sr-only ini yang dibaca. -->
    <span class="sr-only @min-[6rem]:hidden">{{ label }} docs</span>
    <span class="truncate @max-[6rem]:hidden @min-[14rem]:hidden">{{ label }}…</span>
    <span class="hidden truncate @min-[14rem]:inline">{{ label }} docs…</span>
    <Kbd aria-hidden="true" class="ml-auto hidden @min-[10rem]:md:inline-flex">{{ mac ? '⌘' : 'Ctrl' }} K</Kbd>
  </Button>

  <!-- Modalnya menggambar latar dan perangkap fokusnya sendiri, jadi tidak
       dibungkus apa pun di sini. -->
  <LocalSearchBox v-if="open" @close="open = false" />
</template>
