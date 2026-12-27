<script lang="ts">
export const description = "Tumpukan avatar yang saling menindih."
</script>

<script setup lang="ts">
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import AvatarGroup from '@/variants/avatar/components/AvatarGroup.vue'
</script>

<template>
  <AvatarGroup>
    <Avatar class="-ml-2 cursor-pointer first:ml-0">
      <AvatarImage alt="@shadcn" src="/samples/avatars/avatar-23.svg" />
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
