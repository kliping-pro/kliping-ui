<script lang="ts">
export const description = "Tumpukan yang dipotong, sisanya diringkas jadi angka."
</script>

<script setup lang="ts">
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import AvatarGroup from '@/variants/avatar/components/AvatarGroup.vue'
</script>

<template>
  <AvatarGroup class="flex items-center" :max="3">
    <Avatar class="-ml-2 cursor-pointer first:ml-0">
      <AvatarImage alt="@shadcn" src="/samples/avatars/avatar-24.svg" />
      <AvatarFallback class="bg-primary text-primary-foreground">CN</AvatarFallback>
    </Avatar>
    <Avatar class="-ml-2 cursor-pointer first:ml-0">
      <AvatarFallback class="bg-success text-success-foreground">CN</AvatarFallback>
    </Avatar>
    <Avatar class="-ml-2 cursor-pointer first:ml-0">
      <AvatarFallback class="bg-destructive text-destructive-foreground">AB</AvatarFallback>
    </Avatar>
    <Avatar class="-ml-2 cursor-pointer first:ml-0">
      <AvatarFallback class="bg-primary text-primary-foreground">VK</AvatarFallback>
    </Avatar>
    <Avatar class="-ml-2 cursor-pointer first:ml-0">
      <AvatarFallback class="bg-warning text-warning-foreground">RS</AvatarFallback>
    </Avatar>
  </AvatarGroup>
</template>
