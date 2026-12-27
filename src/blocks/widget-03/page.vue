<script lang="ts">
export const description = "Pencatat air minum harian dengan target sendiri, grafik per jam, dan pengingat lembut yang bisa dinyalakan."
</script>

<script setup lang="ts">
import WaterTracker from '@/blocks/widget-03/components/WaterTracker.vue'
</script>

<template>
  <div class="flex min-h-screen items-center justify-center px-6 py-12">
    <WaterTracker />
  </div>
</template>
