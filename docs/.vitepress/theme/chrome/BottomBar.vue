<script setup lang="ts">
import { BookmarkIcon, CompassIcon, SearchIcon } from '@lucide/vue'
import { useRoute, withBase } from 'vitepress'
import { useSaved } from '../saved'
import { normalizePath } from './navigation'
import { searchOpen } from './search-state'

/**
 * Bilah bawah HP (UI-10.1, catatan UI-6): tiga pintu yang paling sering dipakai
 * dengan ibu jari — Explore, Search, Saved. Hanya di bawah `lg` (sama dengan
 * pengalih kartu dan split atas–bawah), tiap tombol ≥ 44 px, dan tingginya
 * dibagikan lewat `--bottom-bar-height` supaya isi halaman, tombol pengalih
 * kartu, panel split, dan toast tidak tertutup.
 */
const route = useRoute()
const saved = useSaved()
const isAt = (href: string) => normalizePath(route.path) === href || normalizePath(route.path).startsWith(`${href}/`)

const item = 'flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-md text-[0.6875rem] font-medium no-underline outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring'
const tone = (active: boolean) => active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
</script>

<template>
  <nav
    aria-label="Quick"
    data-bottom-bar
    class="bg-background/95 supports-backdrop-filter:bg-background/80 fixed inset-x-0 bottom-0 z-40 flex h-(--bottom-bar-height) items-start gap-1 border-t px-3 pt-1 backdrop-blur lg:hidden"
  >
    <a :href="withBase('/explore')" :class="[item, tone(isAt('/explore'))]" :aria-current="isAt('/explore') ? 'page' : undefined">
      <CompassIcon class="size-5" aria-hidden="true" />
      Discover
    </a>
    <button type="button" :class="[item, tone(searchOpen)]" aria-haspopup="dialog" @click="searchOpen = true">
      <SearchIcon class="size-5" aria-hidden="true" />
      Search
    </button>
    <a
      :href="withBase('/saved')"
      :class="[item, tone(isAt('/saved'))]"
      :aria-current="isAt('/saved') ? 'page' : undefined"
      :aria-label="saved.count.value ? `Saved, ${saved.count.value} item${saved.count.value === 1 ? '' : 's'}` : 'Saved'"
    >
      <span class="relative">
        <BookmarkIcon class="size-5" aria-hidden="true" />
        <span v-if="saved.count.value" class="bg-primary text-primary-foreground absolute -top-1.5 -right-2.5 min-w-4 rounded-full px-1 text-center text-[0.625rem] leading-4 tabular-nums" aria-hidden="true">{{ saved.count.value }}</span>
      </span>
      Saved
    </a>
  </nav>
</template>
