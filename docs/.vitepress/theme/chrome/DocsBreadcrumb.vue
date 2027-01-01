<script setup lang="ts">
import { ChevronRightIcon, FolderTreeIcon } from '@lucide/vue'
import { useData, useRoute, withBase } from 'vitepress'
import { computed, ref, watch } from 'vue'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { breadcrumb, buildTree } from './docs-tree'
import { DOCS_HEADER, sectionOf } from './docs-sections'
import DocsTreePanel from './DocsTreePanel.vue'
import { sidebarFor } from './navigation'
import { hasTabBar, revealPending } from './workspace-bus'

/**
 * Breadcrumb di atas judul halaman dokumentasi (UI-7.1): bagian › folder › halaman.
 * Desktop: jejak penuh. HP: ikon folder — mengetuknya membuka pohon dokumentasi
 * yang sama dengan sidebar desktop, di panel samping.
 */
const { theme } = useData()
const route = useRoute()

const header = computed(() => sectionOf(route.path) ?? DOCS_HEADER)
const crumbs = computed(() => breadcrumb(buildTree(sidebarFor(theme.value.sidebar, route.path) as never[]), route.path, { label: header.value.title, href: header.value.href }))
const open = ref(false)

// Reveal in Explorer di HP: pohon hanya ada di panel ini, jadi panelnya dibuka.
watch(revealPending, (pending) => {
  if (pending && !hasTabBar())
    open.value = true
})
</script>

<template>
  <nav aria-label="Breadcrumb" class="text-muted-foreground flex min-w-0 items-center gap-1 text-sm">
    <button
      type="button"
      class="hover:bg-pill hover:text-foreground -ml-2 flex size-11 shrink-0 items-center justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
      aria-label="Open the documentation tree"
      :aria-expanded="open"
      @click="open = true"
    >
      <FolderTreeIcon class="size-4.5" />
    </button>
    <ol class="flex min-w-0 items-center gap-1">
      <li v-for="(crumb, i) in crumbs" :key="i" class="flex min-w-0 items-center gap-1" :class="i > 0 && i < crumbs.length - 1 ? 'hidden sm:flex' : ''">
        <ChevronRightIcon v-if="i > 0" class="size-3.5 shrink-0" aria-hidden="true" />
        <a v-if="crumb.href && i < crumbs.length - 1" :href="withBase(crumb.href)" class="hover:text-foreground truncate no-underline">{{ crumb.label }}</a>
        <span v-else class="truncate" :class="i === crumbs.length - 1 && 'text-foreground'" :aria-current="i === crumbs.length - 1 ? 'page' : undefined">{{ crumb.label }}</span>
      </li>
    </ol>

    <Sheet v-model:open="open">
      <SheetContent side="left" class="bg-background w-80 max-w-[85vw] gap-0 p-0">
        <SheetTitle class="sr-only">
          Documentation tree
        </SheetTitle>
        <SheetDescription class="sr-only">
          Browse every page of this section.
        </SheetDescription>
        <DocsTreePanel @navigate="open = false" />
      </SheetContent>
    </Sheet>
  </nav>
</template>
