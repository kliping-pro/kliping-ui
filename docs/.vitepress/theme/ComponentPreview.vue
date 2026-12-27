<script setup lang="ts">
import type { Component } from 'vue'
import { BotIcon, ChevronDownIcon, CodeIcon, EyeIcon, FileTextIcon, LinkIcon, MonitorIcon, SlidersHorizontalIcon, SmartphoneIcon, TabletIcon } from '@lucide/vue'
import { useRoute, withBase } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import hookGallery from '@/registry/hook-gallery.json'
import { klipingAdd } from '../kliping-command.mjs'
import { docsAgentPrompt, docsItemOf } from './chrome/agent-prompt'
import { copy, copyLink, copyMarkdown } from './chrome/page-actions'
import ComponentCustomize from './customize/ComponentCustomize.vue'
import { CUSTOMIZE } from './customize/config'
import { data as customizeData } from './customize/customize.data'
import { useSaved } from './saved'

const props = defineProps<{
  name: string
  class?: string
  previewClass?: string
  align?: 'start' | 'center' | 'end'
  /**
   * `"none"` mematikan penyisipan kode sumber demonya saat build.
   *
   * Dibaca aturan markdown di `config.ts`, dan dideklarasikan di sini supaya
   * atributnya tidak lolos ke DOM sebagai `code="none"` pada halaman yang
   * kebetulan tidak lewat aturan itu.
   */
  code?: string
}>()

/**
 * Markdown merujuk contoh lewat namanya saja, jadi pemetaan nama ke komponen
 * disusun dari isi folder, bukan dari daftar impor yang harus ditulis manual.
 *
 * Diambil eager supaya isinya ikut ter-render saat build: kalau dimuat malas,
 * halaman statisnya keluar kosong dan contohnya baru muncul setelah JavaScript
 * jalan di peramban.
 */
function mapModules(modules: Record<string, any>, name: (path: string) => string) {
  return Object.fromEntries(
    Object.entries(modules).map(([path, m]) => [name(path), m.default as Component]),
  )
}

const chartModules = import.meta.glob('@/charts/*.vue', { eager: true })

const examples: Record<string, Component> = {
  ...mapModules(
    import.meta.glob('@/demo/*.vue', { eager: true }),
    j => j.split('/').pop()!.replace(/\.vue$/, ''),
  ),
  ...mapModules(chartModules, j => j.split('/').pop()!.replace(/\.vue$/, '')),
}

/**
 * Grafik hanya digambar di peramban.
 *
 * Unovis menentukan ukuran gambarnya dari elemen yang menampungnya. Di server
 * tidak ada elemen yang bisa diukur, jadi yang keluar SVG berukuran bawaan —
 * lalu di peramban diukur ulang dan digambar dengan ukuran yang berbeda. Vue
 * membaca selisih itu sebagai hidrasi yang tidak cocok, membuang hasil render
 * server di bagian itu, dan menggambar ulang.
 *
 * Dibungkus `<ClientOnly>`, tidak ada yang perlu dicocokkan. Yang hilang dari
 * halaman statisnya cuma gambar grafiknya; judul, keterangan, dan kodenya tetap
 * ada di HTML.
 */
const chartNames = new Set(Object.keys(chartModules).map(j => j.split('/').pop()!.replace(/\.vue$/, '')))

// Sebagian contoh grafik tinggal di folder demo, bukan folder chart — yang
// dipakai halaman komponen Chart untuk menjelaskan bagian-bagiannya. Namanya
// yang menandai, karena itu satu-satunya yang membedakannya di sana.
function isChart(name: string) {
  return chartNames.has(name) || name.startsWith('Chart')
}

/**
 * Demo composable juga digambar di peramban saja: yang diperagakannya API
 * peramban — waktu, media query, judul tab, papan klip — dan nilai yang
 * dihitung server untuknya pasti berbeda, jadi hidrasinya selalu berselisih.
 */
const hookDemos = new Set(Object.values(hookGallery.demo))
const clientOnly = (name: string) => isChart(name) || hookDemos.has(name)

/**
 * Nama block, dikenali dari folder yang punya `page.vue`.
 *
 * Block tidak dirender langsung di dalam halaman. Sebuah block adalah halaman
 * utuh, dan sebagiannya — sidebar, misalnya — memakai posisi `fixed`, yang lolos
 * dari `overflow-hidden` mana pun. Dirender inline, sidebar demo di halaman
 * Sidebar keluar dari kotak pratinjaunya dan menimpa sidebar dokumentasi.
 *
 * Jadi block dibingkai iframe ke halaman kanvasnya sendiri — cara yang sama
 * dengan yang dipakai galeri block, dan sama dengan yang dilakukan upstream.
 */
const blockNames = new Set(
  Object.keys(import.meta.glob('@/blocks/*/page.vue')).map(j => j.split('/').slice(-2)[0]),
)

const isBlock = computed(() => blockNames.has(props.name))
const component = computed(() => examples[props.name])

