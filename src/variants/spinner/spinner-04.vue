<script lang="ts">
export const description = "Empat warna berbeda."
</script>

<script setup lang="ts">
import { Loader2Icon } from '@lucide/vue'
</script>

<template>
  <div class="flex flex-wrap gap-4">
    <Loader2Icon class="animate-spin" />
    <Loader2Icon class="animate-spin text-success" />
    <Loader2Icon class="animate-spin text-primary" />
    <Loader2Icon class="animate-spin text-destructive" />
  </div>
</template>
