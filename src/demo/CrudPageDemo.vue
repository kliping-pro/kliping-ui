<script setup lang="ts">
// Resep CRUD untuk agen (`llms/recipes/crud-page.md`, D1 KLIPING-ROADMAP-AUTOMATION.md).
// Polanya sama dengan `src/pages/ItemsPage.vue` di starter kliping-projects —
// bedanya data di memori (tanpa Supabase) supaya demo ini bisa diuji di sini.
import { InboxIcon, MoreHorizontalIcon, PlusIcon, SearchIcon } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'

// 1. Entity: type, status list with labels, the draft the form edits, validation.
const STATUSES = ['todo', 'doing', 'done'] as const
type Status = typeof STATUSES[number]
const STATUS_LABELS: Record<Status, string> = { todo: 'To do', doing: 'In progress', done: 'Done' }
const STATUS_VARIANT: Record<Status, 'outline' | 'secondary' | 'default'> = { todo: 'outline', doing: 'secondary', done: 'default' }

interface Item {
  id: string
  title: string
  notes: string
  status: Status
}
type Draft = Omit<Item, 'id'>
type DraftErrors = Partial<Record<keyof Draft, string>>
const emptyDraft = (): Draft => ({ title: '', notes: '', status: 'todo' })

function validate(draft: Draft): DraftErrors {
  const errors: DraftErrors = {}
  if (!draft.title.trim())
    errors.title = 'Enter a title.'
  else if (draft.title.trim().length > 120)
    errors.title = 'Keep the title under 120 characters.'
  return errors
}

// 2. Data: load / create / update / remove. Replace the bodies with your API calls.
const items = ref<Item[]>([])
const loading = ref(true)
const error = ref('')
const wait = () => new Promise(resolve => setTimeout(resolve, 400))

async function load() {
  loading.value = true
  error.value = ''
  await wait()
  items.value = [
    { id: '1', title: 'Write the launch post', notes: 'Draft and share for review.', status: 'doing' },
    { id: '2', title: 'Invite beta users', notes: '', status: 'todo' },
    { id: '3', title: 'Set up analytics', notes: 'Page views and sign-ups.', status: 'done' },
  ]
  loading.value = false
}
onMounted(load)

// 3. List: search + status filter, computed from the loaded rows.
const search = ref('')
const statusFilter = ref<Status | 'all'>('all')
const shown = computed(() => items.value.filter(item =>
  (statusFilter.value === 'all' || item.status === statusFilter.value)
  && item.title.toLowerCase().includes(search.value.trim().toLowerCase())))

// 4. Create and edit share one dialog.
const editing = ref<Item | null>(null)
const open = ref(false)
const draft = ref<Draft>(emptyDraft())
const errors = ref<DraftErrors>({})
const saving = ref(false)

function openNew() {
  editing.value = null
  draft.value = emptyDraft()
  errors.value = {}
  open.value = true
}
function openEdit(item: Item) {
  editing.value = item
  draft.value = { title: item.title, notes: item.notes, status: item.status }
  errors.value = {}
  open.value = true
}
async function save() {
  errors.value = validate(draft.value)
  if (Object.keys(errors.value).length)
    return
  saving.value = true
  await wait()
  const row = { ...draft.value, title: draft.value.title.trim() }
  const current = editing.value
  if (current)
    items.value = items.value.map(i => (i.id === current.id ? { ...i, ...row } : i))
  else
    items.value = [{ id: crypto.randomUUID(), ...row }, ...items.value]
  saving.value = false
  open.value = false
  toast.success(current ? 'Saved' : 'Added')
}

// 5. Delete asks first.
const deleting = ref<Item | null>(null)
function confirmDelete() {
  const item = deleting.value
  deleting.value = null
  if (!item)
    return
  items.value = items.value.filter(i => i.id !== item.id)
  toast.success(`Deleted “${item.title}”`)
}
</script>

