<script lang="ts">
export const description = "Kartu KPI: angka besar, perubahan dari bulan lalu dengan ikon naik/turun, dan satu kalimat keterangan."
</script>

<script setup lang="ts">
import { TrendingDown, TrendingUp } from '@lucide/vue'
import { computed } from 'vue'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const value = 48250
const change = 12.5

const formatted = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value)
const rising = computed(() => change >= 0)
</script>

<template>
  <Card class="w-full gap-3 py-5">
    <CardHeader class="gap-1 px-5">
      <CardDescription>Revenue</CardDescription>
      <CardTitle class="text-3xl font-semibold tabular-nums">
        {{ formatted }}
      </CardTitle>
    </CardHeader>
    <CardContent class="flex flex-col gap-1 px-5 text-sm">
      <p class="flex items-center gap-1.5 font-medium" :class="rising ? 'text-primary' : 'text-destructive'">
        <component :is="rising ? TrendingUp : TrendingDown" class="size-4" aria-hidden="true" />
        {{ rising ? 'Up' : 'Down' }} {{ Math.abs(change) }}% from last month
      </p>
      <p class="text-muted-foreground">
        Paid invoices, after refunds.
      </p>
    </CardContent>
  </Card>
</template>
