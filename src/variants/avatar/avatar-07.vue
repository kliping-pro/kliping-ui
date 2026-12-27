<script lang="ts">
export const description = "Inisial berlatar warna, empat warna berbeda."
</script>

<script setup lang="ts">
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
</script>

<template>
  <div class="grid gap-4">
    <div class="flex items-center gap-4">
      <Avatar>
        <AvatarFallback class="bg-muted-foreground text-background">C</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback class="bg-primary text-primary-foreground">
          C
        </AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback class="bg-destructive text-destructive-foreground">C</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback class="bg-info text-info-foreground">C</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback class="bg-success text-success-foreground">C</AvatarFallback>
      </Avatar>
    </div>
    <div class="flex items-center gap-4">
      <Avatar>
        <AvatarFallback class="bg-muted-foreground/25 text-muted-foreground">
          C
        </AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback class="bg-secondary text-secondary-foreground">
          C
        </AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback class="bg-destructive/10 text-destructive">
          C
        </AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback class="bg-info/10 text-info">
          C
        </AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback class="bg-success/10 text-success">
          C
        </AvatarFallback>
      </Avatar>
    </div>
  </div>
</template>
