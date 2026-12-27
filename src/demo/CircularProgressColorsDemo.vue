<!-- example: 2. Colors -->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import {
  CircularProgress,
  CircularProgressIndicator,
  CircularProgressRange,
  CircularProgressTrack,
  CircularProgressValueText,
} from '@/components/circular-progress'
import { cn } from '@/lib/utils'

const themes = [
  { name: 'Default', trackClass: 'text-muted-foreground/20', rangeClass: 'text-primary', textClass: 'text-foreground' },
  { name: 'Success', trackClass: 'text-success', rangeClass: 'text-success', textClass: 'text-success' },
  { name: 'Warning', trackClass: 'text-warning', rangeClass: 'text-warning', textClass: 'text-warning' },
  { name: 'Destructive', trackClass: 'text-destructive', rangeClass: 'text-destructive', textClass: 'text-destructive' },
  { name: 'Purple', trackClass: 'text-chart-4', rangeClass: 'text-chart-4', textClass: 'text-chart-4' },
  { name: 'Orange', trackClass: 'text-warning', rangeClass: 'text-warning', textClass: 'text-warning' },
  { name: 'Blue', trackClass: 'text-info', rangeClass: 'text-info', textClass: 'text-info' },
  { name: 'Pink', trackClass: 'text-chart-4', rangeClass: 'text-chart-4', textClass: 'text-chart-4' },
]

// Tiap lingkaran naik 0 → 75 dengan easing, bergiliran 150 ms — tanpa pustaka
// animasi.
const values = ref(themes.map(() => 0))
let frame = 0

onMounted(() => {
  const start = performance.now()
  const tick = (now: number) => {
    values.value = themes.map((_, i) => {
      const t = Math.min(Math.max((now - start - i * 150) / 900, 0), 1)
      return Math.round(75 * (1 - (1 - t) ** 3))
    })
    if (values.value.some(v => v < 75))
      frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
})

onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
    <div
      v-for="(theme, i) in themes"
      :key="theme.name"
      :class="cn('flex flex-col items-center gap-3', i >= 4 && 'max-sm:hidden')"
    >
      <CircularProgress :value="values[i]" :size="80" :thickness="6">
        <CircularProgressIndicator>
          <CircularProgressTrack :class="theme.trackClass" />
          <CircularProgressRange :class="theme.rangeClass" />
        </CircularProgressIndicator>
        <CircularProgressValueText :class="cn('text-sm font-semibold', theme.textClass)" />
      </CircularProgress>
      <div class="flex flex-col items-center gap-1 text-center">
        <h4 class="text-sm font-medium">
          {{ theme.name }}
        </h4>
        <p class="text-muted-foreground text-xs">
          {{ values[i] }}% complete
        </p>
      </div>
    </div>
  </div>
</template>
