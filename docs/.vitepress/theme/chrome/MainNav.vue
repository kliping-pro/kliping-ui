<script setup lang="ts">
import type { MenuEntry } from './main-menu'
import { ChevronDownIcon } from '@lucide/vue'
import { NavigationMenuTrigger as RekaNavigationMenuTrigger } from 'reka-ui'
import { useRoute, withBase } from 'vitepress'
import { computed } from 'vue'
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu'
import { cn } from '@/lib/utils'
import { mainMenu } from './main-menu'
import { normalizePath } from './navigation'

/**
 * Nav utama di header: mega menu, pola NavigationMenu shadcn.
 *
 * Example dan Discover tautan biasa; Docs, Explore, dan Builder membuka panel
 * daftar berikon (UI-9, UI-11). Pemicu dan tautannya pill seperti item sidebar:
 * membulat `rounded-lg`, berlatar pill saat disorot, saat panelnya terbuka,
 * dan saat bagian situs itu sedang dibuka.
 *
 * Panelnya meniru mega menu shadcn.io: membentang selebar header, berisi
 * kisi kartu tiga kolom (`.kliping-card`, pola kartu yang sama dengan seluruh
 * situs). `:viewport="false"` dipakai supaya tiap panel milik pemicunya
 * sendiri; posisinya dipindah ke header lewat root dan item yang `static`.
 */
const route = useRoute()

/** HomePage hanya aktif di beranda; yang lain juga untuk halaman di bawahnya. */
function isActive(href: string) {
  const target = normalizePath(href)
  const current = normalizePath(route.path)
  return target === '/' ? current === '/' : current === target || current.startsWith(`${target}/`)
}

function entryLinks(e: MenuEntry) {
  return e.kind === 'link' ? [e.href] : [e.href, ...[...e.items, ...(e.extra ?? [])].map(i => i.href)]
}

/**
 * Pintu yang menyala: yang tautannya cocok paling panjang. `/blocks/docs/x`
 * cocok dengan Explore (`/blocks`) dan Docs (`/blocks/docs`) — yang benar Docs.
 */
const activeEntry = computed(() => {
  let best: { title: string, length: number } | undefined
  for (const e of mainMenu) {
    for (const href of entryLinks(e)) {
      const length = normalizePath(href).length
      if (isActive(href) && (!best || length > best.length))
        best = { title: e.title, length }
    }
  }
  return best?.title
})

function isEntryActive(e: MenuEntry) {
  return activeEntry.value === e.title
}

const pill = 'h-8 rounded-md bg-transparent px-2.5 text-sm font-normal text-muted-foreground transition-colors hover:bg-pill hover:text-foreground focus:bg-pill focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-pill data-[state=open]:text-foreground data-[state=open]:hover:bg-pill data-[state=open]:focus:bg-pill'
const highlighted = 'bg-pill font-medium text-foreground'

/** Isi panel: tautan utama, "lihat semua", lalu tautan tambahan. */
function panelLinks(e: Extract<MenuEntry, { kind: 'grid' }>) {
  return [...e.items, ...(e.all ? [e.all] : []), ...(e.extra ?? [])]
}

// Bawaan NavigationMenuContent tanpa viewport adalah popover kecil di bawah
// pemicunya. Di sini ia jadi panel penuh: menempel di bawah header, dari tepi
// kiri ke kanan, berlatar halaman, dipisah garis dan bayangan dari isi di
// bawahnya. Kelasnya ditulis dengan varian yang sama dengan bawaannya supaya
// tailwind-merge menggantinya, bukan menumpuknya.
const panel = cn(
  'md:right-0 md:left-0 md:w-auto p-0',
  'group-data-[viewport=false]/navigation-menu:mt-0 group-data-[viewport=false]/navigation-menu:rounded-none',
  'group-data-[viewport=false]/navigation-menu:border-0 group-data-[viewport=false]/navigation-menu:border-b',
  'group-data-[viewport=false]/navigation-menu:bg-background group-data-[viewport=false]/navigation-menu:shadow-md',
  'group-data-[viewport=false]/navigation-menu:data-[state=open]:zoom-in-100 group-data-[viewport=false]/navigation-menu:data-[state=closed]:zoom-out-100',
)
</script>

