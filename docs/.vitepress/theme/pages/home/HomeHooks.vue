<script setup lang="ts">
import { computed, ref } from 'vue'
import { CATALOG } from '../../gallery'
import { homePage, pageCount } from '../../home-gallery'
import HomeArt from './HomeArt.vue'
import HomeCard from './HomeCard.vue'
import HomeGrid from './HomeGrid.vue'
import HomePager from './HomePager.vue'
import HomeSection from './HomeSection.vue'

/**
 * Seksi Hooks di Home — pola "35 typed React hooks" shadcn.io (30 Okt): satu
 * kartu per composable (nama + kategorinya) dengan potret demonya, dari
 * `generate-thumbnails --kind hooks`. Delapan per halaman.
 */
const PER_PAGE = 8
const catalog = CATALOG.hook
const hooks = catalog.categories.flatMap(c => c.items.map(name => ({ name, category: c.name })))
const page = ref(0)
const pages = pageCount(hooks.length, PER_PAGE)
const shown = computed(() => homePage(hooks, page.value, PER_PAGE))

const shot = (name: string) => [{ light: `/thumbs/hooks/${name}.webp`, dark: `/thumbs/hooks/${name}-dark.webp` }]
</script>

<template>
  <HomeSection
    id="home-hooks"
    data-home-gallery="hook"
    :title="`${catalog.count} Vue hooks for every interface`"
    lead="Debounce, clipboard, intervals, the mouse and more:"
    text="each with a live demo; most are one TypeScript file you copy in and own, the rest point to the Vue built-in."
    :cta="{ label: 'Browse all hooks', href: catalog.root }"
  >
    <HomeGrid :count="shown.length">
      <HomeCard
        v-for="h in shown"
        :key="h.name"
        :title="catalog.label(h.name)"
        :subtitle="h.category"
        :href="catalog.detailPage(h.name)"
      >
        <HomeArt kind="demo" :shots="shot(h.name)" />
      </HomeCard>
    </HomeGrid>
    <HomePager v-model:page="page" :pages="pages" label="Hooks" />
  </HomeSection>
</template>
