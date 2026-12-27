<script setup lang="ts">
import { Spinner } from '@/components/ui/spinner'
</script>

<template>
  <div class="flex items-center gap-6">
    <Spinner class="size-6 text-destructive" />
    <Spinner class="size-6 text-success" />
    <Spinner class="size-6 text-info" />
    <Spinner class="size-6 text-warning" />
    <Spinner class="size-6 text-chart-4" />
  </div>
</template>
