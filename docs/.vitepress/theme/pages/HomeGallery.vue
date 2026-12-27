<script setup lang="ts">
import type { GalleryKind } from '../gallery'
import { computed, ref } from 'vue'
import { CATALOG } from '../gallery'
import { homePage, pageCount } from '../home-gallery'
import HomeArt from './home/HomeArt.vue'
import HomeCard from './home/HomeCard.vue'
import HomeGrid from './home/HomeGrid.vue'
import HomePager from './home/HomePager.vue'
import HomeSection from './home/HomeSection.vue'

/**
 * Satu seksi galeri di Home (UI-9.2; bentuk shadcn.io sejak 29 Okt 2026):
 * judul + jumlah, satu kalimat, tombol "Browse all", lalu kisi kartu
 * kategori — nama, jumlah isi, dan potret tiga isi pertamanya bertumpuk
 * seperti kipas. Galeri tanpa potret (Hooks) memakai kotak ikon kategorinya.
 * Kategori lebih dari delapan dibagi per halaman.
 */
const props = withDefaults(defineProps<{
  kind: GalleryKind
  /** Opening words of the description, in the text colour. */
  lead: string
  /** Rest of the description, muted. */
  text: string
  /** Cards per page. */
  perPage?: number
}>(), { perPage: 8 })

const catalog = computed(() => CATALOG[props.kind])
const categories = computed(() => catalog.value.categories.filter(c => c.items.length))
const page = ref(0)
const pages = computed(() => pageCount(categories.value.length, props.perPage))
const shown = computed(() => homePage(categories.value, page.value, props.perPage))

/** Potret tiga isi pertama sebuah kategori, depan dulu; kosong bila galerinya tanpa potret. */
function shots(items: string[]) {
  return items.slice(0, 3)
    .map(n => ({ light: catalog.value.thumbnail(n, false), dark: catalog.value.thumbnail(n, true) }))
    .filter(s => s.light)
}
</script>

<template>
  <HomeSection
    :id="`home-${catalog.plural}`"
    :data-home-gallery="kind"
    :title="catalog.title"
    :count="catalog.count"
    :lead="lead"
    :text="text"
    :cta="{ label: `Browse all ${catalog.plural}`, href: catalog.root }"
  >
    <HomeGrid :count="shown.length">
      <HomeCard
        v-for="c in shown"
        :key="c.slug"
        :title="c.name"
        :subtitle="`${c.items.length} ${c.items.length === 1 ? catalog.singular : catalog.plural}`"
        :href="`${catalog.root}/${c.slug}`"
      >
        <HomeArt v-if="shots(c.items).length" kind="fan" :shots="shots(c.items)" />
        <HomeArt v-else kind="tile">
          <component :is="catalog.icon" :name="c.slug" class="home-tile-icon" />
        </HomeArt>
      </HomeCard>
    </HomeGrid>
    <HomePager v-if="pages > 1" v-model:page="page" :pages="pages" :label="catalog.title" />
  </HomeSection>
</template>
