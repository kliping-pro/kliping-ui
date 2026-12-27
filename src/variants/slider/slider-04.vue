<script lang="ts">
export const description = "Tiga warna isian berbeda."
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
      thumb-class="bg-background"
    />
    <Slider aria-label="Volume"
      :default-value="[50]"
      :max="100"
      range-class="bg-primary"
      :step="1"
      thumb-class="bg-background"
    />
    <Slider aria-label="Volume"
      :default-value="[50]"
      :max="100"
      range-class="bg-destructive"
      :step="1"
      thumb-class="bg-background"
    />
  </div>
</template>
