<script setup lang="ts">
import { ArrowLeftIcon, ArrowUpRightIcon } from '@lucide/vue'
import { Content, useData, useRoute, useRouter, withBase } from 'vitepress'
import { useMediaQuery, useMounted } from '@vueuse/core'
import { Badge } from '@/components/ui/badge'
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable'
import { SidebarProvider } from '@/components/ui/sidebar'
import { useArrival } from '../arrival'
import { backLink } from '../origin'
import SaveButton from '../SaveButton.vue'
import DocsBreadcrumb from './DocsBreadcrumb.vue'
import DocsCopyPage from './DocsCopyPage.vue'
import ReadingMenu from './ReadingMenu.vue'
import DocsMarkdownView from './DocsMarkdownView.vue'
import BlockCode from '../BlockCode.vue'
import DocsPager from './DocsPager.vue'
import DocsSidebar from './DocsSidebar.vue'
import DocsToc from './DocsToc.vue'
import SplitDown from './SplitDown.vue'
import SplitPane from './SplitPane.vue'
import ShortcutsDialog from './ShortcutsDialog.vue'
import TabSwitcher from './TabSwitcher.vue'
import WorkspaceTabs from './WorkspaceTabs.vue'
import { keepPaneParam, PANE_MESSAGE, SPLIT_LAYOUT_ID } from './split-view'
import { isPane, loadSplit, openToSide, split } from './workspace-bus'
import { endPageDrag, isCopyDrop, pageDrag } from './page-drag'
import { useWorkspace } from './workspace'
import { tabUrl } from './workspace-tabs'
import { computed, onMounted, ref, watch } from 'vue'
import { variantCount } from '@/lib/variants'
import { normalizePath } from './navigation'
import type { ViewMode } from './view-mode'
import { codeTarget, markdownSource, parseView, withView } from './view-mode'

/**
 * Kerangka halaman dokumentasi.
 *
 * Tiga kolom, dan yang menentukan lebarnya adalah layar — bukan sebuah nilai
 * maksimum yang memusatkan semuanya. Sidebar menempel di kiri, daftar isi di
 * kanan, dan kolom prosa di tengah tetap dibatasi `max-w-160` supaya barisnya
 * enak dibaca. Ini yang membedakannya dari tema bawaan VitePress, yang mengunci
 * seluruh isi halaman pada satu lebar lalu memusatkannya.
 *
 * Judul dan deskripsi digambar di sini, bukan disisipkan ke markdown. Itu yang
 * memungkinkan tombol sebelumnya/berikutnya duduk sebaris dengan judulnya.
 */
const { page, frontmatter } = useData()

/**
 * Halaman komponen yang punya varian menautkannya di kepala halaman.
 *
 * Nama komponennya diambil dari rutenya — `/components/button` — bukan dari
 * frontmatter, supaya tautannya muncul dan hilang sendiri mengikuti isi
 * `variasi.json`.
 */
const route = useRoute()

const currentComponent = computed(() => {
  const match = normalizePath(route.path).match(/^\/components\/([\w-]+)$/)
  return match?.[1] ?? ''
})

/**
 * Item registry yang diwakili halaman ini: segmen terakhir rutenya —
 * `/components/button`, `/hooks/use-boolean`, `/blocks/docs/hero-01`.
 * SaveButton sendiri yang memastikan namanya memang item registry.
 */
const registryItem = computed(() => normalizePath(route.path).split('/').filter(Boolean).at(-1) ?? '')

/** Datang dari Saved/Explore → chip kembali ke posisi semula di sana. */
const arrival = useArrival()
const back = computed(() => backLink(arrival.value))

/**
 * Mode tampilan (UI-7.3): Page, Markdown, atau Code — dibaca dari `?view=` setelah
 * terpasang (render server selalu Page), ditulis kembali ke URL tanpa menambah
 * riwayat.
 */
const view = ref<ViewMode>('page')
const code = computed(() => codeTarget(route.path))
const markdown = computed(() => markdownSource(route.path, page.value.filePath))
const modes = computed(() => [
  { key: 'page' as const, label: 'Page' },
  { key: 'markdown' as const, label: 'Markdown' },
  ...(code.value ? [{ key: 'code' as const, label: 'Code' }] : []),
])
function readView() {
  const mode = parseView(window.location.search)
  view.value = mode === 'code' && !code.value ? 'page' : mode
}
function setView(mode: ViewMode) {
  view.value = mode
  const { pathname, search, hash } = window.location
  window.history.replaceState(window.history.state, '', `${pathname}${withView(search, mode)}${hash}`)
}
onMounted(readView)
watch(() => route.path, () => {
  if (typeof window !== 'undefined')
    readView()
})

