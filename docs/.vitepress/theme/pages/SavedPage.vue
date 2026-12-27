<script setup lang="ts">
import { CheckIcon, LinkIcon, Trash2Icon, XIcon } from '@lucide/vue'
import { withBase } from 'vitepress'
import { computed, onMounted, ref } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useClipboard } from '@/composables/use-clipboard'
import PackageCommand from '../PackageCommand.vue'
import { useSaved } from '../saved'
import type { SavedEntry } from '../saved-store'
import { entryHref, groupByProject, NOTE_MAX, parseShareQuery, PROJECT_MAX, shareQuery } from '../saved-store'
import PageHeader from './PageHeader.vue'

/**
 * Halaman `/saved`: simpanan pembaca dikelompokkan per Project. Tiap item
 * membuka halaman dokumentasinya di bagian yang disimpan (`?from=saved#…`),
 * tiap Project punya satu perintah pasang dan tautan bagikan.
 *
 * Tautan bagikan (`/saved?items=a,b&project=x`) tidak pernah menimpa simpanan
 * pembaca: daftarnya ditampilkan dulu, dan baru masuk setelah "Save all".
 * `?project=x` saja (dari chip "Back to Saved") menggulir ke Project itu.
 */
const saved = useSaved()
const groups = computed(() => groupByProject(saved.entries.value as SavedEntry[]))
const projects = computed(() => groups.value.map(g => g.project).filter(Boolean))

const shared = ref<{ names: string[], project: string } | null>(null)
const sharedAdded = ref<number | null>(null)

onMounted(() => {
  shared.value = parseShareQuery(window.location.search)
  const focus = new URLSearchParams(window.location.search).get('project')
  if (!shared.value && focus) {
    requestAnimationFrame(() => document.getElementById(groupId(focus))?.scrollIntoView({ block: 'start' }))
  }
})

const groupId = (project: string) => `project-${project ? encodeURIComponent(project).replace(/%/g, '') : 'ungrouped'}`

function saveShared() {
  if (!shared.value)
    return
  sharedAdded.value = saved.addMany(shared.value.names, shared.value.project)
}

function dismissShared() {
  shared.value = null
  window.history.replaceState(null, '', withBase('/saved'))
}

const { copy, copied } = useClipboard({ copiedDuring: 1600 })
const copiedProject = ref<string | null>(null)
function share(project: string, entries: readonly SavedEntry[]) {
  copiedProject.value = project
  copy(`${window.location.origin}${withBase('/saved')}?${shareQuery(entries, project)}`)
}

const hrefOf = (entry: SavedEntry) => {
  const page = saved.pageOf(entry.name)
  return page ? withBase(entryHref(page, entry, entry.project)) : null
}

const value = (event: Event) => (event.target as HTMLInputElement).value
</script>

