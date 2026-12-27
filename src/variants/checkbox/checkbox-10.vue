<script lang="ts">
export const description = "Kartu yang bisa dipilih, ditandai lingkaran centang."
</script>

<script setup lang="ts">
import { CircleCheck } from '@lucide/vue'
import { cn } from "@/lib/utils"
import { CheckboxIndicator, CheckboxRoot } from 'reka-ui'

const colors = ["indigo", "rose", "sky", "green", "orange"]
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <CheckboxRoot v-for="color in colors"
      :class="cn('h-8 w-8 rounded-full', {
        'bg-primary text-primary': color === 'indigo',
        'bg-destructive text-destructive': color === 'rose',
        'bg-info text-info': color === 'sky',
        'bg-success text-success': color === 'green',
        'bg-warning text-warning': color === 'orange',
      })"
      :default-value="color === 'indigo'"
      :key="color"
      :aria-label="color"
    >
      <CheckboxIndicator class="flex h-full w-full items-center justify-center">
        <CircleCheck class="h-5 w-5 fill-background stroke-current" />
      </CheckboxIndicator>
    </CheckboxRoot>
  </div>
</template>
