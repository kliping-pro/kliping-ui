<script setup lang="ts">
import { ref } from 'vue'
import { usePointerField } from './pointer'

/**
 * spotlight-grid (UI-11.9, `specs/spotlight-grid.md`): kartu bergambar abu-abu,
 * sorot bulat yang mengikuti kursor mengembalikan warnanya, tepi kartu menyala
 * di dekat kursor. Isi kartu ditulis pemakai: kartu diberi `data-spotlight-card`,
 * gambar dibungkus `data-spotlight-media` berisi `.spot-base` (abu-abu) dan
 * `.spot-color` (salinan berwarna yang di-mask oleh sorot).
 */
const props = withDefaults(defineProps<{
  /** Spotlight radius, in px. */
  radius?: number
  /** Edge softness from 0 (crisp) to 1 (soft glow). */
  softness?: number
  /** How smoothly the spotlight trails the cursor; 0 follows it exactly. */
  damping?: number
  /** Seconds the colors take to fade back to gray. */
  fadeOut?: number
}>(), { radius: 220, softness: 0.6, damping: 0.45, fadeOut: 0.6 })

const root = ref<HTMLElement>()
const { lit, onMove, onLeave } = usePointerField(root, '[data-spotlight-card], [data-spotlight-media]', props.damping)
</script>

<template>
  <div
    ref="root"
    data-spotlight-grid
    :data-lit="lit"
    :style="{ '--spot-r': `${props.radius}px`, '--spot-core': `${Math.round((1 - props.softness) * 100)}%`, '--spot-fade': `${props.fadeOut}s` }"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >
    <slot />
  </div>
</template>

<style>
[data-spotlight-card] {
  position: relative;
  isolation: isolate;
}
[data-spotlight-media] {
  position: relative;
}
[data-spotlight-media] .spot-color {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0;
  transition: opacity var(--spot-fade, 0.6s) ease;
  -webkit-mask-image: radial-gradient(circle var(--spot-r) at var(--px, -999px) var(--py, -999px), #000 var(--spot-core), transparent);
  mask-image: radial-gradient(circle var(--spot-r) at var(--px, -999px) var(--py, -999px), #000 var(--spot-core), transparent);
}
[data-spotlight-media] .spot-base {
  filter: grayscale(1) brightness(0.9);
}
[data-spotlight-grid][data-lit='true'] .spot-color {
  opacity: 1;
  transition-duration: 0.15s;
}
/* Tepi kartu menyala di dekat kursor: lapisan bertepi 1px (mask exclude). */
[data-spotlight-card]::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 2;
  padding: 1px;
  border-radius: inherit;
  pointer-events: none;
  background: radial-gradient(calc(var(--spot-r) * 0.8) circle at var(--px, -999px) var(--py, -999px), var(--primary), transparent 70%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  opacity: 0;
  transition: opacity var(--spot-fade, 0.6s) ease;
}
[data-spotlight-grid][data-lit='true'] [data-spotlight-card]::after {
  opacity: 1;
  transition-duration: 0.15s;
}
/* Layar sentuh: tidak ada kursor untuk menyingkap warna — tampilkan berwarna. */
@media (hover: none) {
  [data-spotlight-media] .spot-base {
    filter: none;
  }
  [data-spotlight-media] .spot-color,
  [data-spotlight-card]::after {
    display: none;
  }
}
</style>
