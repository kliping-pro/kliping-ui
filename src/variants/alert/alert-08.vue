<script lang="ts">
export const description = "Latar berwarna beserta garis tepi senadanya."
</script>

<script setup lang="ts">
import { CircleFadingArrowUpIcon, OctagonAlert, ShieldAlert } from '@lucide/vue'
import { Alert, AlertTitle } from '@/components/ui/alert'
</script>

<template>
  <div class="w-full space-y-4">
    <Alert class="border-success/50 bg-success/10 text-success">
      <CircleFadingArrowUpIcon class="size-4" />
      <AlertTitle>Your action has been completed successfully.</AlertTitle>
    </Alert>
    <Alert class="border-info/50 bg-info/10 text-info">
      <CircleFadingArrowUpIcon class="size-4" />
      <AlertTitle>A new version of the app is now available.</AlertTitle>
    </Alert>
    <Alert class="border-warning/50 bg-warning/10 text-warning">
      <ShieldAlert class="size-4" />
      <AlertTitle>Changes will overwrite existing data.</AlertTitle>
    </Alert>
    <Alert class="border-destructive/30 bg-destructive/10 text-destructive dark:border-destructive/50 dark:bg-destructive/10">
      <OctagonAlert class="size-4" />
      <AlertTitle>
        Unable to process your request. Please try again later.
      </AlertTitle>
    </Alert>
  </div>
</template>
