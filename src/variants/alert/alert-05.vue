<script lang="ts">
export const description = "Nada biru langit, untuk kabar yang sekadar memberi tahu."
</script>

<script setup lang="ts">
import { InfoIcon } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
</script>

<template>
  <Alert class="border-info/50 text-info [&>svg]:text-info">
    <InfoIcon class="size-4" />
    <AlertTitle>Important Information</AlertTitle>
    <AlertDescription class="text-info">
      Make sure to review the recent updates before proceeding.
    </AlertDescription>
  </Alert>
</template>
