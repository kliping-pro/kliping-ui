<script lang="ts">
export const description = "Daftar rutinitas pagi dan malam yang dicentang tiap hari — skincare, peregangan, atau jeda layar."
</script>

<script setup lang="ts">
import RoutineChecklist from '@/blocks/widget-04/components/RoutineChecklist.vue'
</script>

<template>
  <div class="flex min-h-screen items-center justify-center px-6 py-12">
    <RoutineChecklist />
  </div>
</template>
