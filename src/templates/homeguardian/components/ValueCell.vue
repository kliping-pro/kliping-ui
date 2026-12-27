<script setup lang="ts">
import { CheckIcon, XIcon } from '@lucide/vue'
import { TableCell } from '@/components/ui/table'

const { value } = defineProps<{ value: boolean | string }>()
</script>

<template>
  <TableCell class="text-center">
    <CheckIcon v-if="value" class="text-success mx-auto" />
    <XIcon v-else class="text-destructive mx-auto" />
  </TableCell>
</template>
