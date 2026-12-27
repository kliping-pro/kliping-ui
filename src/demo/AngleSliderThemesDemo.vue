<!-- example: 3. Themes -->
<script setup lang="ts">
import { ref } from 'vue'
import {
  AngleSlider,
  AngleSliderRange,
  AngleSliderThumb,
  AngleSliderTrack,
  AngleSliderValue,
} from '@/components/angle-slider'
import { cn } from '@/lib/utils'

const themes = [
  { name: 'Default', value: 60, trackClass: '[&>[data-slot=angle-slider-track-rail]]:stroke-muted-foreground/20', rangeClass: 'stroke-primary', thumbClass: 'border-primary bg-background ring-primary/50', textClass: 'text-foreground' },
  { name: 'Success', value: 120, trackClass: '[&>[data-slot=angle-slider-track-rail]]:stroke-success', rangeClass: 'stroke-success', thumbClass: 'border-success bg-success/10 ring-success/50', textClass: 'text-success' },
  { name: 'Warning', value: 180, trackClass: '[&>[data-slot=angle-slider-track-rail]]:stroke-foreground', rangeClass: 'stroke-foreground', thumbClass: 'border-warning bg-warning/10 ring-warning/50', textClass: 'text-warning' },
  { name: 'Destructive', value: 240, trackClass: '[&>[data-slot=angle-slider-track-rail]]:stroke-destructive', rangeClass: 'stroke-destructive', thumbClass: 'border-destructive bg-destructive/10 ring-destructive/50', textClass: 'text-destructive' },
  { name: 'Purple', value: 300, trackClass: '[&>[data-slot=angle-slider-track-rail]]:stroke-chart-4', rangeClass: 'stroke-chart-4', thumbClass: 'border-chart-4 bg-chart-4/10 ring-chart-4/50', textClass: 'text-chart-4' },
  { name: 'Orange', value: 45, trackClass: '[&>[data-slot=angle-slider-track-rail]]:stroke-warning', rangeClass: 'stroke-warning', thumbClass: 'border-warning bg-warning/10 ring-warning/50', textClass: 'text-warning' },
  { name: 'Blue', value: 90, trackClass: '[&>[data-slot=angle-slider-track-rail]]:stroke-info', rangeClass: 'stroke-info', thumbClass: 'border-info bg-info/10 ring-info/50', textClass: 'text-info' },
  { name: 'Pink', value: 270, trackClass: '[&>[data-slot=angle-slider-track-rail]]:stroke-chart-4', rangeClass: 'stroke-chart-4', thumbClass: 'border-chart-4 bg-chart-4/10 ring-chart-4/50', textClass: 'text-chart-4' },
]

// Satu nilai per tema — AngleSlider hanya terkendali (v-model).
const values = ref(themes.map(theme => [theme.value]))
</script>

<template>
  <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
    <div
      v-for="(theme, i) in themes"
      :key="theme.name"
      :class="cn('flex flex-col items-center gap-1', i >= 4 && 'max-sm:hidden')"
    >
      <AngleSlider v-model="values[i]" :max="360" :min="0" :step="1" :size="60">
        <AngleSliderTrack :class="theme.trackClass">
          <AngleSliderRange :class="theme.rangeClass" />
        </AngleSliderTrack>
        <AngleSliderThumb :class="theme.thumbClass" />
        <AngleSliderValue :class="cn('text-sm font-semibold', theme.textClass)" />
      </AngleSlider>
      <div class="flex flex-col items-center gap-1 text-center">
        <h4 class="text-sm font-medium">
          {{ theme.name }}
        </h4>
        <p class="text-muted-foreground text-xs">
          {{ values[i]?.[0] }}°
        </p>
      </div>
    </div>
  </div>
</template>
