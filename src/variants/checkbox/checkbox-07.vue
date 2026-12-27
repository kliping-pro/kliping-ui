<script lang="ts">
export const description = "Tiga warna berbeda saat tercentang."
</script>

<script setup lang="ts">
import { Checkbox } from '@/components/ui/checkbox'
</script>

<template>
  <div class="flex items-center space-x-2">
    <Checkbox aria-label="Primary" :default-value="true" />
    <Checkbox aria-label="Destructive"
      class="data-[state=checked]:border-destructive data-[state=checked]:bg-destructive data-[state=checked]:text-destructive-foreground"
      :default-value="true"
    />
    <Checkbox aria-label="Info"
      class="data-[state=checked]:border-info data-[state=checked]:bg-info data-[state=checked]:text-info-foreground"
      :default-value="true"
    />
    <Checkbox aria-label="Success"
      class="data-[state=checked]:border-success data-[state=checked]:bg-success data-[state=checked]:text-success-foreground"
      :default-value="true"
    />
  </div>
</template>
