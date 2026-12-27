<script setup lang="ts">
import { BotIcon, LayoutDashboardIcon, LayoutTemplateIcon, PaletteIcon, PlugIcon, TerminalIcon, TimerIcon, TypeIcon } from '@lucide/vue'
import HomeArt from './home/HomeArt.vue'
import HomeCard from './home/HomeCard.vue'
import HomeGrid from './home/HomeGrid.vue'
import HomeSection from './home/HomeSection.vue'

/**
 * Seksi fitur di Home — pola seksi "MCP server" shadcn.io (29 Okt 2026):
 * delapan kartu, judul dan satu baris keterangan, kotak ikon bercincin di
 * kanan bawah. Kalimat panjangnya (bento UI-11.9) tinggal sebagai tooltip.
 */
const FEATURES = [
  { id: 'template', title: 'Template Builder', text: 'Stack blocks into a page', hint: 'Stack blocks into a landing page, or drop charts and tables into a dashboard frame — then install it in one command.', href: '/builder', icon: LayoutTemplateIcon },
  { id: 'block', title: 'Block Builder', text: 'Cards on a 12-column grid', hint: 'Arrange cards and charts on a 12-column grid.', href: '/builder/block', icon: LayoutDashboardIcon },
  { id: 'typeset', title: 'Typeset', text: 'Prose styles in one CSS file', hint: 'Styles for rendered HTML and markdown, from blog posts to streaming chat.', href: '/typeset', icon: TypeIcon },
  { id: 'theme', title: 'Your theme', text: 'Accent, radius and font, once', hint: 'Pick an accent, radius and font once — every preview follows.', href: '/colors', icon: PaletteIcon },
  { id: 'cli', title: 'One command', text: 'kliping add copies the code', hint: 'kliping add copies the code into your project. It is yours to change.', href: '/cli', icon: TerminalIcon },
  { id: 'mcp', title: 'MCP server', text: 'Your agent installs from a prompt', hint: 'Browse, search and install registry items from your AI assistant.', href: '/mcp', icon: PlugIcon },
  { id: 'agents', title: 'Ready for agents', text: 'llms.txt, rules and recipes', hint: 'llms.txt, rules, guides and recipes your coding agent can follow — every example compiles.', href: '/mcp#tanpa-mcp-llms-txt', icon: BotIcon },
  { id: 'widgets', title: 'Widgets', text: 'Timers beside the docs', hint: 'Focus timer, water and routines that live beside the docs.', href: '/explore/pop', icon: TimerIcon },
] as const
</script>

<template>
  <HomeSection id="home-features" title="Everything around the components" lead="Tools to put the pieces together," text="and docs your agent can read.">
    <HomeGrid :count="FEATURES.length">
      <HomeCard v-for="f in FEATURES" :key="f.id" :data-feature="f.id" :title="f.title" :subtitle="f.text" :hint="f.hint" :href="f.href">
        <HomeArt kind="tile">
          <component :is="f.icon" class="home-tile-icon" :stroke-width="1.5" />
        </HomeArt>
      </HomeCard>
    </HomeGrid>
  </HomeSection>
</template>
