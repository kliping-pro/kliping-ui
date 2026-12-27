<script lang="ts">
export const description = "Timer fokus dengan jeda pendek, jeda panjang tiap empat sesi, dan bunyi lembut yang bisa dimatikan."
</script>

<script setup lang="ts">
import FocusTimer from '@/blocks/widget-01/components/FocusTimer.vue'
</script>

<template>
  <div class="flex min-h-screen items-center justify-center px-6 py-12">
    <FocusTimer />
  </div>
</template>