/**
 * Block dibingkai pada lebar desktop lalu diperkecil, bukan dipaskan ke lebar
 * kolom dokumentasi.
 *
 * Bukan cuma soal tampilan. Sidebar membaca lebar layar lewat media query: di
 * iframe selebar kolom teks ia menganggap dirinya di ponsel, sementara render
 * di server tidak — dan hidrasinya jadi tidak cocok. Diberi lebar desktop,
 * keduanya sepakat.
 */
const WIDTH = 1440
const HEIGHT = 900

const container = ref<HTMLElement>()
const scale = ref(0.45)
let observer: ResizeObserver | undefined

function measure() {
  const width = container.value?.clientWidth
  if (width)
    scale.value = width / WIDTH
}

onMounted(() => {
  if (!isBlock.value)
    return
  measure()
  observer = new ResizeObserver(measure)
  if (container.value)
    observer.observe(container.value)
})

onBeforeUnmount(() => observer?.disconnect())

const alignClass = computed(() => ({
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
}[props.align ?? 'center']))

/**
 * Kode sumbernya diambil dari `/code/<name>.html`, bukan disisipkan ke halaman.
 *
 * Bentuknya tidak berubah: pratinjau dan kode sama-sama tampil, kodenya dipotong
 * pendek lalu dipudarkan, dan tombol membukanya penuh. Yang berubah dari mana
 * markupnya datang.
 *
 * Dulu disisipkan saat build sebagai isi slot. Itu yang membuat `docs:build`
 * kehabisan memori: satu demo yang disorot ± 50 KB HTML penuh `<span>`, dan
 * halaman yang memuat sebelas demo menghasilkan chunk 591 KB yang ditahan Rollup
 * sampai build selesai — dua kali, karena VitePress memancarkan varian `.lean`
 * dan isi statis di dalam slot komponen tidak bisa dibuangnya dari sana.
 *
 * Diambil saat terpasang, bukan saat tombolnya ditekan, supaya potongan
 * teasernya tetap terlihat seperti sebelumnya.
 */
const html = ref('')
const failed = ref(false)

const hasCode = computed(() => props.code !== 'none')

onMounted(async () => {
  first.value = root.value === document.querySelector('main [data-slot="component-preview"]')
  if (!hasCode.value)
    return

  try {
    const response = await fetch(withBase(`/code/${props.name}.html`))
    if (!response.ok)
      throw new Error(String(response.status))
    html.value = await response.text()
  }
  catch {
    // Kodenya tidak ada atau gagal diambil. Pratinjaunya tetap tampil — yang
    // hilang cuma bagian kodenya, dan itu jauh lebih baik daripada halaman yang
    // ikut kosong karena satu berkas tidak ketemu.
    failed.value = true
  }
})

/**
 * Bilah pratinjau (UI-11.10): Preview · Code (· Customize) di kiri; lebar
 * pratinjau, Share, dan Copy for AI di kanan. Customize hanya di pratinjau
 * pertama halaman komponen yang terdaftar di `customize/config.ts`.
 */
const root = ref<HTMLElement>()
const first = ref(false)
const view = ref<'preview' | 'code' | 'customize'>('preview')
const showCode = computed(() => hasCode.value && !!html.value && !failed.value)

const route = useRoute()
const pageComponent = computed(() => route.path.match(/^\/components\/([\w-]+?)(?:\.html)?$/)?.[1])
const canCustomize = computed(() => first.value && !!pageComponent.value && !!CUSTOMIZE[pageComponent.value] && !!customizeData[pageComponent.value]?.length)

const WIDTHS = [
  { id: 'desktop', label: 'Desktop width', icon: MonitorIcon, max: '' },
  { id: 'tablet', label: 'Tablet width (768px)', icon: TabletIcon, max: 'max-w-[768px]' },
  { id: 'phone', label: 'Phone width (390px)', icon: SmartphoneIcon, max: 'max-w-[390px]' },
] as const
const width = ref<typeof WIDTHS[number]['id']>('desktop')
const widthClass = computed(() => WIDTHS.find(w => w.id === width.value)!.max)