<template>
  <!-- Root dan item `static`: panelnya diposisikan terhadap header (sticky),
       jadi bisa membentang dari tepi kiri sampai kanan layar. -->
  <NavigationMenu :viewport="false" class="kliping-main-nav static">
    <NavigationMenuList class="static gap-0">
      <NavigationMenuItem v-for="e in mainMenu" :key="e.title" class="static">
        <!-- Tautan biasa -->
        <NavigationMenuLink
          v-if="e.kind === 'link'"
          as-child
          :active="isActive(e.href)"
          :class="cn(pill, 'inline-flex flex-row items-center justify-center p-0 px-2.5 data-active:bg-pill', isEntryActive(e) && highlighted)"
        >
          <a :href="withBase(e.href)" :aria-current="isActive(e.href) ? 'page' : undefined">{{ e.title }}</a>
        </NavigationMenuLink>

        <template v-else-if="e.kind === 'grid'">
          <!-- Judul yang bisa diklik (Explore): pemicunya sebuah tautan.
               Kursor membuka panel, klik membuka halamannya. -->
          <!-- Primitif Reka langsung: pembungkus registry menambah ikon panah
               di samping slot, padahal `as-child` butuh tepat satu anak. -->
          <RekaNavigationMenuTrigger v-if="e.clickable" as-child data-slot="navigation-menu-trigger">
            <a :href="withBase(e.href)" :aria-current="isActive(e.href) ? 'page' : undefined" :class="cn(navigationMenuTriggerStyle(), 'group', pill, isEntryActive(e) && highlighted)">
              {{ e.title }}
              <ChevronDownIcon class="relative top-px ml-1 size-3 transition duration-300 group-data-[state=open]:rotate-180" aria-hidden="true" />
            </a>
          </RekaNavigationMenuTrigger>
          <NavigationMenuTrigger v-else :class="cn(pill, isEntryActive(e) && highlighted)">
            {{ e.title }}
          </NavigationMenuTrigger>

          <NavigationMenuContent :class="panel">
            <!-- Docs: kisi kartu tiga kolom — judul dan satu baris keterangan,
                 pola mega menu shadcn.io. Kisinya di kontainer yang sama
                 dengan isi header, jadi kartu pertama dan terakhir sejajar
                 dengan tepi isi header. -->
            <ul v-if="e.style === 'cards'" :data-nav-panel="e.title" class="container grid grid-cols-3 gap-2 pt-2 pb-4">
              <li v-for="i in panelLinks(e)" :key="i.href">
                <NavigationMenuLink as-child :active="normalizePath(route.path) === normalizePath(i.href)">
                  <a :href="withBase(i.href)" class="kliping-card flex h-full flex-col gap-1 px-4 py-3 no-underline">
                    <span class="font-medium text-[0.9375rem] text-foreground leading-snug">{{ i.title }}</span>
                    <span class="line-clamp-2 text-muted-foreground text-sm leading-snug">{{ i.description }}</span>
                  </a>
                </NavigationMenuLink>
              </li>
            </ul>
            <!-- Explore & Builder: daftar berikon dua kolom — ikon dalam kotak
                 pill, judul (+ jumlah), keterangan. "Explore all" dipisah garis
                 di akhir supaya terbaca sebagai pintu ke semuanya. -->
            <ul v-else :data-nav-panel="e.title" class="container grid grid-cols-2 gap-1 pt-2 pb-4">
              <li v-for="i in panelLinks(e)" :key="i.href + i.title" :class="i === e.all && 'col-span-2 border-t pt-1'">
                <NavigationMenuLink as-child :active="normalizePath(route.path) === normalizePath(i.href)">
                  <a :href="withBase(i.href)" class="hover:bg-pill focus-visible:bg-pill flex flex-row items-start gap-3 rounded-lg px-3 py-2.5 no-underline">
                    <span class="bg-pill text-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
                      <component :is="i.icon" class="size-4" aria-hidden="true" />
                    </span>
                    <span class="flex min-w-0 flex-col gap-0.5">
                      <span class="text-foreground flex items-baseline gap-2 font-medium text-[0.9375rem] leading-snug">
                        {{ i.title }}
                        <span v-if="i.count" class="text-muted-foreground text-xs font-normal tabular-nums">{{ i.count }}</span>
                      </span>
                      <span class="text-muted-foreground line-clamp-1 text-sm leading-snug">{{ i.description }}</span>
                    </span>
                  </a>
                </NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </template>
      </NavigationMenuItem>
    </NavigationMenuList>
  </NavigationMenu>
</template>
