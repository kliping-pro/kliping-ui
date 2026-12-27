<script lang="ts">
export const description = "Tiga warna berbeda saat menyala."
</script>

<script setup lang="ts">
import { Switch } from '@/components/ui/switch'
</script>

<template>
  <div class="flex items-center gap-3">
    <Switch aria-label="Primary" :default-value="true" />
    <Switch aria-label="Success" class="data-[state=checked]:bg-success" :default-value="true" />
    <Switch aria-label="Neutral" class="data-[state=checked]:bg-primary" :default-value="true" />
    <Switch aria-label="Destructive" class="data-[state=checked]:bg-destructive" :default-value="true" />
  </div>
</template>