/** Tautan ke bagian tempat contoh ini berada: judul terdekat di atasnya. */
function share() {
  let el: Element | null = root.value ?? null
  let anchor = ''
  while (el && !anchor) {
    let prev = el.previousElementSibling
    while (prev && !anchor) {
      if (/^H[23]$/.test(prev.tagName) && prev.id)
        anchor = prev.id
      prev = prev.previousElementSibling
    }
    el = el.parentElement
  }
  copyLink(`${route.path}${anchor ? `#${anchor}` : ''}`)
}

const codeText = () => {
  const doc = new DOMParser().parseFromString(html.value, 'text/html')
  return (doc.querySelector('pre')?.textContent ?? doc.body.textContent ?? '').trim()
}
const saved = useSaved()
const item = computed(() => docsItemOf(route.path, saved.pageOf))
const copyPrompt = () => item.value && copy(docsAgentPrompt(item.value, 'https://kliping.pro', klipingAdd(item.value.name)), 'Prompt copied')

const tab = 'text-muted-foreground hover:text-foreground flex h-7 items-center gap-1.5 border border-transparent px-2.5 text-xs font-medium aria-pressed:bg-pill aria-pressed:text-foreground pointer-coarse:h-9'
const tool = 'text-muted-foreground hover:bg-pill hover:text-foreground aria-pressed:bg-pill aria-pressed:text-foreground flex size-7 items-center justify-center rounded-md pointer-coarse:size-9'
</script>

<template>
  <div
    ref="root"
    data-slot="component-preview"
    :class="cn(
      'kliping-preview group relative mt-4 mb-12 flex flex-col overflow-hidden rounded-lg border',
      props.class,
    )"
  >
    <div data-preview-toolbar class="flex items-center justify-between gap-2 border-b px-2 py-1.5">
      <div role="group" aria-label="View" class="kliping-segmented flex items-center">
        <button type="button" :class="tab" :aria-pressed="view === 'preview'" @click="view = 'preview'">
          <EyeIcon class="size-3.5" aria-hidden="true" />
          Preview
        </button>
        <button v-if="showCode" type="button" :class="tab" :aria-pressed="view === 'code'" @click="view = 'code'">
          <CodeIcon class="size-3.5" aria-hidden="true" />
          Code
        </button>
        <button v-if="canCustomize" type="button" :class="tab" :aria-pressed="view === 'customize'" @click="view = 'customize'">
          <SlidersHorizontalIcon class="size-3.5" aria-hidden="true" />
          Customize
        </button>
      </div>
      <div class="flex items-center gap-1">
        <div v-if="!isBlock && view === 'preview'" role="group" aria-label="Preview width" class="hidden items-center gap-0.5 md:flex">
          <button v-for="w in WIDTHS" :key="w.id" type="button" :class="tool" :aria-pressed="width === w.id" :aria-label="w.label" :title="w.label" @click="width = w.id">
            <component :is="w.icon" class="size-4" aria-hidden="true" />
          </button>
        </div>
        <button type="button" :class="tool" aria-label="Copy link to this example" title="Copy link to this example" @click="share">
          <LinkIcon class="size-4" aria-hidden="true" />
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button size="sm" variant="ghost" class="hover:bg-pill h-7 gap-1 rounded-md px-2.5 text-xs pointer-coarse:h-9">
              <BotIcon />
              Copy for AI
              <ChevronDownIcon class="size-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-56">
            <DropdownMenuItem v-if="showCode" @select="copy(codeText(), 'Code copied')">
              <CodeIcon />
              Copy this example
            </DropdownMenuItem>
            <DropdownMenuItem v-if="item" @select="copyPrompt">
              <BotIcon />
              Copy prompt for agent
            </DropdownMenuItem>
            <DropdownMenuItem @select="copyMarkdown(route.path)">
              <FileTextIcon />
              Copy page as Markdown
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>

    <ComponentCustomize v-if="view === 'customize' && pageComponent" :name="pageComponent" />

    <div v-show="view === 'preview'" class="w-full">
      <div
        v-if="isBlock"
        ref="container"
        class="relative w-full overflow-hidden"
        :style="{ height: `${HEIGHT * scale}px` }"
      >
        <iframe
          :src="withBase(`/view/${name}`)"
          :title="name"
          loading="lazy"
          :width="WIDTH"
          :height="HEIGHT"
          class="absolute top-0 left-0 origin-top-left border-0"
          :style="{ transform: `scale(${scale})` }"
        />
      </div>
      <!-- Kelas `preview` bukan hiasan: halaman markdown mengatur kotak ini
           dari luar lewat selektor seperti `[&_.preview]:p-4` dan
           `**:[.preview]:min-h-[400px]`, persis seperti di hulu. Tanpa kelas
           itu, semua pengaturan tersebut diam-diam tidak kena sasaran.

           Tinggi minimum, bukan tinggi tetap — dan ini memang berbeda dari
           hulu. Di sana kotaknya `h-72`: 288 piksel dikurangi padding 40 atas
           dan bawah, jadi hanya 208 piksel yang tersisa untuk isinya. Demo yang
           lebih tinggi dari itu — kartu login, kalender, tabel — terpotong rata
           di atas dan di bawah sekaligus, karena isinya dipusatkan. Menyalin
           perilaku itu berarti menyalin contoh yang tidak bisa dilihat utuh.
           Dengan `min-h-72`, demo pendek tetap mendapat kotak selega hulu dan
           demo tinggi tumbuh mengikuti isinya. -->
      <div
        v-else
        data-slot="preview"
        :data-width="width"
        :class="cn(
          'preview relative mx-auto flex min-h-72 w-full justify-center p-10 transition-[max-width] duration-300 motion-reduce:transition-none',
          width !== 'desktop' && 'border-x',
          widthClass,
          alignClass,
          previewClass,
        )"
      >
        <ClientOnly v-if="component && clientOnly(name)">
          <component :is="component" />
        </ClientOnly>
        <component :is="component" v-else-if="component" />
        <p v-else class="text-muted-foreground self-center text-sm">
          Demo <code>{{ name }}</code> is not available yet.
        </p>
      </div>
    </div>

    <div v-if="showCode" v-show="view === 'code'" class="kliping-preview-code relative max-h-[32rem] overflow-auto">
      <div class="vp-doc" v-html="html" />
    </div>
  </div>
</template>
