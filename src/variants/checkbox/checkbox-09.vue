<script lang="ts">
export const description = "Ikon pilihan sendiri menggantikan centangnya."
</script>

<script setup lang="ts">
import { BookmarkIcon, Heart, StarIcon } from '@lucide/vue'
import Checkbox from '@/variants/checkbox/components/Checkbox.vue'
</script>

<template>
  <div class="flex items-center space-x-3">
    <Checkbox aria-label="Like" :default-value="true">
      <Heart />
      <template #checked>
        <Heart class="fill-destructive stroke-destructive" />
      </template>
    </Checkbox>
    <Checkbox aria-label="Bookmark" :default-value="true">
      <BookmarkIcon />
      <template #checked>
        <BookmarkIcon class="fill-primary" />
      </template>
    </Checkbox>
    <Checkbox aria-label="Star" :default-value="true">
      <StarIcon />
      <template #checked>
        <StarIcon class="fill-foreground stroke-foreground" />
      </template>
    </Checkbox>
  </div>
</template>
