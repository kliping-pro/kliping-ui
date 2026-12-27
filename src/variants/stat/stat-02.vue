<script lang="ts">
export const description = "Kartu KPI berikon: ubin ikon berwarna token di samping label, angka besar, dan catatan kecil."
</script>

<script setup lang="ts">
import { Users } from '@lucide/vue'
import { Card, CardContent } from '@/components/ui/card'

const value = new Intl.NumberFormat('en-US').format(2318)
</script>

<template>
  <Card class="w-full py-5">
    <CardContent class="flex items-start gap-4 px-5">
      <div class="flex size-11 shrink-0 items-center justify-center rounded-md bg-muted text-primary" aria-hidden="true">
        <Users class="size-5" />
      </div>
      <div class="flex min-w-0 flex-col gap-1">
        <p class="text-sm text-muted-foreground">
          Active users
        </p>
        <p class="text-3xl font-semibold leading-none tabular-nums">
          {{ value }}
        </p>
        <p class="text-xs text-muted-foreground">
          Signed in during the last 7 days
        </p>
      </div>
    </CardContent>
  </Card>
</template>
