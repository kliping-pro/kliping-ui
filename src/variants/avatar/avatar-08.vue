<script lang="ts">
export const description = "Empat bentuk sudut, dari persegi sampai bulat penuh."
</script>

<script setup lang="ts">
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
</script>

<template>
  <div class="grid gap-5">
    <div class="flex items-center gap-4">
      <Avatar class="rounded-none">
        <AvatarFallback class="rounded-none bg-primary text-primary-foreground">
          A
        </AvatarFallback>
      </Avatar>
      <Avatar class="rounded-md">
        <AvatarFallback class="rounded-lg bg-primary text-primary-foreground">
          A
        </AvatarFallback>
      </Avatar>
      <Avatar class="rounded-full">
        <AvatarFallback class="rounded-full bg-primary text-primary-foreground">
          A
        </AvatarFallback>
      </Avatar>
    </div>
    <div class="flex items-center gap-4">
      <Avatar class="rounded-none">
        <AvatarFallback class="rounded-none bg-secondary text-secondary-foreground">
          A
        </AvatarFallback>
      </Avatar>
      <Avatar class="rounded-md">
        <AvatarFallback class="rounded-lg bg-secondary text-secondary-foreground">
          A
        </AvatarFallback>
      </Avatar>
      <Avatar class="rounded-full">
        <AvatarFallback class="rounded-full bg-secondary text-secondary-foreground">
          A
        </AvatarFallback>
      </Avatar>
    </div>
  </div>
</template>
