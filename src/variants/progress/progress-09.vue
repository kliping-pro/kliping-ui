<script lang="ts">
export const description = "Angka di tengahnya diberi tanda persen."
</script>

<script setup lang="ts">
import { ref } from 'vue'
import { Slider } from '@/components/ui/slider'
import CircularProgress from '@/variants/progress/components/CircularProgress.vue'

const progress = ref([13])

</script>

<template>
  <div class="mx-auto flex w-full max-w-xs flex-col items-center">
    <CircularProgress
      label-class="text-xl font-bold"
      :render-label="(progress) => `${progress}%`"
      showLabel
      :size="120"
      :stroke-width="10"
      :value="progress[0]"
    />
    <Slider aria-label="Value"
      class="mt-6"
      v-model="progress"
      :max="100"
      :step="1"
    />
  </div>
</template>
