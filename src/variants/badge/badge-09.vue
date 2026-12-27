<script lang="ts">
export const description = "Titik status, dengan garis tepi senada latarnya."
</script>

<script setup lang="ts">
import { Badge } from '@/components/ui/badge'
</script>

<template>
  <div class="flex flex-wrap items-center gap-3">
    <Badge class="gap-1.5 border-warning/40 bg-warning/10 text-warning shadow-none hover:bg-warning/10">
      <div class="size-1.5 rounded-full bg-warning" /> In Progress
    </Badge>
    <Badge class="gap-1.5 border-destructive/30" variant="destructive">
      <div class="size-1.5 rounded-full bg-destructive" /> Blocked
    </Badge>
    <Badge class="gap-1.5 border-success/40 bg-success/10 text-success shadow-none hover:bg-success/10">
      <div class="size-1.5 rounded-full bg-success" /> Done
    </Badge>
  </div>
</template>
