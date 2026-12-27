<script lang="ts">
export const description = "Tiga ukuran, dari kecil sampai besar."
</script>

<script setup lang="ts">
import { Checkbox } from '@/components/ui/checkbox'
</script>

<template>
  <div class="flex items-center space-x-2">
    <Checkbox aria-label="Small" :default-value="true" />
    <Checkbox aria-label="Medium"
      class="h-5 w-5 data-[state=checked]:border-destructive data-[state=checked]:bg-destructive data-[state=checked]:text-destructive-foreground"
      :default-value="true"
    />
    <Checkbox aria-label="Large"
      class="h-6 w-6 data-[state=checked]:border-info data-[state=checked]:bg-info data-[state=checked]:text-info-foreground"
      :default-value="true"
    />
    <Checkbox aria-label="Extra large"
      class="h-7 w-7 data-[state=checked]:border-success data-[state=checked]:bg-success data-[state=checked]:text-success-foreground"
      :default-value="true"
    />
  </div>
</template>
