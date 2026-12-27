<script lang="ts">
export const description = "Nada lembut: warnanya tetap, isinya lebih tipis."
</script>

<script setup lang="ts">
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
</script>

<template>
  <div class="flex justify-center">
    <RadioGroup class="flex items-center gap-3" defaultValue="default">
      <div class="flex items-center space-x-2">
        <RadioGroupItem
          class="border-primary data-checked:border-primary data-checked:bg-primary"
          id="variant-default"
          value="default"
        />
        <Label for="variant-default">Default</Label>
      </div>
      <div class="flex items-center space-x-2">
        <RadioGroupItem
          class="border-primary border-none bg-secondary data-checked:bg-secondary [&_[data-slot=radio-group-indicator]_span]:bg-primary"
          id="variant-soft"
          value="soft"
        />
        <Label for="variant-soft">Soft</Label>
      </div>
    </RadioGroup>
  </div>
</template>
