<script lang="ts">
export const description = "Garis tebal di tepi kiri, tanpa sudut membulat."
</script>

<script setup lang="ts">
import { CircleFadingArrowUpIcon } from '@lucide/vue'
import { Alert, AlertTitle } from '@/components/ui/alert'
</script>

<template>
  <div class="w-full space-y-4">
    <Alert class="rounded-none border-0 border-l-4 border-l-info bg-info/10">
      <CircleFadingArrowUpIcon class="h-4 w-4 text-info!" />
      <AlertTitle>A new version of the app is now available.</AlertTitle>
    </Alert>
    <Alert class="rounded-none border-info/30 border-l-4 border-l-info bg-info/10">
      <CircleFadingArrowUpIcon class="h-4 w-4 text-info!" />
      <AlertTitle>A new version of the app is now available.</AlertTitle>
    </Alert>
    <Alert class="border-0 border-l-4 border-l-info bg-info/10">
      <CircleFadingArrowUpIcon class="h-4 w-4 text-info!" />
      <AlertTitle>A new version of the app is now available.</AlertTitle>
    </Alert>
    <Alert class="border-info/30 border-l-4 border-l-info bg-info/10">
      <CircleFadingArrowUpIcon class="h-4 w-4 text-info!" />
      <AlertTitle>A new version of the app is now available.</AlertTitle>
    </Alert>
  </div>
</template>
