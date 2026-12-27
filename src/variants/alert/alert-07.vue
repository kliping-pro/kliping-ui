<script lang="ts">
export const description = "Latar berwarna tanpa garis tepi, empat nada sekaligus."
</script>

<script setup lang="ts">
import { CircleFadingArrowUpIcon, OctagonAlert, ShieldAlert } from '@lucide/vue'
import { Alert, AlertTitle } from '@/components/ui/alert'
</script>

<template>
  <div class="w-full space-y-4">
    <Alert class="border-none bg-success/10 text-success">
      <CircleFadingArrowUpIcon class="size-4" />
      <AlertTitle>Your action has been completed successfully.</AlertTitle>
    </Alert>
    <Alert class="border-none bg-info/10 text-info">
      <CircleFadingArrowUpIcon class="size-4" />
      <AlertTitle>A new version of the app is now available.</AlertTitle>
    </Alert>
    <Alert class="border-none bg-warning/10 text-warning">
      <ShieldAlert class="size-4" />
      <AlertTitle>Changes will overwrite existing data.</AlertTitle>
    </Alert>
    <Alert class="border-none bg-destructive/10 text-destructive dark:bg-destructive/10">
      <OctagonAlert class="size-4" />
      <AlertTitle>
        Unable to process your request. Please try again later.
      </AlertTitle>
    </Alert>
  </div>
</template>
