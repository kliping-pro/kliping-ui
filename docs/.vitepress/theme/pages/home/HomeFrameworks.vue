<script setup lang="ts">
import { CATALOG } from '../../gallery'
import FrameworkLogo from './FrameworkLogo.vue'
import HomeArt from './HomeArt.vue'
import HomeCard from './HomeCard.vue'
import HomeGrid from './HomeGrid.vue'
import HomeSection from './HomeSection.vue'

/**
 * Seksi framework di Home — pola "shadcn/ui for React, Vue, Svelte and Solid"
 * shadcn.io, diganti stack tempat Kliping dipasang (keputusan pemilik 30 Okt):
 * Vite, Nuxt, Astro, Laravel. Tiap kartu membuka panduan pemasangannya.
 */
const FRAMEWORKS = [
  { id: 'vite', title: 'Vite' },
  { id: 'nuxt', title: 'Nuxt' },
  { id: 'astro', title: 'Astro' },
  { id: 'laravel', title: 'Laravel' },
] as const
const components = CATALOG.component.count
</script>

<template>
  <HomeSection
    id="home-frameworks"
    title="Kliping for Vite, Nuxt, Astro and Laravel"
    lead="The same components and one theme in every Vue project."
    text="Each stack has its own installation guide; Laravel runs Vue through Inertia."
  >
    <HomeGrid :count="FRAMEWORKS.length">
      <HomeCard
        v-for="f in FRAMEWORKS"
        :key="f.id"
        :title="f.title"
        :subtitle="`${components} components`"
        :href="`/installation/${f.id}`"
      >
        <HomeArt kind="orb">
          <FrameworkLogo :name="f.id" />
        </HomeArt>
      </HomeCard>
    </HomeGrid>
  </HomeSection>
</template>
