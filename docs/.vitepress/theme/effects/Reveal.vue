<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * reveal (UI-11.9, `specs/reveal.md`): isi muncul saat masuk layar, sekali.
 * Isi yang sudah terlihat saat dimuat langsung tampil — render server, mesin
 * pencari, dan pembaca tanpa JavaScript selalu melihat isinya; yang disembunyikan
 * hanya bagian di bawah layar, dan hanya setelah terpasang.
 */
const props = withDefaults(defineProps<{
  /** Entrance effect. */
  effect?: 'slide' | 'blur' | 'tilt' | 'wipe'
  /** Delay between direct children, in ms; 0 reveals the block as one. */
  stagger?: number
  /** Element to render, e.g. `ul` when the children are list items. */
  as?: string
}>(), { effect: 'slide', stagger: 0, as: 'div' })

const root = ref<HTMLElement>()
const state = ref<'shown' | 'pending'>('shown')
/** Transisi baru dinyalakan setelah keadaan awal terpasang — tidak memudar saat dimuat. */
const ready = ref(false)
let observer: IntersectionObserver | undefined

onMounted(() => {
  const el = root.value
  if (!el || !('IntersectionObserver' in window) || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    return
  if (el.getBoundingClientRect().top < window.innerHeight * 0.9)
    return
  if (props.stagger)
    [...el.children].forEach((child, i) => (child as HTMLElement).style.setProperty('--reveal-i', String(i)))
  state.value = 'pending'
  requestAnimationFrame(() => requestAnimationFrame(() => (ready.value = true)))
  observer = new IntersectionObserver((entries) => {
    if (entries.some(e => e.isIntersecting)) {
      state.value = 'shown'
      observer?.disconnect()
    }
  }, { rootMargin: '0px 0px -10% 0px' })
  observer.observe(el)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <component :is="as" ref="root" data-reveal :data-effect="effect" :data-state="state" :data-ready="ready || undefined" :data-stagger="stagger > 0 || undefined" :style="{ '--reveal-step': `${stagger}ms` }">
    <slot />
  </component>
</template>

<style>
/* Yang bergerak: wadahnya, atau tiap anak langsung bila ber-stagger. */
[data-reveal][data-ready]:not([data-stagger]),
[data-reveal][data-ready][data-stagger] > * {
  transition: opacity 0.6s ease, transform 0.7s cubic-bezier(0.2, 0.8, 0.2, 1), filter 0.6s ease, clip-path 0.8s cubic-bezier(0.2, 0.8, 0.2, 1);
  transition-delay: calc(var(--reveal-i, 0) * var(--reveal-step, 0ms));
}
[data-reveal][data-state='pending']:not([data-stagger]),
[data-reveal][data-state='pending'][data-stagger] > * {
  opacity: 0;
}
[data-reveal][data-effect='slide'][data-state='pending']:not([data-stagger]),
[data-reveal][data-effect='slide'][data-state='pending'][data-stagger] > * {
  transform: translateY(24px);
}
[data-reveal][data-effect='blur'][data-state='pending']:not([data-stagger]),
[data-reveal][data-effect='blur'][data-state='pending'][data-stagger] > * {
  filter: blur(8px);
}
[data-reveal][data-effect='tilt'][data-state='pending']:not([data-stagger]),
[data-reveal][data-effect='tilt'][data-state='pending'][data-stagger] > * {
  transform: perspective(900px) rotateX(10deg) translateY(16px);
}
[data-reveal][data-effect='wipe'][data-state='pending']:not([data-stagger]),
[data-reveal][data-effect='wipe'][data-state='pending'][data-stagger] > * {
  clip-path: inset(100% -24px -24px -24px);
  opacity: 1;
}
[data-reveal][data-effect='wipe'][data-state='shown']:not([data-stagger]),
[data-reveal][data-effect='wipe'][data-state='shown'][data-stagger] > * {
  /* Batas di luar kotak: bayangan dan cincin fokus tidak terpotong. */
  clip-path: inset(-24px -24px -24px -24px);
}
</style>
