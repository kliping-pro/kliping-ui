<script lang="ts">
export const description = "Nada hijau, untuk yang berhasil."
</script>

<script setup lang="ts">
import { CircleCheckBigIcon } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
</script>

<template>
  <Alert class="border-success/50 text-success [&>svg]:text-success">
    <CircleCheckBigIcon class="size-4" />
    <AlertTitle>Operation Successful</AlertTitle>
    <AlertDescription class="text-success">
      Your action has been completed successfully
    </AlertDescription>
  </Alert>
</template>
