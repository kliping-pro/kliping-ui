<script setup lang="ts">
import { computed } from 'vue'
import { fillerBreakpoints } from '../../home-gallery'

/**
 * Kisi kartu Home: 4 kolom (lg), 2 (sm), 1 (HP), dipisah garis 1px — celah
 * kisi yang memperlihatkan warna `--border` di belakangnya. Baris terakhir
 * yang tidak penuh digenapi sel berarsir, seperti shadcn.io; tanpa itu celah
 * kosongnya terbaca sebagai blok garis.
 */
const props = defineProps<{
  /** How many cards the slot renders. */
  count: number
}>()

const fillers = computed(() => fillerBreakpoints(props.count))
</script>

<template>
  <div class="home-grid">
    <slot />
    <div
      v-for="(breakpoint, i) in fillers"
      :key="i"
      class="home-filler"
      :class="breakpoint === 'sm' ? 'hidden sm:block' : 'hidden lg:block'"
      aria-hidden="true"
    />
  </div>
</template>
