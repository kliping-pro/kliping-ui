<script setup lang="ts">
import { withBase } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * Pratinjau hidup satu layar `/explore`: kanvas item (`/view/…`) di iframe.
 *
 * Kotak lebar (≥ 640 px) menampilkan tampilan desktop yang diskalakan pas ke
 * lebar kotak; kotak sempit (HP) menampilkan kanvasnya selebar kotak itu
 * sendiri — tata seluler yang sebenarnya, bukan desktop yang menciut jadi
 * tulisan semut. Layar aktif bisa dicoba langsung (`interactive`, UI-6.4: pindah
 * layar lewat tombol ↑↓, keyboard, atau gulir di luar pratinjau); layar tetangga
 * tidak bisa diklik maupun difokus (`pointer-events-none` + `inert`).
 *
 * Hanya dipasang untuk layar sebelum/sekarang/sesudah (lihat `explore-feed.ts`).
 */
const props = defineProps<{ src: string, title: string, desktopWidth: number, interactive?: boolean }>()

const box = ref<HTMLElement>()
const size = ref({ width: 0, height: 0 })
let observer: ResizeObserver | undefined

onMounted(() => {
  const measure = () => {
    if (box.value)
      size.value = { width: box.value.clientWidth, height: box.value.clientHeight }
  }
  measure()
  observer = new ResizeObserver(measure)
  if (box.value)
    observer.observe(box.value)
})
onBeforeUnmount(() => observer?.disconnect())

const frame = computed(() => {
  const { width, height } = size.value
  if (!width || !height)
    return null
  if (width < 640)
    return { width, height, scale: 1 }
  const scale = Math.min(1, width / props.desktopWidth)
  return { width: width / scale, height: height / scale, scale }
})
</script>

<template>
  <div ref="box" class="bg-background relative size-full overflow-hidden">
    <iframe
      v-if="frame"
      :src="withBase(props.src)"
      :title="props.title"
      class="absolute top-0 left-0 origin-top-left border-0"
      :class="!props.interactive && 'pointer-events-none'"
      :style="{ width: `${frame.width}px`, height: `${frame.height}px`, transform: `scale(${frame.scale})` }"
      :inert="!props.interactive"
    />
  </div>
</template>
