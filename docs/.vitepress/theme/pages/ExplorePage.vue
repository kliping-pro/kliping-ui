<script setup lang="ts">
import { BookOpenIcon, BotIcon, CheckIcon, ChevronDownIcon, ChevronUpIcon, PictureInPicture2Icon, SearchIcon, Share2Icon, TerminalIcon, XIcon } from '@lucide/vue'
import { useRouter, withBase } from 'vitepress'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useClipboard } from '@/composables/use-clipboard'
import type { Credit, ExploreCredits } from '../explore-credits.data'
import type { ExploreFilter, ExploreSection } from '../explore-feed'
import { activeIndex, agentPrompt, categoryChips, cleanQuery, exploreQuery, filterFeed, indexOf, isMounted, NO_FILTER, parseExploreQuery } from '../explore-feed'
import ExplorePreview from '../ExplorePreview.vue'
import PopOutWidgets from '../PopOutWidgets.vue'
import { MAIN_WINDOW_NAME, openPopOut } from '../pop-out'
import { CATALOG, installCommand } from '../gallery'
import { convertCommand, packageManager, readChoice } from '../package-manager'
import SaveButton from '../SaveButton.vue'

/**
 * `/explore` — jelajah gaya Reels/TikTok: satu item per layar, pratinjau hidup
 * yang bisa dicoba. KLIPING-ROADMAP-UI.md › UI-6 (6.4: mode fokus).
 *
 * Mode fokus (6.4): tanpa nav dan footer situs — hanya logo. Navigasi diganti
 * **notch** di atas tengah (gaya Dynamic Island): *Resting* = pil kecil, *Closed* =
 * pil melebar sesaat menampilkan status (seksi · kategori · posisi) setiap kali
 * layar atau filter berubah, *dibuka* (klik atau tarik ke bawah) = laci berisi
 * cari, Blocks/Variants, dan kategori sebagai chip filter. Pindah layar lewat
 * tombol ↑↓ (pengganti scrollbar), keyboard, atau gulir/usap di luar pratinjau —
 * pratinjau layar aktif bisa diklik. Membuka docs atau keluar lewat logo
 * didahului dialog (bisa dimatikan).
 *
 * Ringan untuk HP: hanya pratinjau sebelum/sekarang/sesudah yang dipasang
 * (iframe), isi teks dan tombol hanya untuk ±2 layar. Posisi dan filter di URL
 * (`?section=blocks&item=hero-01&category=hero&q=dark`), jadi bisa dibagikan dan
 * "Back to Explore" dari docs kembali ke layar yang sama.
 *
 * `compact`: isi jendela pop-out (`/explore/pop`) — setinggi jendela, tanpa logo,
 * tautan docs terbuka di tab utama (`pop-out.ts`) tanpa dialog.
 */
const props = defineProps<{ compact?: boolean }>()
interface SectionInfo {
  key: ExploreSection
  title: string
  kind: 'block' | 'variant' | 'component'
  /** Lebar jendela maya pratinjau desktop — sama dengan ScaledPreview. */
  desktopWidth: number
}

const SECTIONS: SectionInfo[] = [
  { key: 'blocks', title: 'Blocks', kind: 'block', desktopWidth: 1280 },
  { key: 'variants', title: 'Variants', kind: 'variant', desktopWidth: 900 },
  { key: 'components', title: 'Components', kind: 'component', desktopWidth: 900 },
]

const router = useRouter()
const section = ref<ExploreSection>('blocks')
const filter = ref<ExploreFilter>({ ...NO_FILTER })
const info = computed(() => SECTIONS.find(s => s.key === section.value)!)
const catalog = computed(() => CATALOG[info.value.kind])
const items = computed(() => filterFeed(catalog.value.categories, filter.value, catalog.value.description))
const chips = computed(() => categoryChips(catalog.value.categories))
const filtered = computed(() => !!filter.value.category || !!filter.value.q)
const categoryName = computed(() => chips.value.find(c => c.slug === filter.value.category)?.name ?? '')
/** Layar penutup "That's everything" hanya saat feed tersaring. */
const screens = computed(() => items.value.length + (filtered.value && items.value.length ? 1 : 0))
const active = ref(0)
const feed = ref<HTMLElement>()

