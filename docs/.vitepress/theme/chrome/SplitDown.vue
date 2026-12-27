<script setup lang="ts">
import type { SplitState } from './split-view'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import SplitPane from './SplitPane.vue'
import { clampPaneHeight, heightFromPointer, PANE_HEIGHT_DEFAULT, PANE_HEIGHT_KEY, PANE_HEIGHT_MAX, PANE_HEIGHT_MIN, PANE_HEIGHT_STEP } from './tab-switcher'

/**
 * Split atas–bawah di HP (UI-7.7), seperti layar terbagi Android: halaman di
 * atas tetap menggulir seperti biasa, panel bawah (iframe `?pane=1`) menempel
 * di dasar layar. Garis pembatas diseret dengan jari atau ↑/↓ (Home/End), dan
 * tingginya diingat (`kliping:v1:split-height`, persen tinggi layar).
 *
 * Tinggi dipasang sebagai `--split-pane-height` + `data-split-down` di `<html>`,
 * supaya halaman mendapat ruang di bawah (tidak tertutup panel) dan tombol
 * pengalih kartu naik di atas panel.
 */
defineProps<{ state: SplitState }>()

const height = ref(PANE_HEIGHT_DEFAULT)
const dragging = ref(false)

function apply() {
  const root = document.documentElement
  root.style.setProperty('--split-pane-height', `${height.value}svh`)
  root.setAttribute('data-split-down', '')
}
function store() {
  try {
    localStorage.setItem(PANE_HEIGHT_KEY, String(height.value))
  }
  catch {}
}

onMounted(() => {
  try {
    const saved = Number(localStorage.getItem(PANE_HEIGHT_KEY))
    if (saved > 0)
      height.value = clampPaneHeight(saved)
  }
  catch {}
  apply()
})
onBeforeUnmount(() => {
  document.documentElement.style.removeProperty('--split-pane-height')
  document.documentElement.removeAttribute('data-split-down')
})
watch(height, apply)

function onPointerDown(event: PointerEvent) {
  dragging.value = true
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}
function onPointerMove(event: PointerEvent) {
  if (dragging.value)
    height.value = heightFromPointer(event.clientY, window.innerHeight)
}
function onPointerUp() {
  if (!dragging.value)
    return
  dragging.value = false
  store()
}

function onKeydown(event: KeyboardEvent) {
  const next = {
    ArrowUp: height.value + PANE_HEIGHT_STEP,
    ArrowDown: height.value - PANE_HEIGHT_STEP,
    Home: PANE_HEIGHT_MAX,
    End: PANE_HEIGHT_MIN,
  }[event.key]
  if (next === undefined)
    return
  event.preventDefault()
  height.value = clampPaneHeight(next)
  store()
}
</script>

<template>
  <div
    data-pane-hide
    class="bg-background fixed inset-x-0 bottom-(--bottom-bar-height,0px) z-40 flex h-(--split-pane-height,45svh) flex-col border-t shadow-md lg:hidden"
  >
    <div
      role="separator"
      tabindex="0"
      aria-label="Resize bottom panel"
      aria-orientation="horizontal"
      :aria-valuenow="height"
      :aria-valuemin="PANE_HEIGHT_MIN"
      :aria-valuemax="PANE_HEIGHT_MAX"
      class="flex h-6 shrink-0 cursor-row-resize touch-none items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @keydown="onKeydown"
    >
      <span class="bg-border h-1 w-10 rounded-full" :class="dragging && 'bg-ring'" aria-hidden="true" />
    </div>
    <SplitPane :state="state" :dragging="dragging" layout="bottom" />
  </div>
</template>
