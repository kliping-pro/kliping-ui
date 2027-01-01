<script setup lang="ts">
import { PlusIcon } from '@lucide/vue'
import { computed, ref, useId } from 'vue'
import HomeSection from './HomeSection.vue'

/**
 * FAQ di Home — pola "Frequently asked questions" shadcn.io (30 Okt): kategori
 * di kolom kiri (dengan jumlah), pertanyaan bernomor di kanan, jawaban dibuka
 * satu per satu. Jawaban ditulis dari keadaan situs sekarang; Pro belum dijual,
 * jadi jawabannya mengatakan itu, bukan menjanjikan isi atau harga.
 */
const FAQ = [
  {
    id: 'about',
    name: 'About',
    items: [
      { q: 'What is Kliping?', a: 'A registry of Vue components, blocks, variants, templates, hooks and charts. One command copies the code into your project, and from then on it is yours to change.' },
      { q: 'Is this the official shadcn-vue?', a: 'No. Kliping is an independent project. It follows the same copy-the-code idea and CLI conventions, and credits every source it builds on at /credits.' },
      { q: 'How do I install a component?', a: 'Two commands: the first sets up your project, the second copies a component into your components folder with what it depends on, `npx kliping@latest init`, then `npx kliping@latest add button`' },
      { q: 'Do I need an account?', a: 'No. Every free item installs without signing in. Saved items and your theme stay in your browser.' },
    ],
  },
  {
    id: 'stacks',
    name: 'Stacks',
    items: [
      { q: 'Which frameworks does it work with?', a: 'Vue 3 projects on Vite, Nuxt, Astro, and Laravel with Inertia. Each one has an installation guide.' },
      { q: 'Which styling does it use?', a: 'Tailwind CSS, with colours, radius and fonts read from CSS variables, so one theme applies to every item.' },
      { q: 'Can my AI agent install items?', a: 'Yes. `kliping mcp` lets assistants such as Claude Code, Cursor and VS Code search and install items, and `llms.txt` describes every item for agents without MCP.' },
    ],
  },
  {
    id: 'accessibility',
    name: 'Accessibility',
    items: [
      { q: 'Are the components accessible?', a: 'Interactive components are built on Reka UI primitives, which handle focus, keyboard and ARIA. Pages of components with keyboard support list their keyboard interactions.' },
      { q: 'How is accessibility checked?', a: 'The site is checked with axe (WCAG 2.1 AA) across its pages; a new serious or critical problem fails the check.' },
      { q: 'Does dark mode work everywhere?', a: 'Items take their colours from theme tokens, so light and dark mode follow your theme.' },
    ],
  },
  {
    id: 'pricing',
    name: 'Pricing',
    items: [
      { q: 'What\'s free?', a: 'Components, blocks, variants, hooks and charts, under the MIT License. Templates keep the license of their source, shown on each template.' },
      { q: 'What does Pro add?', a: 'Pro is not on sale yet. It will offer complete Vue and Supabase starter projects, each reviewed before it is listed.' },
      { q: 'Can I use Pro in commercial projects?', a: 'Pro projects will come with a Personal or a Team license, and the terms will be published before anything goes on sale. The free MIT items can be used commercially today.' },
    ],
  },
]

const active = ref(FAQ[0].id)
const open = ref<number | null>(null)
const category = computed(() => FAQ.find(c => c.id === active.value) ?? FAQ[0])
const uid = useId()

function choose(id: string) {
  active.value = id
  open.value = null
}
</script>

<template>
  <HomeSection
    id="home-faq"
    title="Frequently asked questions"
    lead="What Kliping is, where it runs,"
    text="and what Pro will add."
  >
    <div class="home-faq">
      <div class="home-faq-categories" role="group" aria-label="Question categories">
        <button
          v-for="c in FAQ"
          :key="c.id"
          type="button"
          class="home-faq-category"
          :aria-pressed="active === c.id"
          @click="choose(c.id)"
        >
          <span>{{ c.name }}</span>
          <span class="home-faq-count">{{ c.items.length }}</span>
        </button>
      </div>
      <div class="home-faq-questions">
        <div v-for="(item, i) in category.items" :key="item.q" class="home-faq-item">
          <h3>
            <button
              :id="`${uid}-q-${i}`"
              type="button"
              class="home-faq-question"
              :aria-expanded="open === i"
              :aria-controls="`${uid}-a-${i}`"
              @click="open = open === i ? null : i"
            >
              <span class="home-faq-number">{{ String(i + 1).padStart(2, '0') }}</span>
              <span class="flex-1">{{ item.q }}</span>
              <PlusIcon class="home-faq-plus" aria-hidden="true" />
            </button>
          </h3>
          <div
            v-show="open === i"
            :id="`${uid}-a-${i}`"
            role="region"
            :aria-labelledby="`${uid}-q-${i}`"
            class="home-faq-answer"
          >
            <template v-for="(part, k) in item.a.split('`')" :key="k">
              <code v-if="k % 2" class="home-faq-code">{{ part }}</code>
              <template v-else>{{ part }}</template>
            </template>
          </div>
        </div>
      </div>
    </div>
  </HomeSection>
</template>