const credits = ref<ExploreCredits>({})
const creditOf = (name: string): Credit | undefined => credits.value[`${info.value.kind}:${name}`]

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function scrollToIndex(index: number, smooth = false) {
  const el = feed.value
  if (!el)
    return
  el.scrollTo({ top: index * el.clientHeight, behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' })
}
/** Tombol ↑↓ dan keyboard. */
function go(step: number) {
  const next = Math.min(screens.value - 1, Math.max(0, active.value + step))
  if (next !== active.value)
    scrollToIndex(next, true)
}

let urlTimer = 0
function syncUrl() {
  window.clearTimeout(urlTimer)
  urlTimer = window.setTimeout(() => {
    const name = items.value[Math.min(active.value, items.value.length - 1)] ?? ''
    window.history.replaceState(window.history.state, '', `${withBase(props.compact ? '/explore/pop' : '/explore')}?${exploreQuery(section.value, name, filter.value)}`)
  }, 250)
}

let frame = 0
function onScroll() {
  if (frame)
    return
  frame = requestAnimationFrame(() => {
    frame = 0
    const el = feed.value
    if (!el)
      return
    const next = activeIndex(el.scrollTop, el.clientHeight, screens.value)
    if (next !== active.value) {
      active.value = next
      syncUrl()
    }
  })
}

async function showSection(key: ExploreSection, item = '') {
  section.value = key
  active.value = indexOf(items.value, item)
  await nextTick()
  scrollToIndex(active.value)
  syncUrl()
}

// --- Notch: Resting · Closed (status sesaat) · dibuka (laci) ---------------------
const drawerOpen = ref(false)
const statusShown = ref(false)
let statusTimer = 0
function flashStatus() {
  statusShown.value = true
  window.clearTimeout(statusTimer)
  statusTimer = window.setTimeout(() => (statusShown.value = false), 1800)
}
const notchMode = computed(() => (drawerOpen.value ? 'open' : statusShown.value ? 'closed' : 'resting'))
const position = computed(() => (items.value.length ? `${Math.min(active.value + 1, items.value.length)}/${items.value.length}` : '0'))
const statusLabel = computed(() => [info.value.title, categoryName.value || (filter.value.q ? `“${filter.value.q}”` : 'All')].join(' · '))

const search = ref<HTMLInputElement>()
async function openDrawer() {
  drawerOpen.value = true
  await nextTick()
  search.value?.focus({ preventScroll: true })
}
function closeDrawer() {
  drawerOpen.value = false
}
const toggleDrawer = () => (drawerOpen.value ? closeDrawer() : openDrawer())

// Tarik notch ke bawah = buka; tarik laci ke atas = tutup (seperti laci HP).
let pull: { y: number, done: boolean } | null = null
/** Tarikan yang baru selesai menelan klik sesudahnya (bukan buka/tutup dua kali). */
let pulled = false
function pullStart(event: PointerEvent) {
  pull = { y: event.clientY, done: false }
  pulled = false
  // Gerakan tetap sampai ke sini walau pointer sudah keluar dari notch/pegangan.
  ;(event.currentTarget as Element).setPointerCapture?.(event.pointerId)
}
function pullMove(event: PointerEvent) {
  if (!pull || pull.done)
    return
  const dy = event.clientY - pull.y
  if (dy > 24 && !drawerOpen.value) {
    pull.done = true
    openDrawer()
  }
  else if (dy < -24 && drawerOpen.value) {
    pull.done = true
    closeDrawer()
  }
}
function pullEnd() {
  pulled = !!pull?.done
  pull = null
}
function onNotchClick() {
  if (pulled) {
    pulled = false
    return
  }
  toggleDrawer()
}

// Filter: berubah → kembali ke layar pertama hasilnya, status tampil sesaat.
let typing = 0
const queryInput = ref('')
function onQueryInput(value: string) {
  queryInput.value = value
  window.clearTimeout(typing)
  typing = window.setTimeout(() => setFilter({ q: cleanQuery(value) }), 150)
}
async function setFilter(change: Partial<ExploreFilter>) {
  const current = items.value[active.value] ?? ''
  filter.value = { ...filter.value, ...change }
  if (change.q === undefined)
    queryInput.value = filter.value.q
  // Item yang sedang dilihat tetap di layar bila masih ada di hasil.
  active.value = indexOf(items.value, current)
  await nextTick()
  scrollToIndex(active.value)
  syncUrl()
}
const clearFilter = () => setFilter({ category: '', q: '' })
async function switchSection(key: ExploreSection) {
  filter.value = { ...NO_FILTER }
  queryInput.value = ''
  await showSection(key)
}

watch([active, () => filter.value.category, () => filter.value.q, section], () => {
  if (!drawerOpen.value)
    flashStatus()
})

// --- Dialog sebelum meninggalkan Explore ---------------------------------------------
const CONFIRM_KEY = 'kliping:explore-confirm-leave'
const leave = ref<{ href: string, kind: 'docs' | 'home', name?: string, index?: number } | null>(null)
const dontAsk = ref(false)
/**
 * Tautan keluar diberi kelas `vp-raw` supaya router VitePress (mendengar klik di
 * fase capture, sebelum handler ini) tidak langsung pindah halaman; di sini klik
 * biasa ditahan, lalu dialog — atau langsung pindah bila sudah "Don't ask again".
 */
function askBefore(event: MouseEvent, target: { href: string, kind: 'docs' | 'home', name?: string, index?: number }) {
  // Klik tengah / Ctrl / ⌘ / Shift = tab atau jendela baru: halaman ini tetap.
  if (props.compact || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return
  event.preventDefault()
  let off = false
  try {
    off = window.localStorage.getItem(CONFIRM_KEY) === 'off'
  }
  catch {}
  if (off) {
    router.go(target.href)
    return
  }
  dontAsk.value = false
  leave.value = target
}
function confirmLeave() {
  const target = leave.value
  if (!target)
    return
  if (dontAsk.value) {
    try {
      window.localStorage.setItem(CONFIRM_KEY, 'off')
    }
    catch {}
  }
  leave.value = null
  router.go(target.href)
}

const KEYS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, PageDown: 1, PageUp: -1, j: 1, k: -1 }
function onKey(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (event.altKey || event.ctrlKey || event.metaKey)
    return
  if (event.key === 'Escape' && drawerOpen.value) {
    closeDrawer()
    return
  }
  if (target?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"], #popout-widgets, #explore-drawer'))
    return
  if (event.key === '/') {
    event.preventDefault()
    openDrawer()
    return
  }
  const step = KEYS[event.key]
  if (!step)
    return
  event.preventDefault()
  go(step)
}

onMounted(async () => {
  readChoice()
  flashStatus()
  const query = parseExploreQuery(window.location.search)
  filter.value = { category: query.category, q: query.q }
  queryInput.value = query.q
  await showSection(query.section, query.item)
  window.addEventListener('keydown', onKey)
  import('../explore-credits.data').then((module) => {
    credits.value = module.data
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.clearTimeout(urlTimer)
  window.clearTimeout(statusTimer)
  window.clearTimeout(typing)
  cancelAnimationFrame(frame)
})

const command = (name: string) => convertCommand(installCommand(info.value.kind, name), packageManager.value)
const docsPath = (name: string) => catalog.value.docsPage(name)
const docsHref = (name: string) => `${withBase(docsPath(name))}?from=explore&${exploreQuery(section.value, name, filter.value)}`

/** Pop-out: jendela mengambang berisi feed yang sama, mulai dari layar ini. */
function popOut() {
  const name = items.value[active.value] ?? ''
  openPopOut(window, `${withBase('/explore/pop')}?${exploreQuery(section.value, name, filter.value)}`, 'Kliping Discover')
}

const { copy, copied } = useClipboard({ copiedDuring: 1600 })
const copiedKey = ref('')
function copyFor(key: string, text: string) {
  copiedKey.value = key
  copy(text)
}
const isCopied = (key: string) => copied.value && copiedKey.value === key

const copyCommand = (name: string) => copyFor(`${name}:command`, command(name))
const copyPrompt = (name: string) => copyFor(`${name}:prompt`, agentPrompt(info.value.kind, name, `https://kliping.pro${docsPath(name)}`, command(name)))
const share = (name: string) => copyFor(`${name}:share`, `${window.location.origin}${withBase('/explore')}?${exploreQuery(section.value, name)}`)

/** Isi teks & tombol hanya untuk layar dekat — sisanya kotak kosong setinggi layar. */
const near = (index: number) => Math.abs(index - active.value) <= 2
const status = computed(() => {
  const key = copiedKey.value
  if (!copied.value || !key)
    return ''
  return key.endsWith(':command') ? 'Install command copied' : key.endsWith(':prompt') ? 'Agent prompt copied' : 'Link copied'
})
const leaveName = computed(() => leave.value?.name ?? '')
const ACTION = 'size-11 shadow-none'
</script>

<template>
  <div class="bg-background text-foreground relative flex h-svh flex-col overflow-hidden">
    <!-- Bilah atas mode fokus: logo, notch, (desktop) Pop out. Tanpa nav situs. -->
    <header class="relative z-30 flex h-14 shrink-0 items-center gap-3 px-4">
      <a
        v-if="!props.compact"
        :href="withBase('/')"
        class="vp-raw flex items-center gap-2 font-semibold tracking-tight no-underline"
        aria-label="kliping.pro home"
        @click="askBefore($event, { href: withBase('/'), kind: 'home' })"
      >
        <img :src="withBase('/favicon.svg')" alt="" class="size-7">
        <span class="hidden lg:inline">kliping.pro</span>
      </a>
      <span class="flex-1" />
      <PopOutWidgets v-if="props.compact" />
      <Button
        v-else
        variant="outline"
        size="sm"
        class="hidden gap-1.5 shadow-none md:inline-flex"
        title="Open the feed in a floating window above your editor"
        @click="popOut"
      >
        <PictureInPicture2Icon />
        Pop out
      </Button>

      <!-- Notch (Dynamic Island): klik atau tarik ke bawah untuk cari & filter. -->
      <button
        type="button"
        data-notch
        :data-mode="notchMode"
        :aria-controls="drawerOpen ? 'explore-drawer' : undefined"
        :aria-expanded="drawerOpen"
        class="bg-foreground text-background focus-visible:ring-ring absolute top-2 left-1/2 flex h-10 -translate-x-1/2 touch-none items-center gap-2 overflow-hidden rounded-full px-3 whitespace-nowrap shadow-md outline-none select-none focus-visible:ring-2 focus-visible:ring-offset-2 motion-safe:transition-[max-width,padding] motion-safe:duration-300"
        :class="notchMode === 'resting' ? 'max-w-16 justify-center' : 'max-w-[min(26rem,calc(100vw-7rem))]'"
        @pointerdown="pullStart"
        @pointermove="pullMove"
        @pointerup="pullEnd"
        @pointercancel="pullEnd"
        @click="onNotchClick"
      >
        <SearchIcon class="size-4 shrink-0" />
        <!-- Nama aksesibel = teks yang terlihat, diawali keterangan untuk pembaca layar. -->
        <span class="sr-only">Search and filter: </span>
        <template v-if="notchMode === 'resting'">
          <span class="sr-only" data-notch-status>{{ statusLabel }}, {{ position }}</span>
          <span class="bg-background/60 h-1 w-4 rounded-full" aria-hidden="true" />
        </template>
        <template v-else>
          <span class="min-w-0 truncate text-sm font-medium" data-notch-status>{{ statusLabel }}</span>
          <span class="sr-only">, </span>
          <span class="shrink-0 font-mono text-xs tabular-nums opacity-70" data-notch-position>{{ position }}</span>
          <ChevronUpIcon v-if="notchMode === 'open'" class="size-4 shrink-0" />
          <ChevronDownIcon v-else class="size-4 shrink-0 opacity-70" />
        </template>
      </button>
    </header>

    <!-- Laci (notch dibuka): cari, seksi, kategori sebagai chip filter. -->
    <div v-if="drawerOpen" class="fixed inset-0 z-30" aria-hidden="true" @click="closeDrawer" />
    <Transition
      enter-active-class="motion-safe:transition motion-safe:duration-200"
      enter-from-class="-translate-y-2 opacity-0"
      leave-active-class="motion-safe:transition motion-safe:duration-150"
      leave-to-class="-translate-y-2 opacity-0"
    >
      <section
        v-if="drawerOpen"
        id="explore-drawer"
        aria-label="Search and filter"
        class="bg-popover text-popover-foreground absolute top-14 left-1/2 z-40 flex max-h-[calc(100svh-5rem)] w-[min(36rem,calc(100vw-1.5rem))] -translate-x-1/2 flex-col gap-3 rounded-lg border p-3 shadow-md"
      >
        <label class="relative block">
          <SearchIcon class="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <input
            ref="search"
            type="search"
            :value="queryInput"
            :placeholder="`Search ${info.title.toLowerCase()}…`"
            :aria-label="`Search ${info.title.toLowerCase()}`"
            maxlength="60"
            class="border-input bg-background focus-visible:ring-ring h-11 w-full rounded-md border pr-3 pl-9 text-base outline-none focus-visible:ring-2 sm:h-10 sm:text-sm"
            @input="onQueryInput(($event.target as HTMLInputElement).value)"
            @keydown.enter="closeDrawer"
          >
        </label>
        <div class="flex items-center gap-2">
          <div role="tablist" aria-label="Discover section" class="kliping-segmented flex items-center gap-0.5 border p-0.5">
            <button
              v-for="s in SECTIONS"
              :key="s.key"
              type="button"
              role="tab"
              :aria-selected="section === s.key"
              class="min-h-9 px-3 text-sm"
              :class="section === s.key ? 'bg-pill text-foreground font-medium' : 'text-muted-foreground hover:text-foreground'"
              @click="switchSection(s.key)"
            >
              {{ s.title }}
            </button>
          </div>
          <p class="text-muted-foreground ml-auto text-xs tabular-nums" aria-live="polite">
            {{ items.length }} {{ items.length === 1 ? 'result' : 'results' }}
          </p>
        </div>
        <div role="group" aria-label="Categories" class="scrollbar-none -mx-1 flex min-h-0 flex-wrap gap-1.5 overflow-y-auto px-1 py-0.5">
          <button
            type="button"
            :aria-pressed="!filter.category"
            class="focus-visible:ring-ring h-8 rounded-md border px-3 text-xs outline-none focus-visible:ring-2"
            :class="!filter.category ? 'bg-pill border-transparent font-medium' : 'text-muted-foreground hover:text-foreground'"
            @click="setFilter({ category: '' })"
          >
            All
          </button>
          <button
            v-for="c in chips"
            :key="c.slug"
            type="button"
            :aria-pressed="filter.category === c.slug"
            class="focus-visible:ring-ring h-8 rounded-md border px-3 text-xs outline-none focus-visible:ring-2"
            :class="filter.category === c.slug ? 'bg-pill border-transparent font-medium' : 'text-muted-foreground hover:text-foreground'"
            @click="setFilter({ category: filter.category === c.slug ? '' : c.slug })"
          >
            {{ c.name }} <span class="opacity-60">{{ c.count }}</span>
          </button>
        </div>
        <div class="flex items-center gap-2 border-t pt-3">
          <Button v-if="filtered" variant="ghost" size="sm" class="gap-1.5" @click="clearFilter">
            <XIcon />
            Clear filters
          </Button>
          <p class="text-muted-foreground hidden text-xs sm:block">
            <kbd class="bg-muted rounded border px-1 font-mono">/</kbd> search · <kbd class="bg-muted rounded border px-1 font-mono">Esc</kbd> close
          </p>
          <Button size="sm" class="ml-auto" @click="closeDrawer">
            Done
          </Button>
        </div>
        <!-- Pegangan: tarik ke atas untuk menutup laci. -->
        <div
          data-drawer-handle
          aria-hidden="true"
          class="-mb-2 flex h-5 cursor-grab touch-none items-center justify-center"
          @pointerdown="pullStart"
          @pointermove="pullMove"
          @pointerup="pullEnd"
          @pointercancel="pullEnd"
        >
          <span class="bg-muted-foreground/30 h-1.5 w-10 rounded-full" />
        </div>
      </section>
    </Transition>

    <!-- Feed: snap per layar, tanpa scrollbar (diganti tombol ↑↓). -->
    <div
      ref="feed"
      role="feed"
      :aria-label="`Explore ${info.title}`"
      class="scrollbar-none flex-1 snap-y snap-mandatory overflow-y-auto overscroll-contain"
      @scroll.passive="onScroll"
    >
      <!-- Tidak ada hasil -->
      <div v-if="!items.length" class="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
        <p class="text-lg font-semibold">
          No {{ info.title.toLowerCase() }} match
        </p>
        <p class="text-muted-foreground text-sm">
          {{ categoryName ? `Nothing in ${categoryName}` : 'Nothing' }}{{ filter.q ? ` for “${filter.q}”` : '' }}.
        </p>
        <Button variant="outline" class="shadow-none" @click="clearFilter">
          Clear filters
        </Button>
      </div>

      <article
        v-for="(name, index) in items"
        :key="`${section}:${name}`"
        :aria-posinset="index + 1"
        :aria-setsize="items.length"
        :aria-label="`${name}, ${index + 1} of ${items.length}`"
        class="h-full snap-start snap-always"
      >
        <div v-if="near(index)" class="mx-auto flex h-full max-w-7xl flex-col gap-3 px-3 pb-3 sm:px-4 md:pr-20">
          <div class="flex min-h-0 flex-1 gap-2 sm:gap-3">
            <div class="kliping-card min-h-0 min-w-0 flex-1 overflow-hidden rounded-lg border">
              <ExplorePreview
                v-if="isMounted(index, active)"
                :src="catalog.canvas(name)"
                :title="`Preview of ${name}`"
                :desktop-width="info.desktopWidth"
                :interactive="index === active"
              />
            </div>
            <!-- Aksi gaya TikTok: kolom di kanan pratinjau. -->
            <div class="flex shrink-0 flex-col items-center justify-end gap-2 md:justify-center">
              <SaveButton :name="name" size="icon-sm" class="size-11" />
              <Button variant="outline" size="icon-sm" :class="ACTION" :aria-label="`Copy install command for ${name}`" :title="command(name)" @click="copyCommand(name)">
                <CheckIcon v-if="isCopied(`${name}:command`)" />
                <TerminalIcon v-else />
              </Button>
              <Button variant="outline" size="icon-sm" :class="ACTION" :aria-label="`Copy a prompt for your AI agent to add ${name}`" title="Copy prompt for your agent" @click="copyPrompt(name)">
                <CheckIcon v-if="isCopied(`${name}:prompt`)" />
                <BotIcon v-else />
              </Button>
              <Button as-child variant="outline" size="icon-sm" :class="ACTION">
                <a
                  :class="!props.compact && 'vp-raw'"
                  :href="docsHref(name)"
                  :target="props.compact ? MAIN_WINDOW_NAME : undefined"
                  :aria-label="`Open the docs for ${name}`"
                  title="Open docs"
                  @click="askBefore($event, { href: docsHref(name), kind: 'docs', name, index })"
                >
                  <BookOpenIcon />
                </a>
              </Button>
              <Button variant="outline" size="icon-sm" :class="ACTION" :aria-label="`Copy a link to ${name}`" title="Share" @click="share(name)">
                <CheckIcon v-if="isCopied(`${name}:share`)" />
                <Share2Icon v-else />
              </Button>
              <!-- HP & tablet: ↑↓ di kolom aksi (desktop: di tepi kanan layar). -->
              <div class="mt-1 flex flex-col gap-2 border-t pt-3 md:hidden">
                <Button variant="ghost" size="icon-sm" class="bg-muted size-11" aria-label="Previous item" :disabled="active === 0" @click="go(-1)">
                  <ChevronUpIcon />
                </Button>
                <Button variant="ghost" size="icon-sm" class="bg-muted size-11" aria-label="Next item" :disabled="active >= screens - 1" @click="go(1)">
                  <ChevronDownIcon />
                </Button>
              </div>
            </div>
          </div>
          <div class="flex min-w-0 flex-col gap-1 pr-14 md:pr-0">
            <p class="flex min-w-0 items-baseline gap-2">
              <span class="font-mono text-sm font-semibold">{{ name }}</span>
              <span class="text-muted-foreground truncate text-xs">{{ catalog.categoryOf(name)?.name }}</span>
            </p>
            <p class="text-muted-foreground line-clamp-2 text-sm">
              {{ catalog.description(name) }}
            </p>
            <p v-if="creditOf(name)" class="text-muted-foreground text-xs">
              Based on
              <a :href="creditOf(name)!.url" target="_blank" rel="noreferrer" class="underline underline-offset-4">{{ creditOf(name)!.name }} ↗</a>
              · <a :href="withBase('/credits')" class="vp-raw underline underline-offset-4" @click="askBefore($event, { href: withBase('/credits'), kind: 'home' })">Credits</a>
            </p>
          </div>
        </div>
      </article>

      <!-- Layar penutup saat feed tersaring. -->
      <article v-if="filtered && items.length" aria-label="End of results" class="flex h-full snap-start snap-always flex-col items-center justify-center gap-3 px-6 text-center">
        <p class="text-lg font-semibold">
          That's all {{ items.length }} {{ info.title.toLowerCase() }}{{ categoryName ? ` in ${categoryName}` : '' }}{{ filter.q ? ` for “${filter.q}”` : '' }}
        </p>
        <div class="flex gap-2">
          <Button variant="outline" class="shadow-none" @click="openDrawer">
            Change filter
          </Button>
          <Button @click="clearFilter">
            Browse all {{ info.title.toLowerCase() }}
          </Button>
        </div>
      </article>
    </div>

    <!-- Desktop: ↑↓ di tepi kanan, gaya TikTok. -->
    <div class="absolute top-1/2 right-4 z-20 hidden -translate-y-1/2 flex-col gap-2 md:flex">
      <Button variant="ghost" size="icon" class="bg-muted hover:bg-pill size-11 rounded-md" aria-label="Previous item" title="Previous (↑ or K)" :disabled="active === 0" @click="go(-1)">
        <ChevronUpIcon />
      </Button>
      <Button variant="ghost" size="icon" class="bg-muted hover:bg-pill size-11 rounded-md" aria-label="Next item" title="Next (↓ or J)" :disabled="active >= screens - 1" @click="go(1)">
        <ChevronDownIcon />
      </Button>
    </div>

    <!-- Sebelum meninggalkan Explore: apa yang dibuka, dari mana. -->
    <Dialog :open="!!leave" @update:open="(open) => !open && (leave = null)">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{{ leave?.kind === 'docs' ? `Open the docs for ${leaveName}?` : 'Leave Explore?' }}</DialogTitle>
          <DialogDescription>
            {{ leave?.kind === 'docs' ? 'You leave the feed for the docs page. Back to Discover brings you to this same screen.' : 'Your place in the feed stays in the link — come back any time.' }}
          </DialogDescription>
        </DialogHeader>
        <dl v-if="leave?.kind === 'docs'" class="bg-muted/50 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-lg border p-3 text-sm">
          <dt class="text-muted-foreground">
            Section
          </dt>
          <dd>{{ info.title }}</dd>
          <dt class="text-muted-foreground">
            Category
          </dt>
          <dd>{{ catalog.categoryOf(leaveName)?.name ?? '—' }}</dd>
          <dt class="text-muted-foreground">
            Position
          </dt>
          <dd class="tabular-nums">
            {{ (leave?.index ?? 0) + 1 }} of {{ items.length }}
          </dd>
          <dt class="text-muted-foreground">
            Name
          </dt>
          <dd class="font-mono">
            {{ leaveName }}
          </dd>
        </dl>
        <label class="flex items-center gap-2 text-sm">
          <input v-model="dontAsk" type="checkbox" class="accent-primary size-4">
          Don't ask again
        </label>
        <DialogFooter class="gap-2">
          <Button variant="outline" class="shadow-none" @click="leave = null">
            Stay
          </Button>
          <Button @click="confirmLeave">
            {{ leave?.kind === 'docs' ? 'Open docs' : 'Leave' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <p class="sr-only" role="status">
      {{ status }}
    </p>
  </div>
</template>
