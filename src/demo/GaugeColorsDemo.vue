<!-- example: 2. Colors -->
<script setup lang="ts">
import { Gauge, GaugeIndicator, GaugeLabel, GaugeRange, GaugeTrack, GaugeValueText } from '@/components/gauge'
import { cn } from '@/lib/utils'

const themes = [
  { name: 'CPU', value: 45, trackClass: 'text-success', rangeClass: 'text-success', textClass: 'text-success' },
  { name: 'Memory', value: 68, trackClass: 'text-warning', rangeClass: 'text-warning', textClass: 'text-warning' },
  { name: 'Disk', value: 92, trackClass: 'text-destructive', rangeClass: 'text-destructive', textClass: 'text-destructive' },
  { name: 'Network', value: 28, trackClass: 'text-info', rangeClass: 'text-info', textClass: 'text-info' },
]
</script>

<template>
  <div class="grid grid-cols-2 gap-6 sm:grid-cols-4">
    <Gauge v-for="theme in themes" :key="theme.name" :value="theme.value" :size="120" :thickness="10">
      <GaugeIndicator>
        <GaugeTrack :class="theme.trackClass" />
        <GaugeRange :class="theme.rangeClass" />
      </GaugeIndicator>
      <GaugeValueText :class="cn('text-xl', theme.textClass)" />
      <GaugeLabel>{{ theme.name }}</GaugeLabel>
    </Gauge>
  </div>
</template>
