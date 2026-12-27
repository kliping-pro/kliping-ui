<script lang="ts">
export const description = "Kartu KPI target: angka saat ini, bilah progres menuju target bulan ini, persentase, dan sisa yang kurang."
</script>

<script setup lang="ts">
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'

const current = 36400
const goal = 50000

const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
const percent = Math.min(100, Math.round((current / goal) * 100))
</script>

<template>
  <Card class="w-full gap-3 py-5">
    <CardHeader class="gap-1 px-5">
      <CardDescription>Monthly goal</CardDescription>
      <CardTitle class="flex items-baseline gap-1.5">
        <span class="text-3xl font-semibold tabular-nums">{{ usd(current) }}</span>
        <span class="text-sm font-normal text-muted-foreground">of {{ usd(goal) }}</span>
      </CardTitle>
    </CardHeader>
    <CardContent class="flex flex-col gap-2 px-5">
      <Progress :model-value="percent" :aria-label="`${percent}% of the monthly goal`" />
      <div class="flex justify-between text-xs text-muted-foreground">
        <span class="font-medium text-foreground tabular-nums">{{ percent }}%</span>
        <span class="tabular-nums">{{ usd(goal - current) }} to go</span>
      </div>
    </CardContent>
  </Card>
</template>
