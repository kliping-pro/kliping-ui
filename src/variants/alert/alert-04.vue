<script lang="ts">
export const description = "Nada kuning, untuk yang perlu dipertimbangkan dulu."
</script>

<script setup lang="ts">
import { AlertTriangleIcon } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
</script>

<template>
  <Alert class="border-warning/50 text-warning [&>svg]:text-warning">
    <AlertTriangleIcon class="size-4" />
    <AlertTitle>Proceed with Caution</AlertTitle>
    <AlertDescription class="text-warning">
      This action might have unintended consequences.
    </AlertDescription>
  </Alert>
</template>
