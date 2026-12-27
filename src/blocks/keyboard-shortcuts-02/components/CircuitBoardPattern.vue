<script setup lang="ts">
/**
 * Pola papan sirkuit samar di belakang kartu keyboard-shortcuts-02: kisi garis
 * tipis tiap 20px dengan titik di persilangannya.
 *
 * `class` dari pemanggil digabung lewat `cn`, bukan menimpa — kelas posisinya
 * (`absolute inset-0 …`) harus tetap ada, kalau tidak polanya ikut mengalir
 * di dalam kartu dan mendorong isinya ke bawah.
 */
import type { HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'

const props = defineProps<{ class?: HTMLAttributes['class'] }>()
</script>

<template>
  <div
    :class="cn(
      'pointer-events-none absolute inset-0 -top-px z-0 opacity-40 dark:opacity-100',
      props.class,
    )"
    :style="{
      backgroundImage: `
        repeating-linear-gradient(0deg, transparent, transparent 19px, color-mix(in srgb, var(--foreground) 8%, transparent) 19px, color-mix(in srgb, var(--foreground) 8%, transparent) 20px, transparent 20px, transparent 39px, color-mix(in srgb, var(--foreground) 8%, transparent) 39px, color-mix(in srgb, var(--foreground) 8%, transparent) 40px),
        repeating-linear-gradient(90deg, transparent, transparent 19px, color-mix(in srgb, var(--foreground) 8%, transparent) 19px, color-mix(in srgb, var(--foreground) 8%, transparent) 20px, transparent 20px, transparent 39px, color-mix(in srgb, var(--foreground) 8%, transparent) 39px, color-mix(in srgb, var(--foreground) 8%, transparent) 40px),
        radial-gradient(circle at 20px 20px, color-mix(in srgb, var(--foreground) 12%, transparent) 2px, transparent 2px),
        radial-gradient(circle at 40px 40px, color-mix(in srgb, var(--foreground) 12%, transparent) 2px, transparent 2px)
      `,
      backgroundSize: '40px 40px, 40px 40px, 40px 40px, 40px 40px',
    }"
  />
</template>
