<script lang="ts">
export const description = "Tiga warna berbeda saat terpilih."
</script>

<script setup lang="ts">
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
</script>

<template>
  <div class="flex justify-center">
    <RadioGroup class="flex items-center gap-3" defaultValue="indigo">
      <div class="flex items-center space-x-2">
        <RadioGroupItem
          class="border-success data-checked:border-success data-checked:bg-success"
          id="color-green"
          value="green"
        />
        <Label for="color-green">Green</Label>
      </div>
      <div class="flex items-center space-x-2">
        <RadioGroupItem
          class="border-primary data-checked:border-primary data-checked:bg-primary"
          id="color-indigo"
          value="indigo"
        />
        <Label for="color-indigo">Indigo</Label>
      </div>
      <div class="flex items-center space-x-2">
        <RadioGroupItem
          class="border-destructive data-checked:border-destructive data-checked:bg-destructive"
          id="color-rose"
          value="rose"
        />
        <Label for="color-rose">Rose</Label>
      </div>
    </RadioGroup>
  </div>
</template>