/**
 * Split view (UI-7.6): kiri–kanan di desktop; HP memakai `SplitDown` atas–bawah
 * (7.7). Panel kanan dimuat setelah terpasang, jadi
 * render server = tanpa split. Grup `resizable` selalu ada (panel kiri tidak
 * pernah dipasang ulang); panel kanan + pembatas muncul bila ada split. Panel
 * tidak boleh menjadi wadah gulir — halaman menggulir di tingkat jendela dan
 * pohon, bilah tab, daftar isi, serta panel kanan `sticky` — jadi `overflow`
 * bawaan Splitter ditimpa.
 */
const mounted = useMounted()
const desktop = useMediaQuery('(min-width: 1024px)')
const showSplit = computed(() => mounted.value && desktop.value && !!split.value)
/** HP (7.7): split atas–bawah. */
const splitDown = computed(() => mounted.value && !desktop.value && !!split.value)
const resizing = ref(false)

/**
 * Seret halaman (7.10). Area halaman grup kiri: baris pohon = halaman itu tampil di
 * tab aktif; tab grup kanan = pindah ke sini (Alt = salin). Tepi kanan (belum ada
 * split): grup kanan baru — maks 2 grup, jadi tepi ini hilang begitu split ada.
 */
const router = useRouter()
const workspace = useWorkspace()
const overMain = ref(false)
const overEdge = ref(false)
const acceptsMain = computed(() => !!pageDrag.value && pageDrag.value.source.group !== 'main')
const showEdge = computed(() => desktop.value && !showSplit.value && !!pageDrag.value && pageDrag.value.source.group !== 'pane')
function onMainOver(event: DragEvent) {
  if (!acceptsMain.value || (event.target as HTMLElement).closest('nav[aria-label="Open pages"]'))
    return
  event.preventDefault()
  overMain.value = true
}
function onMainDrop(event: DragEvent) {
  const drag = pageDrag.value
  overMain.value = false
  if (!drag || !acceptsMain.value || (event.target as HTMLElement).closest('nav[aria-label="Open pages"]'))
    return
  event.preventDefault()
  endPageDrag()
  if (drag.source.group === 'tree')
    void router.go(withBase(drag.url))
  else if (drag.source.group === 'pane')
    workspace.fromPane(drag.source.id, isCopyDrop(event))
}
function onEdgeDrop(event: DragEvent) {
  const drag = pageDrag.value
  overEdge.value = false
  if (!drag)
    return
  event.preventDefault()
  endPageDrag()
  if (drag.source.group === 'tree')
    openToSide(drag.url, drag.title)
  else if (drag.source.group === 'main')
    workspace.toPane(drag.source.id, isCopyDrop(event))
}

/** Di dalam panel: laporkan halaman ke jendela induk dan jaga `?pane=1` di URL. */
function reportPane() {
  const { pathname, search, hash } = window.location
  window.history.replaceState(window.history.state, '', `${pathname}${keepPaneParam(search)}${hash}`)
  window.parent.postMessage({ type: PANE_MESSAGE, url: tabUrl(pathname, search), title: String(page.value.title || pathname) }, window.location.origin)
}
onMounted(() => {
  if (isPane())
    reportPane()
  else
    loadSplit()
})
watch(() => route.path, () => {
  if (typeof window !== 'undefined' && isPane())
    reportPane()
}, { flush: 'post' })

const variantTotal = computed(() => (currentComponent.value ? variantCount(currentComponent.value) : 0))

/**
 * Judul yang dipotong di batas katanya sendiri.
 *
 * Nama composable seperti `useDeepCompareLayoutEffect` adalah satu kata tanpa
 * titik patah, jadi di layar ponsel ia mendorong halaman melebar. Memecahnya di
 * huruf mana saja menghasilkan `useDeepCompareLa / youtEffect`; memecahnya di
 * batas camelCase — dan sebelum titik, untuk `components.json` — tetap bisa
 * dibaca. Potongannya disambung lagi dengan `<wbr>`, jadi teksnya tidak berubah.
 *
 * Hanya untuk judul satu kata. Judul berspasi sudah punya titik patahnya, dan
 * `<wbr>` di sana malah bisa menghasilkan `TanStack` yang patah jadi `Tan / Stack`.
 */
const titleParts = computed(() => {
  const title = String(frontmatter.value.title ?? page.value.title ?? '')
  return /\s/.test(title) ? [title] : title.split(/(?<=[a-z\d])(?=[A-Z])|(?<=\w)(?=\.\w)/)
})
</script>