<template>
  <div class="flex w-full flex-col gap-4">
    <div class="flex flex-wrap items-center gap-2">
      <div class="relative min-w-48 flex-1">
        <SearchIcon class="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <Input v-model="search" type="search" placeholder="Search items…" aria-label="Search items" class="pl-8" />
      </div>
      <Select v-model="statusFilter">
        <SelectTrigger class="w-40" aria-label="Filter by status">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            All statuses
          </SelectItem>
          <SelectItem v-for="s in STATUSES" :key="s" :value="s">
            {{ STATUS_LABELS[s] }}
          </SelectItem>
        </SelectContent>
      </Select>
      <Button @click="openNew">
        <PlusIcon />
        New item
      </Button>
    </div>

    <Alert v-if="error" variant="destructive">
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <Card class="py-0">
      <CardContent class="p-0">
        <div v-if="loading" class="flex flex-col gap-2 p-4" aria-busy="true" aria-label="Loading items">
          <Skeleton v-for="n in 3" :key="n" class="h-10 w-full" />
        </div>
        <Empty v-else-if="!items.length">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <InboxIcon />
            </EmptyMedia>
            <EmptyTitle>No items yet</EmptyTitle>
            <EmptyDescription>Add your first item to get started.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button @click="openNew">
              <PlusIcon />
              New item
            </Button>
          </EmptyContent>
        </Empty>
        <Table v-else>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Status</TableHead>
              <TableHead class="w-12">
                <span class="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="item in shown" :key="item.id">
              <TableCell class="max-w-64">
                <button type="button" class="truncate text-left font-medium hover:underline" @click="openEdit(item)">
                  {{ item.title }}
                </button>
                <p v-if="item.notes" class="text-muted-foreground truncate text-xs">
                  {{ item.notes }}
                </p>
              </TableCell>
              <TableCell>
                <Badge :variant="STATUS_VARIANT[item.status]">
                  {{ STATUS_LABELS[item.status] }}
                </Badge>
              </TableCell>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger as-child>
                    <Button variant="ghost" size="icon" :aria-label="`Actions for ${item.title}`">
                      <MoreHorizontalIcon />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem @select="openEdit(item)">
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" @select="deleting = item">
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
            <TableRow v-if="!shown.length">
              <TableCell :colspan="3" class="text-muted-foreground py-8 text-center">
                Nothing matches the filter.
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>

    <Dialog v-model:open="open">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{{ editing ? 'Edit item' : 'New item' }}</DialogTitle>
          <DialogDescription>Fields marked * are required.</DialogDescription>
        </DialogHeader>
        <form id="item-form" class="flex flex-col gap-4" novalidate @submit.prevent="save">
          <div class="flex flex-col gap-2">
            <Label for="item-title">Title *</Label>
            <Input id="item-title" v-model="draft.title" :aria-invalid="!!errors.title" aria-describedby="item-title-error" />
            <p v-if="errors.title" id="item-title-error" class="text-destructive text-sm">
              {{ errors.title }}
            </p>
          </div>
          <div class="flex flex-col gap-2">
            <Label for="item-notes">Notes</Label>
            <Textarea id="item-notes" v-model="draft.notes" rows="3" />
          </div>
          <div class="flex flex-col gap-2">
            <Label for="item-status">Status</Label>
            <Select v-model="draft.status">
              <SelectTrigger id="item-status" class="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="s in STATUSES" :key="s" :value="s">
                  {{ STATUS_LABELS[s] }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" @click="open = false">
            Cancel
          </Button>
          <Button type="submit" form="item-form" :disabled="saving">
            {{ saving ? 'Saving…' : 'Save' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog :open="!!deleting" @update:open="(value) => !value && (deleting = null)">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete “{{ deleting?.title }}”?</DialogTitle>
          <DialogDescription>This cannot be undone.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" @click="deleting = null">
            Cancel
          </Button>
          <Button variant="destructive" @click="confirmDelete">
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
