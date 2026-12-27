<script setup lang="ts">
import { Content, useData } from 'vitepress'
import { ConfigProvider, TooltipProvider } from 'reka-ui'
import { computed, onBeforeUnmount, onMounted } from 'vue'
import 'vue-sonner/style.css'
import { Toaster } from '@/components/ui/sonner'
import BottomBar from './chrome/BottomBar.vue'
import DocsShell from './chrome/DocsShell.vue'
import LeaveSiteDialog from './chrome/LeaveSiteDialog.vue'
import SiteFooter from './chrome/SiteFooter.vue'
import SiteHeader from './chrome/SiteHeader.vue'
import BuilderNav from './pages/BuilderNav.vue'
import { applyMyTheme, MY_THEME_KEY, readMyTheme } from './my-theme'

/**
 * Kerangka situs Kliping.
 *
 * Tidak lagi membungkus `DefaultTheme.Layout`: header, sidebar, daftar isi, dan
 * footer digambar komponen Kliping sendiri. Yang tetap dipakai dari VitePress
 * adalah bagian yang memang tidak ada urusannya dengan tampilan — pipeline
 * markdown, router, build statis, indeks pencarian, dan penyimpan pilihan mode
 * gelap.
 *
 * Tooltip, dan beberapa komponen lain yang ikut memakainya, mengandalkan
 * provider yang dipasang sekali di akar aplikasi. Begitu pula `Toaster`:
 * demo yang memanggil `toast()` (Sonner, form, Questionnaire, …) baru tampak
 * bila wadahnya ada di halaman.
 */
const { frontmatter, isDark } = useData()

/** Umur toast situs — `kliping-fuse` di bawah memakai angka yang sama (4000ms). */
const TOAST_DURATION_MS = 4000

// `layout: false` dipakai halaman kanvas block: block adalah halaman utuh, dan
// yang ingin dilihat pembaca di sana memang cuma block-nya, tanpa kerangka apa
// pun di sekelilingnya.
const bare = computed(() => frontmatter.value.layout === false)

// `layout: page` untuk halaman yang menggambar isinya sendiri selebar layar —
// beranda sekarang, halaman lepas seperti /blocks dan /charts nanti.
const fullPage = computed(() => frontmatter.value.layout === 'page')

// "Tema saya" yang diganti di jendela lain (atau di halaman induk iframe kanvas)
// langsung berlaku di sini juga (UI-10.9).
function onStorage(e: StorageEvent) {
  if (e.key === MY_THEME_KEY)
    applyMyTheme(readMyTheme(e.newValue))
}
onMounted(() => window.addEventListener('storage', onStorage))
onBeforeUnmount(() => window.removeEventListener('storage', onStorage))
</script>

<template>
  <ConfigProvider>
    <TooltipProvider>
      <Content v-if="bare" />

      <div
        v-else
        class="group/body bg-background relative z-10 flex min-h-svh flex-col overscroll-none antialiased [--footer-height:calc(var(--spacing)*14)] [--header-height:calc(var(--spacing)*14)] lg:[--header-height:calc(var(--spacing)*16)] xl:[--footer-height:calc(var(--spacing)*24)] [--bottom-bar-height:calc(3.5rem+env(safe-area-inset-bottom))] lg:[--bottom-bar-height:0px] pb-(--bottom-bar-height)"
        :class="frontmatter.tool && '[--header-height:calc(var(--spacing)*12)] lg:[--header-height:calc(var(--spacing)*12)]'"
      >
        <!-- Typeset dan Color: bilah alat yang sama dengan Builder (UI-11.5). -->
        <BuilderNav v-if="frontmatter.tool" :current="frontmatter.tool" class="bg-background sticky top-0 z-50" />
        <SiteHeader v-else :workspace="!fullPage" />

        <main class="flex min-h-0 flex-1 flex-col">
          <Content v-if="fullPage" />
          <DocsShell v-else />
        </main>

        <SiteFooter />
        <BottomBar />
      </div>

      <!-- Kanvas block (`layout: false`) tidak: tautan di dalam pratinjau hanya contoh. -->
      <LeaveSiteDialog v-if="!bare" />

      <!-- Di HP toast naik di atas bilah bawah (UI-10.1). -->
      <!-- swipe-toast (UI-11.8, specs/swipe-toast.md): geser ke bawah untuk menutup,
           sumbu tipis di tepi bawah menunjukkan sisa waktunya. -->
      <Toaster :theme="isDark ? 'dark' : 'light'" :duration="TOAST_DURATION_MS" :swipe-directions="['bottom']" :mobile-offset="{ bottom: bare ? '16px' : 'calc(4.5rem + env(safe-area-inset-bottom))' }" />
    </TooltipProvider>
  </ConfigProvider>
</template>

<style>
/* swipe-toast: sumbu digambar sebagai latar (Sonner sudah memakai ::before dan
   ::after), memendek selama umur toast dan berhenti saat timer Sonner berhenti
   (tumpukan dibuka/dihover, fokus di dalam). Toast tanpa timer tanpa sumbu. */
[data-sonner-toaster] [data-sonner-toast]:not([data-type='loading']):not([data-promise='true']) {
  background-image: linear-gradient(var(--primary), var(--primary));
  background-repeat: no-repeat;
  background-position: 12px calc(100% - 1px);
  animation: kliping-fuse 4000ms linear forwards;
}
[data-sonner-toaster] [data-sonner-toast][data-expanded='true']:not([data-type='loading']):not([data-promise='true']) {
  animation-play-state: paused;
}
@keyframes kliping-fuse {
  from { background-size: calc(100% - 24px) 2px; }
  to { background-size: 0 2px; }
}
@media (prefers-reduced-motion: reduce) {
  [data-sonner-toaster] [data-sonner-toast] {
    background-image: none;
    animation: none;
  }
}
</style>