<template>
  <PageHeader
    title="Saved"
    description="Item yang Anda simpan, dikelompokkan per Project. Buka lagi tepat di bagian terakhir yang dibaca, lalu pasang semuanya dengan satu perintah. Tersimpan di peramban ini, tanpa login."
  />

  <div class="container-wrapper">
    <div class="container flex max-w-3xl flex-col gap-6 px-4 pb-16">
      <!-- Tautan bagikan: ditampilkan dulu, tidak langsung menimpa. -->
      <section v-if="shared" class="kliping-card flex flex-col gap-3 rounded-lg border p-4" aria-labelledby="shared-title">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h2 id="shared-title" class="font-semibold">
              Shared list<template v-if="shared.project"> · {{ shared.project }}</template>
            </h2>
            <p class="text-muted-foreground text-sm">
              {{ shared.names.length }} item{{ shared.names.length === 1 ? '' : 's' }} dari tautan yang dibagikan.
            </p>
          </div>
          <Button variant="ghost" size="icon-sm" class="size-11 sm:size-8" aria-label="Dismiss shared list" @click="dismissShared">
            <XIcon />
          </Button>
        </div>
        <ul class="flex flex-wrap gap-1.5">
          <li v-for="name in shared.names" :key="name" class="bg-muted rounded-full px-2.5 py-0.5 font-mono text-xs">
            {{ name }}
          </li>
        </ul>
        <div class="flex flex-wrap items-center gap-2">
          <Button size="sm" class="min-h-11 sm:min-h-8" @click="saveShared">
            Save all
          </Button>
          <span v-if="sharedAdded !== null" class="text-muted-foreground text-sm" role="status">
            {{ sharedAdded ? `${sharedAdded} item baru tersimpan.` : 'Semua item sudah ada di Saved Anda.' }}
          </span>
        </div>
      </section>

      <p v-if="!saved.count.value" class="text-muted-foreground kliping-card rounded-lg border p-6 text-center">
        Belum ada yang disimpan. Tekan <strong>Save</strong> di halaman komponen, block, varian, grafik,
        atau hook — bagian yang sedang Anda baca ikut tersimpan.
      </p>

      <section
        v-for="group in groups"
        :id="groupId(group.project)"
        :key="group.project || '—'"
        class="kliping-card flex scroll-mt-24 flex-col gap-3 rounded-lg border p-4"
        :aria-label="group.project || 'Ungrouped'"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-semibold">
            {{ group.project || 'Ungrouped' }}
            <span class="text-muted-foreground font-normal">· {{ group.entries.length }}</span>
          </h2>
          <Button variant="outline" size="sm" class="min-h-11 gap-1.5 shadow-none sm:min-h-8" @click="share(group.project, group.entries)">
            <CheckIcon v-if="copied && copiedProject === group.project" />
            <LinkIcon v-else />
            {{ copied && copiedProject === group.project ? 'Link copied' : 'Share' }}
          </Button>
        </div>

        <PackageCommand :command="saved.commandFor(group.entries)" class="my-0!" />

        <ul class="divide-border flex flex-col divide-y">
          <li v-for="entry in group.entries" :key="entry.name" class="flex flex-col gap-2 py-3">
            <div class="flex min-h-11 items-center gap-2 sm:min-h-8">
              <a v-if="hrefOf(entry)" :href="hrefOf(entry)!" class="font-mono text-sm font-medium underline-offset-4 hover:underline">
                {{ entry.name }}
              </a>
              <span v-else class="font-mono text-sm font-medium">{{ entry.name }}</span>
              <span v-if="entry.anchor" class="text-muted-foreground min-w-0 truncate text-xs">#{{ entry.anchor }}</span>
              <Button
                variant="ghost"
                size="icon-sm"
                class="ml-auto size-11 shrink-0 sm:size-8"
                :aria-label="`Remove ${entry.name}`"
                @click="saved.remove(entry.name)"
              >
                <Trash2Icon />
              </Button>
            </div>
            <div class="grid gap-2 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)]">
              <Input
                :model-value="entry.project ?? ''"
                :maxlength="PROJECT_MAX"
                list="saved-projects"
                placeholder="Project"
                :aria-label="`Project for ${entry.name}`"
                class="h-11 sm:h-8"
                @change="saved.setProject(entry.name, value($event))"
              />
              <Input
                :model-value="entry.note ?? ''"
                :maxlength="NOTE_MAX"
                placeholder="Note"
                :aria-label="`Note for ${entry.name}`"
                class="h-11 sm:h-8"
                @change="saved.setNote(entry.name, value($event))"
              />
            </div>
          </li>
        </ul>
      </section>

      <datalist id="saved-projects">
        <option v-for="p in projects" :key="p" :value="p" />
      </datalist>

      <div v-if="saved.count.value" class="flex justify-end">
        <Button variant="ghost" size="sm" class="min-h-11 sm:min-h-8" @click="saved.clear()">
          Clear all
        </Button>
      </div>

      <p class="text-muted-foreground text-xs">
        Belum ada project? Jalankan <code>npx kliping@latest init</code> dulu —
        <a :href="withBase('/installation')" class="underline underline-offset-4">lihat Installation</a>.
      </p>
    </div>
  </div>
</template>
