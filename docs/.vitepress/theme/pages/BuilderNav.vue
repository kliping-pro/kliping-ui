<script setup lang="ts">
import { HouseIcon } from '@lucide/vue'
import { withBase } from 'vitepress'
import { BUILDERS } from '../chrome/main-menu'
import ModeSwitcher from '../chrome/ModeSwitcher.vue'

/**
 * Bilah atas bersama Template Builder dan Block Builder: logo, lalu hanya alat
 * menyusun — isi yang sama dengan panel Builder di nav utama (UI-9). Tautan
 * katalog (Components, Blocks, …) sengaja tidak ada: di Builder pembaca sedang
 * menyusun, bukan menjelajah. Builder yang sedang dibuka disorot `bg-pill`.
 *
 * Template Builder punya dua mode (KLIPING-BUILDER.md › 6): **Landing** (block
 * bertumpuk jadi halaman, `/builder`) dan **Dashboard** (kerangka + grid,
 * `/builder/dashboard`) — pengalihnya tampil di sebelah kanan di kedua mode.
 *
 * Typeset dan Color memakai bilah yang sama (UI-11.5): keempatnya satu
 * keluarga alat, jadi nav tidak berganti rupa saat pembaca pindah di antaranya.
 * Home di depan — jalan pulang ke beranda; mode gelap/terang di ujung kanan.
 */
const props = defineProps<{
  /** Builder yang sedang dibuka. */
  current: 'page' | 'dashboard' | 'block' | 'typeset' | 'color'
}>()

const HREFS = { page: '/builder', dashboard: '/builder', block: '/builder/block', typeset: '/typeset', color: '/colors' } as const
const currentHref = HREFS[props.current]
const isTemplateBuilder = props.current === 'page' || props.current === 'dashboard'
const link = 'text-muted-foreground hover:bg-muted hover:text-foreground flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1 text-sm no-underline'
const MODES = [
  { id: 'page', label: 'Landing', href: '/builder' },
  { id: 'dashboard', label: 'Dashboard', href: '/builder/dashboard' },
] as const
</script>

<template>
  <header class="flex h-12 shrink-0 items-center gap-3 border-b px-4">
    <a :href="withBase('/')" class="flex items-center gap-2 font-semibold tracking-tight no-underline">
      <img :src="withBase('/favicon.svg')" alt="" class="size-6">
      <span class="hidden sm:inline">kliping.pro</span>
    </a>
    <span class="bg-border h-5 w-px shrink-0" />
    <nav aria-label="Builder" class="-my-2 flex min-w-0 items-center gap-1 overflow-x-auto py-2 [scrollbar-width:none]">
      <a :href="withBase('/')" title="Home" :class="link">
        <HouseIcon class="size-4" />
        <span class="max-lg:hidden">Home</span>
      </a>
      <template v-for="b in BUILDERS" :key="b.href">
        <span v-if="b.href === currentHref" aria-current="page" :title="b.title" class="bg-pill flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1 text-sm font-medium">
          <component :is="b.icon" class="size-4" />
          <span class="max-sm:sr-only">{{ b.title }}</span>
        </span>
        <a
          v-else
          :href="withBase(b.href)"
          :title="b.title"
          :class="link"
        >
          <component :is="b.icon" class="size-4" />
          <span class="max-lg:hidden">{{ b.title }}</span>
        </a>
      </template>
    </nav>
    <nav v-if="isTemplateBuilder" aria-label="Template Builder mode" class="kliping-segmented ml-auto flex shrink-0 items-center">
      <template v-for="m in MODES" :key="m.id">
        <span v-if="m.id === current" aria-current="page" class="border-input bg-accent text-foreground flex h-7 items-center border px-2.5 text-xs font-medium pointer-coarse:h-9">{{ m.label }}</span>
        <a v-else :href="withBase(m.href)" class="text-muted-foreground hover:text-foreground flex h-7 items-center border border-transparent px-2.5 text-xs no-underline pointer-coarse:h-9">{{ m.label }}</a>
      </template>
    </nav>
    <ModeSwitcher :class="!isTemplateBuilder && 'ml-auto'" class="shrink-0" />
  </header>
</template>
