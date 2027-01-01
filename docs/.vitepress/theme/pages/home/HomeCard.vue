<script setup lang="ts">
import { withBase } from 'vitepress'

/**
 * Satu sel kisi Home (pola shadcn.io): judul dan satu baris keterangan di kiri
 * atas, pratinjau berlapis (`HomeArt`, slot bawaan) mengintip dari kanan
 * bawah. Seluruh sel satu tautan (tanpa `href`: kartu biasa); slot `action` (mis. tombol salin perintah)
 * duduk di kanan atas di luar tautannya, karena tombol tidak boleh bersarang
 * di dalam tautan.
 */
defineProps<{
  title: string
  /** One short line under the title. */
  subtitle?: string
  href?: string
  /** Shown as a tooltip; the card itself has no room for a sentence. */
  hint?: string
}>()
</script>

<template>
  <div class="home-card group/card">
    <component :is="href ? 'a' : 'div'" :href="href && withBase(href)" class="home-card-link" :title="hint">
      <span class="home-card-title">{{ title }}</span>
      <span v-if="subtitle" class="home-card-subtitle">{{ subtitle }}</span>
    </component>
    <slot />
    <div v-if="$slots.action" class="home-card-action">
      <slot name="action" />
    </div>
  </div>
</template>
