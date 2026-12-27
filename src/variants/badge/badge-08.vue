<script lang="ts">
export const description = "Titik status berwarna di depan tulisannya."
</script>

<script setup lang="ts">
import { Badge } from '@/components/ui/badge'
</script>

<template>
  <div class="flex flex-wrap items-center gap-3">
    <Badge class="gap-1.5 bg-warning/10 text-warning shadow-none hover:bg-warning/10">
      <div class="h-1.5 w-1.5 rounded-full bg-warning" /> In Progress
    </Badge>
    <Badge class="gap-1.5" variant="destructive">
      <div class="h-1.5 w-1.5 rounded-full bg-destructive" /> Blocked
    </Badge>
    <Badge class="gap-1.5 bg-success/10 text-success shadow-none hover:bg-success/10">
      <div class="h-1.5 w-1.5 rounded-full bg-success" /> Done
    </Badge>
  </div>
</template>
