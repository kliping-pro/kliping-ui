<script lang="ts">
export const description = "Menempel di baris menu, menandai yang baru dan yang percobaan."
</script>

<script setup lang="ts">
import { CheckIcon, FlaskConicalIcon, SparklesIcon } from '@lucide/vue'
import { Badge } from '@/components/ui/badge'

const features = [
  {
    title: "Unlimited Projects",
  },
  {
    title: "Custom Integrations",
    isNew: true,
  },
  {
    title: "Advanced Analytics",
    isExperimental: true,
  },
  {
    title: "Priority Support",
  },
  {
    title: "Team Collaboration",
  },
]
</script>

<template>
  <ul class="space-y-2.5">
    <li v-for="feature in features" class="flex items-center gap-2 text-sm" :key="feature.title">
      <CheckIcon class="size-4" />
      {{ feature.title }}
      <Badge v-if="feature.isExperimental"
        class="ms-1 border-warning/30 bg-warning/10 text-warning"
        variant="outline"
      >
        <FlaskConicalIcon /> Experimental
      </Badge>
      <Badge v-if="feature.isNew"
        class="ms-1 border-info/30 bg-info/10 text-info"
        variant="outline"
      >
        <SparklesIcon /> New
      </Badge>
    </li>
  </ul>
</template>
