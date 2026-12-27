<script setup lang="ts">
import { ref } from 'vue'
import { usePointerField } from './pointer'

/**
 * glow-bento (UI-11.9, `specs/glow-bento.md`): kisi bento kartu fitur. Tepi
 * kartu menyala di tempat kursor dan cahaya samar mengikuti kursor di dalam
 * kartu; menekan kartu mengirim gelombang dari titik tekan. Kartu ditulis
 * pemakai dengan `data-glow-card`.
 */
const props = withDefaults(defineProps<{
  /** How smoothly the light trails the cursor; 0 follows it exactly. */
  damping?: number
}>(), { damping: 0.35 })

const root = ref<HTMLElement>()
const { lit, onMove, onLeave } = usePointerField(root, '[data-glow-card]', props.damping)

function wave(event: PointerEvent) {
  const card = (event.target as Element | null)?.closest<HTMLElement>('[data-glow-card]')
  if (!card || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    return
  const rect = card.getBoundingClientRect()
  const ring = document.createElement('span')
  ring.className = 'glow-wave'
  ring.setAttribute('aria-hidden', 'true')
  ring.style.left = `${event.clientX - rect.left}px`
  ring.style.top = `${event.clientY - rect.top}px`
  ring.style.setProperty('--wave-size', `${Math.hypot(rect.width, rect.height) * 2}px`)
  ring.addEventListener('animationend', () => ring.remove())
  card.append(ring)
}
</script>

<template>
  <div ref="root" data-glow-bento :data-lit="lit" @pointermove="onMove" @pointerleave="onLeave" @pointerdown="wave">
    <slot />
  </div>
</template>

<style>
[data-glow-card] {
  position: relative;
  isolation: isolate;
  overflow: hidden;
}
/* Cahaya samar di dalam kartu. */
[data-glow-card]::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: radial-gradient(320px circle at var(--px, -999px) var(--py, -999px), color-mix(in oklab, var(--primary) 9%, transparent), transparent 70%);
  opacity: 0;
  transition: opacity 0.4s ease;
}
/* Tepi menyala: lapisan bertepi 1px (mask exclude). */
[data-glow-card]::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 2;
  padding: 1px;
  border-radius: inherit;
  pointer-events: none;
  background: radial-gradient(240px circle at var(--px, -999px) var(--py, -999px), var(--primary), transparent 65%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  opacity: 0;
  transition: opacity 0.4s ease;
}
[data-glow-bento][data-lit='true'] [data-glow-card]::before,
[data-glow-bento][data-lit='true'] [data-glow-card]::after {
  opacity: 1;
  transition-duration: 0.15s;
}
.glow-wave {
  position: absolute;
  z-index: 1;
  width: var(--wave-size);
  height: var(--wave-size);
  border: 2px solid var(--primary);
  border-radius: 9999px;
  pointer-events: none;
  transform: translate(-50%, -50%) scale(0);
  animation: kliping-wave 600ms ease-out forwards;
}
@keyframes kliping-wave {
  from { transform: translate(-50%, -50%) scale(0); opacity: 0.55; }
  to { transform: translate(-50%, -50%) scale(1); opacity: 0; }
}
</style>
