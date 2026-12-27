<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { applyWidth, clampWidth, readWidth, saveWidth, TREE_WIDTH_DEFAULT, TREE_WIDTH_KEY, TREE_WIDTH_MAX, TREE_WIDTH_MIN, TREE_WIDTH_STEP } from './docs-tree-width'

/**
 * Pemisah yang bisa diseret di tepi kanan pohon dokumentasi (UI-7.2).
 *
 * Bukan `resizable`/Reka Splitter: halaman dokumentasi menggulir di tingkat
 * jendela dengan sidebar `sticky`, sedangkan Splitter menjadikan isi halaman
 * wadah gulir sendiri — itu merusak lompatan `#bagian`, pemulihan gulir, dan
 * sorotan Saved. `resizable` dipakai di split view (7.6).
 *
 * Seret dengan pointer (pointer capture — iframe pratinjau tidak mencuri
 * gerakan), ←/→ per 16 px, Home/End ke batas, klik ganda kembali ke bawaan.
 */
const width = ref(TREE_WIDTH_DEFAULT)
const dragging = ref(false)

onMounted(() => {
  try {
    width.value = readWidth(localStorage.getItem(TREE_WIDTH_KEY)) ?? TREE_WIDTH_DEFAULT
  }
  catch {}
})

function set(value: number, persist = true) {
  width.value = clampWidth(value)
  applyWidth(width.value)
  if (persist)
    saveWidth(width.value)
}

let startX = 0
let startWidth = 0

function onPointerDown(event: PointerEvent) {
  if (event.button !== 0)
    return
  event.preventDefault()
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  dragging.value = true
  startX = event.clientX
  startWidth = width.value
}

function onPointerMove(event: PointerEvent) {
  if (dragging.value)
    set(startWidth + event.clientX - startX, false)
}

function onPointerUp(event: PointerEvent) {
  if (!dragging.value)
    return
  dragging.value = false
  ;(event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId)
  saveWidth(width.value)
}

function onKeydown(event: KeyboardEvent) {
  const next = {
    ArrowLeft: width.value - TREE_WIDTH_STEP,
    ArrowRight: width.value + TREE_WIDTH_STEP,
    Home: TREE_WIDTH_MIN,
    End: TREE_WIDTH_MAX,
  }[event.key]
  if (next === undefined)
    return
  event.preventDefault()
  set(next)
}

function reset() {
  set(TREE_WIDTH_DEFAULT, false)
  saveWidth(null)
}
</script>

<template>
  <div
    role="separator"
    aria-orientation="vertical"
    aria-label="Resize the documentation tree"
    :aria-valuenow="width"
    :aria-valuemin="TREE_WIDTH_MIN"
    :aria-valuemax="TREE_WIDTH_MAX"
    tabindex="0"
    title="Drag to resize · double-click to reset"
    class="group/resizer absolute inset-y-3 -right-2 z-10 flex w-4 cursor-col-resize touch-none justify-center outline-none"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @keydown="onKeydown"
    @dblclick="reset"
  >
    <span
      class="h-full w-0.5 rounded-full transition-colors group-hover/resizer:bg-ring group-focus-visible/resizer:bg-ring"
      :class="dragging ? 'bg-ring' : 'bg-transparent'"
    />
  </div>
</template>
