<script lang="ts">
export const description = "Kartu KPI dengan garis tren kecil: angka besar dan sparkline SVG 12 titik terakhir, tanpa pustaka grafik."
</script>

<script setup lang="ts">
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// Pesanan per minggu, 12 minggu terakhir (contoh).
const points = [182, 196, 171, 205, 214, 198, 231, 226, 248, 239, 262, 274]

const WIDTH = 120
const HEIGHT = 36
const min = Math.min(...points)
const max = Math.max(...points)
const coords = points.map((p, i) => [
  (i / (points.length - 1)) * WIDTH,
  HEIGHT - 2 - ((p - min) / (max - min || 1)) * (HEIGHT - 4),
] as const)
const line = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
const last = coords[coords.length - 1]!
const latest = points[points.length - 1]!
const first = points[0]!
const summary = `Weekly orders rose from ${first} to ${latest} over the last 12 weeks.`
</script>

<template>
  <Card class="w-full gap-3 py-5">
    <CardHeader class="gap-1 px-5">
      <CardDescription>Orders this week</CardDescription>
      <CardTitle class="text-3xl font-semibold tabular-nums">
        {{ latest }}
      </CardTitle>
    </CardHeader>
    <CardContent class="flex flex-col gap-1 px-5">
      <!-- Garis direntang selebar kartu; titik terakhir elemen terpisah supaya tetap bulat. -->
      <div class="relative h-9 text-primary" aria-hidden="true">
        <svg :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" class="size-full overflow-visible" preserveAspectRatio="none">
          <polyline :points="line" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />
        </svg>
        <span class="absolute size-1.5 -translate-1/2 rounded-full bg-current" :style="{ left: `${(last[0] / WIDTH) * 100}%`, top: `${(last[1] / HEIGHT) * 100}%` }" />
      </div>
      <p class="text-xs text-muted-foreground">
        <span class="sr-only">{{ summary }}</span>
        <span aria-hidden="true">Last 12 weeks</span>
      </p>
    </CardContent>
  </Card>
</template>
