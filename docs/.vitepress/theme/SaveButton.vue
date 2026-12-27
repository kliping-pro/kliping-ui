<script setup lang="ts">
import { BookmarkCheckIcon, BookmarkIcon } from '@lucide/vue'
import { nextTick, ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { useReadingPosition, useSaved } from './saved'

/**
 * Tombol "Save" / "Saved" untuk satu item registry — satu klik, tanpa dialog
 * (Project dan catatan diatur nanti di `/saved`).
 *
 * Di halaman dokumentasi item itu sendiri (`withAnchor`), bagian yang sedang
 * atau terakhir dibaca ikut disimpan, jadi membukanya dari Saved meluncur ke sana.
 *
 * Tidak tampil untuk nama yang bukan item registry, dan baru tampil setelah
 * peta halaman dimuat — render server tidak pernah menjanjikan tombol yang
 * ternyata tidak berlaku.
 *
 * Gaya "save-toggle" (UI-11.8, `specs/save-toggle.md`): pill; menyimpan
 * membuat ikonnya berayun seperti lonceng, labelnya berganti dengan crossfade,
 * dan lebarnya melebar mengikuti label baru.
 */
const props = withDefaults(defineProps<{ name: string, size?: 'sm' | 'icon-sm', withAnchor?: boolean }>(), { size: 'sm', withAnchor: false })

const saved = useSaved()
// Hanya di halaman item itu sendiri — grid berisi puluhan tombol tidak perlu pendengar scroll.
const readingAnchor = props.withAnchor ? useReadingPosition() : () => undefined

const ringing = ref(false)
function press() {
  const willSave = !saved.has(props.name)
  saved.toggle(props.name, readingAnchor())
  if (willSave) {
    ringing.value = false
    // Ulang animasinya meski tombol ditekan lagi sebelum ayunan selesai.
    requestAnimationFrame(() => (ringing.value = true))
  }
}

// Lebar label diukur setelah terpasang supaya pill bisa melebar halus; render
// server memakai lebar alami.
const saveLabel = ref<HTMLElement>()
const savedLabel = ref<HTMLElement>()
const labelWidth = ref<string>()
function measure() {
  const el = saved.has(props.name) ? savedLabel.value : saveLabel.value
  if (el)
    labelWidth.value = `${el.scrollWidth}px`
}
// Tombol baru muncul setelah peta halaman dimuat, jadi ukur saat labelnya ada.
watch([saveLabel, () => saved.has(props.name)], () => nextTick(measure), { flush: 'post' })
</script>

<template>
  <Button
    v-if="saved.isItem(props.name)"
    data-save-toggle
    :variant="saved.has(props.name) ? 'secondary' : 'outline'"
    :size="props.size"
    class="shrink-0 gap-1 rounded-md shadow-none"
    :aria-pressed="saved.has(props.name)"
    :title="saved.has(props.name) ? `Remove ${props.name} from Saved` : `Save ${props.name}`"
    @click="press"
  >
    <span class="kliping-bell flex" :class="ringing && 'kliping-ringing'" aria-hidden="true" @animationend="ringing = false">
      <BookmarkCheckIcon v-if="saved.has(props.name)" class="size-4" />
      <BookmarkIcon v-else class="size-4" />
    </span>
    <span v-if="props.size === 'sm'" class="kliping-unfurl relative inline-grid overflow-hidden" :style="labelWidth && { width: labelWidth }">
      <span ref="saveLabel" class="kliping-crossfade col-start-1 row-start-1 justify-self-start whitespace-nowrap" :class="saved.has(props.name) && 'opacity-0'" :aria-hidden="saved.has(props.name)">Save</span>
      <span ref="savedLabel" class="kliping-crossfade col-start-1 row-start-1 justify-self-start whitespace-nowrap" :class="!saved.has(props.name) && 'opacity-0'" :aria-hidden="!saved.has(props.name)">Saved</span>
    </span>
  </Button>
</template>

<style>
[data-save-toggle] .kliping-unfurl {
  transition: width 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
[data-save-toggle] .kliping-crossfade {
  transition: opacity 180ms ease;
}
[data-save-toggle] .kliping-bell {
  transform-origin: 50% 0;
}
[data-save-toggle] .kliping-ringing {
  animation: kliping-ring 600ms ease-out;
}
@keyframes kliping-ring {
  0% { transform: rotate(0); }
  15% { transform: rotate(18deg); }
  30% { transform: rotate(-15deg); }
  45% { transform: rotate(10deg); }
  60% { transform: rotate(-6deg); }
  75% { transform: rotate(3deg); }
  100% { transform: rotate(0); }
}
@media (prefers-reduced-motion: reduce) {
  [data-save-toggle] .kliping-unfurl,
  [data-save-toggle] .kliping-crossfade {
    transition: none;
  }
  [data-save-toggle] .kliping-ringing {
    animation: none;
  }
}
</style>
