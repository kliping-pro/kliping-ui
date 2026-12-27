<script lang="ts">
export const description = "Lima angka berikon dalam petak kartu yang tidak seragam."
</script>

<script setup lang="ts">
import {
  FastForward,
  HeartHandshake,
  MonitorSmartphone,
  TrendingUp,
  Users,
} from '@lucide/vue'
import PersonalGoalsIllustration from '@/blocks/stats-06/components/PersonalGoalsIllustration.vue'
</script>

<template>
  <div class="mx-auto max-w-5xl px-6 py-20">
    <h2 class="text-balance text-center font-medium text-4xl tracking-[-0.04em] md:text-[2.75rem]">
      Numbers that matter
    </h2>
    <p class="mt-3.5 text-pretty text-center text-muted-foreground text-xl tracking-[-0.015em] sm:text-lg md:text-2xl">
      A quick look at the impact and adoption of our UI components
    </p>

    <div class="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
      <div class="rounded-lg border border-info/30 bg-info/10 p-6 py-7">
        <MonitorSmartphone class="mb-7 h-10 w-10 stroke-[1.75px] text-info" />
        <span class="font-medium text-5xl">70%</span>
        <p class="mt-4 text-foreground/80 text-xl">
          Faster UI development
        </p>
      </div>
      <div class="rounded-lg border border-success/30 bg-success/10 p-6 py-7">
        <FastForward class="mb-7 h-10 w-10 stroke-[1.75px] text-success" />
        <span class="font-medium text-5xl">5x</span>
        <p class="mt-4 text-foreground/80 text-xl">
          Increase in productivity
        </p>
      </div>
      <div class="row-span-2 flex flex-col overflow-hidden rounded-lg border border-destructive/30 bg-destructive/10 p-6 py-7 pb-0">
        <HeartHandshake class="mb-7 h-10 w-10 stroke-[1.75px] text-destructive" />
        <span class="font-medium text-5xl">98%</span>
        <p class="mt-4 mb-2 text-foreground/80 text-xl">
          Customer satisfaction
        </p>
        <PersonalGoalsIllustration class="mt-auto -mb-2 h-auto w-full" />
      </div>
      <div class="rounded-lg border border-warning/30 bg-warning/10 p-6 py-7">
        <TrendingUp class="mb-7 h-10 w-10 stroke-[1.75px] text-warning" />
        <span class="font-medium text-5xl">300%</span>
        <p class="mt-4 text-foreground/80 text-xl">
          Growth in last 6 months
        </p>
      </div>
      <div class="rounded-lg border border-chart-4/30 bg-chart-4/10 p-6 py-7">
        <Users class="mb-7 h-10 w-10 stroke-[1.75px] text-chart-4" />
        <span class="font-medium text-5xl">120K+</span>
        <p class="mt-4 text-foreground/80 text-xl">Daily active users</p>
      </div>
    </div>
  </div>
</template>
