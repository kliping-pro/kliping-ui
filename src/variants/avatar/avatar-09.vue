<script lang="ts">
export const description = "Ikon sebagai cadangan, bukan inisial."
</script>

<script setup lang="ts">
import { BuildingIcon, StoreIcon, UserRoundIcon } from '@lucide/vue'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
</script>

<template>
  <div class="grid gap-5">
    <div class="flex items-center gap-4">
      <Avatar>
        <AvatarFallback class="bg-secondary text-secondary-foreground">
          C
        </AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback class="bg-secondary text-secondary-foreground">
          CN
        </AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback class="bg-secondary text-secondary-foreground">
          <UserRoundIcon class="size-4.5" />
        </AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback class="bg-secondary text-secondary-foreground">
          <BuildingIcon class="size-4.5" />
        </AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback class="bg-secondary text-secondary-foreground">
          <StoreIcon class="size-4.5" />
        </AvatarFallback>
      </Avatar>
    </div>
  </div>
</template>
