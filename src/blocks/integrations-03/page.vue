<script lang="ts">
export const description = "Petak kartu integrasi dengan badge status di tiap kartu."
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
    status: "pending",
  },
  {
    title: "Notion",
    description:
      "Note-taking and project management tool for organizing ideas, tasks, and documents.",
    logo: "/samples/logos/logo-03.svg",
    status: "pending",
  },
  {
    title: "Stripe",
    description: "Payment processing for online businesses and platforms.",
    logo: "/samples/logos/logo-04.svg",
    status: "pending",
  },
  {
    title: "Resend",
    description: "Email platform for developers to send, track, and manage.",
    logo: "/samples/logos/logo-05.svg",
    status: "pending",
  },
  {
    title: "Zapier",
    description:
      "Automation tool for connecting and syncing data between different apps and services.",
    logo: "/samples/logos/logo-06.svg",
    status: "pending",
  },
  {
    title: "Cal.com",
    description:
      "Calendar booking tool for scheduling meetings and appointments.",
    logo: "/samples/logos/logo-07.svg",
    status: "pending",
  },
  {
    title: "Linear",
    description: "Project management tool for tracking tasks and projects.",
    logo: "/samples/logos/logo-08.svg",
    status: "connected",
  },
  {
    title: "Plausible",
    description:
      "Analytics tool for tracking website traffic and user behavior.",
    logo: "/samples/logos/logo-01.svg",
    status: "pending",
  },
  {
    title: "Webflow",
    description: "Website builder for creating and managing websites.",
    logo: "/samples/logos/logo-02.svg",
    status: "pending",
  },
  {
    title: "Sanity",
    description:
      "Content management system for creating and managing websites.",
    logo: "/samples/logos/logo-03.svg",
    status: "pending",
  },
  {
    title: "Clerk",
    description: "Authentication for your website and application.",
    logo: "/samples/logos/logo-04.svg",
    status: "pending",
  },
]
</script>

<template>
  <div class="mx-auto flex max-w-7xl flex-col px-6 py-12 sm:py-14">
    <h2 class="text-center font-medium text-4xl tracking-[-0.04em] sm:text-[2.75rem]">
      Connect your tools
    </h2>
    <p class="mt-3 text-pretty text-center text-muted-foreground text-xl -tracking-[0.01em] sm:text-2xl">
      Connect your favorite tools and services to your account
    </p>
    <div class="mt-12 grid grid-cols-1 gap-5 sm:mt-16 sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="integration in integrations"
        class="flex items-center gap-4 rounded-lg border border-border/85 bg-card pe-4 shadow-xs"
        :key="integration.title"
      >
        <div class="border-e border-dashed p-4">
          <img
            :alt="integration.title"
            class="size-8 rounded"
            :src="integration.logo"
          />
        </div>
        <h3 class="font-medium text-lg">{{ integration.title }}</h3>

        <Badge v-if="integration.status === 'connected'" class="ms-auto h-7 min-w-26 rounded-lg bg-success/10 px-3 text-success text-sm">
          Connected
        </Badge>
        <Button v-else class="ms-auto h-7.5" size="sm" variant="outline">
          Connect <ArrowUpRight />
        </Button>
      </div>
    </div>
  </div>
</template>
