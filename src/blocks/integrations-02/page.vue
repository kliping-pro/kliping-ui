<script lang="ts">
export const description = "Daftar integrasi dengan penanda mana yang sudah tersambung."
</script>

<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const integrations = [
  {
    title: "PostHog",
    description: "PostHog is an open-source product analytics tool.",
    logo: "/samples/logos/logo-01.svg",
    status: "connected",
  },
  {
    title: "Mailchimp",
    description:
      "Marketing platform for creating, sending, and automating emails.",
    logo: "/samples/logos/logo-02.svg",
  },
  {
    title: "Webflow",
    description: "Website builder for creating and managing websites.",
    logo: "/samples/logos/logo-03.svg",
    status: "pending",
  },
  {
    title: "Stripe",
    description: "Payment processing for online businesses and platforms.",
    logo: "/samples/logos/logo-04.svg",
  },
  {
    title: "Sanity",
    description:
      "Content management system for creating and managing websites.",
    logo: "/samples/logos/logo-05.svg",
    status: "pending",
  },
  {
    title: "Zapier",
    description:
      "Automation tool for connecting and syncing data between different apps and services.",
    logo: "/samples/logos/logo-06.svg",
  },
]
</script>

<template>
  <div class="my-12 px-6 sm:my-14">
    <div class="mx-auto flex w-full max-w-md flex-col rounded-lg border bg-muted p-1 shadow-xs">
      <div class="rounded-lg border bg-card p-6">
        <h2 class="font-medium text-2xl tracking-tight">
          Our Integrations
        </h2>
        <p class="mt-1.5 text-pretty text-muted-foreground">
          Connect your favorite tools and services to your account and start
          using them in your app.
        </p>
        <div class="mx-auto mt-8 flex w-full flex-col gap-3">
          <div v-for="integration in integrations"
            class="flex items-center gap-3 rounded-lg border bg-card px-3 py-3"
            :key="integration.title"
          >
            <img
              :alt="integration.title"
              class="size-8 rounded"
              :src="integration.logo"
            />
            <h3 class="font-medium">{{ integration.title }}</h3>

            <Badge v-if="integration.status === 'connected'" class="ms-auto h-7 min-w-26 rounded-lg bg-success/10 px-3 text-success text-sm">
              Connected
            </Badge>
            <Button v-else
              class="ms-auto h-7 min-w-26"
              size="sm"
              variant="outline"
            >
              Connect <ArrowUpRight />
            </Button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
