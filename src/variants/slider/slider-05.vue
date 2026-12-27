<script lang="ts">
export const description = "Jalur dan tuasnya persegi, tanpa sudut membulat."
</script>

<script setup lang="ts">
import Slider from '@/variants/slider/components/Slider.vue'
</script>

<template>
  <div class="mx-auto grid w-full max-w-sm gap-6">
    <Slider aria-label="Volume"
      :default-value="[50]"
      :max="100"
      range-class="bg-success"
      :step="1"
      thumb-class="rounded-none bg-background"
      track-class="h-2 rounded-none"
    />
    <Slider aria-label="Volume"
      :default-value="[50]"
      :max="100"
      range-class="bg-primary"
      :step="1"
      thumb-class="rounded-[2px] bg-background"
      track-class="h-2 rounded-[2px]"
    />
    <Slider aria-label="Volume"
      :default-value="[50]"
      :max="100"
      range-class="bg-destructive"
      :step="1"
      thumb-class="bg-background"
      track-class="h-2"
    />
  </div>
</template>
