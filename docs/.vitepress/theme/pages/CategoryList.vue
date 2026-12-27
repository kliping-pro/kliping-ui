<script setup lang="ts">
import type { Component } from 'vue'
import { useRoute, withBase } from 'vitepress'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { normalizePath } from '../chrome/navigation'

/**
 * Daftar kategori di sidebar halaman berkategori, bergaya Doras UI: tiap item
 * sebuah pill membulat — ikon, nama, jumlah — yang berlatar pill saat disorot
 * dan saat aktif.
 *
 * Datar, tanpa buka-tutup (UI-9.5, keputusan pemilik 25 Okt 2026): tiap
 * kategori hanya tautan ke halaman kategorinya, dan daftar isinya ada di
 * halaman itu. Membuka kategori tidak lagi "melompat" ke dalam daftar isi.
 * `children` tetap dibaca — bukan untuk digambar, tapi supaya kategorinya
 * menyala saat salah satu halaman isinya sedang dibuka.
 *
 * Terlipat, yang tersisa cuma ikonnya; namanya pindah ke tooltip di kanan dan
 * ke `aria-label`.
 */
export interface CategoryItem {
  name: string
  href: string
  count?: number
  /** Isi kategori — hanya untuk menandai kategori aktif di halaman isinya. */
  children?: { name: string, href: string, icon?: Component }[]
}

const props = defineProps<{ items: CategoryItem[], collapsed?: boolean }>()
const emit = defineEmits<{ select: [] }>()

const route = useRoute()

/**
 * Kategori yang sedang dibuka: halamannya sendiri, halaman di bawahnya
 * (`/blocks/hero/all` di bawah `/blocks/hero`), atau halaman salah satu isinya.
 * Item paling atas (All, `/blocks`) dikecualikan: semua halaman ada di bawahnya.
 */
function isActive(i: CategoryItem) {
  const current = normalizePath(route.path)
  const target = normalizePath(i.href)
  return current === target
    || (target.split('/').filter(Boolean).length > 1 && current.startsWith(`${target}/`))
    || (i.children ?? []).some(a => normalizePath(a.href) === current)
}

const itemClass = (highlighted: boolean) => cn(
  'flex items-center gap-3 rounded-md text-sm no-underline transition-colors duration-150 outline-none',
  'text-sidebar-foreground font-normal hover:bg-pill hover:text-foreground',
  'focus-visible:ring-2 focus-visible:ring-ring',
  props.collapsed ? 'size-10 justify-center' : 'h-8 w-full min-w-0 px-2.5',
  highlighted && 'bg-pill font-medium text-foreground',
)
</script>

<template>
  <ul class="flex flex-col gap-0.5" :class="collapsed && 'items-center'">
    <li v-for="i in items" :key="i.href">
      <Tooltip v-if="collapsed">
        <TooltipTrigger as-child>
          <a
            :href="withBase(i.href)"
            :class="itemClass(isActive(i))"
            :aria-current="isActive(i) ? 'page' : undefined"
            :aria-label="i.name"
            :data-active="isActive(i)"
            @click="emit('select')"
          >
            <span class="flex size-4 shrink-0 items-center justify-center [&>svg]:size-4">
              <slot name="icon" :item="i" />
            </span>
          </a>
        </TooltipTrigger>
        <TooltipContent side="right">
          {{ i.name }}<template v-if="i.count !== undefined"> · {{ i.count }}</template>
        </TooltipContent>
      </Tooltip>

      <a
        v-else
        :href="withBase(i.href)"
        :class="itemClass(isActive(i))"
        :aria-current="isActive(i) ? 'page' : undefined"
        :data-active="isActive(i)"
        @click="emit('select')"
      >
        <span class="flex size-4 shrink-0 items-center justify-center [&>svg]:size-4">
          <slot name="icon" :item="i" />
        </span>
        <span class="min-w-0 flex-1 truncate">{{ i.name }}</span>
        <span v-if="i.count !== undefined" class="shrink-0 text-muted-foreground text-xs tabular-nums in-data-[active=true]:text-foreground">{{ i.count }}</span>
      </a>
    </li>
  </ul>
</template>