<template>
  <div data-docs-shell class="container-wrapper flex flex-1 flex-col px-2">
    <SidebarProvider
      class="min-h-min flex-1 items-start px-0 [--top-spacing:0] lg:grid lg:grid-cols-[var(--sidebar-width)_minmax(0,1fr)] lg:[--top-spacing:calc(var(--spacing)*4)]"
      :style="{ '--sidebar-width': 'calc(var(--docs-tree-width, 16rem) + 2rem)' }"
    >
      <DocsSidebar />

      <ResizablePanelGroup
        direction="horizontal"
        :auto-save-id="SPLIT_LAYOUT_ID"
        class="h-auto! w-full items-stretch overflow-visible!"
      >
        <ResizablePanel id="docs-main" :order="1" :min-size="30" class="min-w-0 overflow-visible!">
          <div
            class="docs-board relative h-full w-full"
            data-main-drop
            @dragover="onMainOver"
            @dragleave="overMain = false"
            @drop="onMainDrop"
          >
            <!-- Sorotan area halaman selama halaman/tab diseret ke sini (7.10). -->
            <div
              v-if="overMain"
              aria-hidden="true"
              class="border-primary bg-accent/60 pointer-events-none absolute inset-0 z-30 rounded-lg border-2 border-dashed"
            >
              <span class="bg-background sticky top-[calc(var(--header-height)+3rem)] mx-auto mt-16 block w-fit rounded-full border px-3 py-1 text-sm shadow-xs">
                {{ pageDrag?.source.group === 'tree' ? `Show ${pageDrag.title} here` : `Move ${pageDrag?.title} here` }}
              </span>
            </div>
            <div
              data-slot="docs"
              class="flex scroll-mt-24 items-stretch pb-8 text-[1.05rem] sm:text-[15px] xl:w-full"
            >
              <div class="flex min-w-0 flex-1 flex-col">
                <WorkspaceTabs />
                <div class="h-(--top-spacing) shrink-0" />

                <div class="text-foreground mx-auto flex w-full max-w-(--reading-width) min-w-0 flex-1 flex-col gap-6 px-4 py-6 md:px-0 lg:py-8">
                  <div class="flex flex-col gap-2">
                    <DocsBreadcrumb />
                    <a
                      v-if="back"
                      :href="withBase(back.href)"
                      class="bg-pill text-foreground hover:bg-muted inline-flex min-h-11 w-fit items-center gap-1.5 rounded-md px-3 text-sm no-underline sm:min-h-8"
                    >
                      <ArrowLeftIcon class="size-4" />
                      {{ back.label }}
                    </a>
                    <!-- Di bawah `sm` hanya ada dua tombol ikon. Judul yang tidak
                         muat bersanding dengannya mengambil satu baris penuh, dan
                         tombolnya turun ke baris berikutnya — rata kanan, tempat
                         yang sama seperti saat sebaris. Dari `sm` ke atas
                         barisnya tetap satu dan judulnya yang patah; jarak
                         minimumnya dilepas di sana supaya judul yang dulu pas
                         sebaris (`useDeepCompareLayoutEffect` di desktop) tetap
                         sebaris. -->
                    <div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-3 sm:flex-nowrap sm:gap-x-0 md:items-start">
                      <!-- `page-title`: hasil pencarian untuk judul halaman menautkan ke sini
                           (`_render` pencarian di config.ts). -->
                      <h1 id="page-title" class="min-w-0 scroll-m-24 text-3xl font-semibold tracking-tight wrap-break-word">
                        <template v-for="(part, i) in titleParts" :key="i"><wbr v-if="i">{{ part }}</template>
                      </h1>
                      <div class="docs-nav ml-auto flex shrink-0 items-center gap-2">
                        <SaveButton v-if="registryItem" :name="registryItem" with-anchor />
                        <ReadingMenu />
                        <div class="hidden sm:block">
                          <DocsCopyPage />
                        </div>
                        <DocsPager variant="icon" />
                      </div>
                    </div>
                    <p
                      v-if="frontmatter.description"
                      class="text-muted-foreground text-[1.05rem] sm:text-base sm:text-balance md:max-w-[80%]"
                    >
                      {{ frontmatter.description }}
                    </p>

                    <!-- Tautan ke variannya, kalau komponen ini punya.
                         Dihitung dari rutenya, bukan dituliskan di frontmatter tiap
                         halaman: dua puluh tujuh halaman berarti dua puluh tujuh
                         tempat yang harus disunting bersamaan setiap kali ada varian
                         yang bertambah, dan yang terlupa tidak akan mengeluh. -->
                    <div v-if="variantTotal" class="flex items-center space-x-2 pt-4">
                      <Badge as-child variant="secondary">
                        <a :href="withBase(`/variants/${currentComponent}`)">
                          View {{ variantTotal }} variants <ArrowUpRightIcon />
                        </a>
                      </Badge>
                    </div>

                    <!-- Tautan ke dokumentasi primitif di baliknya. Empat puluh
                         empat halaman komponen menyebutkannya di frontmatter, dan
                         sampai sekarang tidak ada yang menggambarnya. -->
                    <div v-if="frontmatter.links" class="flex items-center space-x-2 pt-4">
                      <Badge v-if="frontmatter.links.doc" as-child variant="secondary">
                        <a :href="frontmatter.links.doc" target="_blank" rel="noreferrer">
                          Docs <ArrowUpRightIcon />
                        </a>
                      </Badge>
                      <Badge v-if="frontmatter.links.api" as-child variant="secondary">
                        <a :href="frontmatter.links.api" target="_blank" rel="noreferrer">
                          API Reference <ArrowUpRightIcon />
                        </a>
                      </Badge>
                    </div>
                  </div>

                  <!-- Daftar isi berbentuk menu, untuk lebar yang tidak muat
                       menampung kolom di kanan. -->
                  <DocsToc variant="menu" :class="showSplit ? 'w-fit' : 'w-fit xl:hidden'" />

                  <div role="tablist" aria-label="View" class="kliping-segmented bg-muted flex w-fit items-center p-1">
                    <button
                      v-for="m in modes"
                      :key="m.key"
                      type="button"
                      role="tab"
                      :aria-selected="view === m.key"
                      class="min-h-11 px-3.5 text-sm font-medium sm:min-h-7 sm:text-xs"
                      :class="view === m.key ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'"
                      @click="setView(m.key)"
                    >
                      {{ m.label }}
                    </button>
                  </div>

                  <Content v-show="view === 'page'" class="vp-doc w-full flex-1" />
                  <DocsMarkdownView v-if="view === 'markdown'" :source="markdown" />
                  <div v-if="view === 'code' && code" class="h-[75vh]">
                    <BlockCode :key="code.name" class="size-full" :name="code.name" :folder="code.folder" active />
                  </div>
                </div>

                <!-- Dua kolom sama lebar untuk kartu sebelum/berikutnya. Kartu
                     berikutnya tetap di kolom kanan walau yang sebelumnya tidak ada. -->
                <div class="mx-auto grid w-full max-w-(--reading-width) grid-cols-2 gap-4 px-4 py-6 md:px-0">
                  <DocsPager />
                </div>
              </div>

              <div v-if="!showSplit" class="sticky top-[calc(var(--header-height)+1px)] z-30 ml-auto hidden h-[calc(100svh-var(--header-height)-var(--footer-height))] w-72 flex-col gap-4 overflow-hidden overscroll-none pb-8 xl:flex">
                <div class="h-(--top-spacing) shrink-0" />
                <div class="no-scrollbar overflow-y-auto px-8">
                  <DocsToc />
                  <div class="h-12" />
                </div>
              </div>
            </div>
          </div>
        </ResizablePanel>
        <!-- Pembatas selalu dirender (tersembunyi + nonaktif tanpa split): Reka
             2.10 hanya memasang tombol panahnya bila pembatas sudah ada di DOM
             saat diaktifkan — pembatas yang baru muncul lewat v-if tidak bisa
             digeser dengan keyboard. -->
        <ResizableHandle
          v-show="showSplit"
          id="docs-split-handle"
          :disabled="!showSplit"
          aria-label="Resize side panel"
          class="hover:bg-ring data-[state=drag]:bg-ring"
          @dragging="resizing = $event"
        />
        <template v-if="showSplit && split">
          <ResizablePanel id="docs-side" :order="2" :min-size="25" :default-size="50" class="min-w-0 overflow-visible!">
            <SplitPane :state="split" :dragging="resizing" />
          </ResizablePanel>
        </template>
      </ResizablePanelGroup>
    </SidebarProvider>
    <SplitDown v-if="splitDown && split" :state="split" />
    <!-- Tepi kanan selama menyeret (belum ada split): jatuhkan = grup kanan baru. -->
    <div
      v-if="showEdge"
      data-edge-drop
      class="fixed top-(--header-height) right-0 bottom-0 z-40 flex w-32 items-center justify-center border-l-2 border-dashed transition-colors"
      :class="overEdge ? 'border-primary bg-accent/80' : 'border-border bg-background/80'"
      @dragover.prevent="overEdge = true"
      @dragleave="overEdge = false"
      @drop="onEdgeDrop"
    >
      <span class="text-muted-foreground px-2 text-center text-xs font-medium">Open to the side</span>
    </div>
    <TabSwitcher />
    <ShortcutsDialog />
  </div>
</template>
