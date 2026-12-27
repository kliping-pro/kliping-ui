# CRUD page

> One page to list, search, filter, create, edit and delete records of one entity — with loading, empty and error states, a dialog form, delete confirmation and toasts. The complete example below is a tested demo in the Kliping repo; the Kliping MVP starter's `src/pages/ItemsPage.vue` follows the same structure with Supabase.

## Install

```bash
npx kliping@latest add alert badge button card dialog dropdown-menu empty input label select skeleton sonner table textarea
```

Render `<Toaster />` (from `@/components/ui/sonner`) once in `App.vue`, and import `toast` from `vue-sonner` where you show one.

## Structure

1. **Entity** — a type, a list of statuses with labels (UI text lives here, not in the template), the draft the form edits, and a `validate(draft)` that returns one message per invalid field.
2. **Data** — `items`, `loading`, `error` refs and `load` / create / update / remove functions. Only these talk to the API; the page never calls it directly. Set `error` from a failed request and show it in an `Alert variant="destructive"`.
3. **Toolbar** — a search `Input` (with `aria-label`), a status `Select` (with an "All" option), and the primary "New …" `Button` on the right. Filtering is a `computed` over the loaded rows.
4. **List** — inside `Card class="py-0"` > `CardContent class="p-0"`, exactly one of:
   - loading: a few `Skeleton class="h-10 w-full"` rows;
   - no records at all: `Empty` with an icon, a title, one sentence, and the "New …" button;
   - otherwise a `Table`; the title cell opens the edit dialog; the last column is a row-action `DropdownMenu` (Edit, Delete with `variant="destructive"`) whose trigger is an icon `Button` with an `aria-label` naming the row; when the filter matches nothing, one full-width row says so.
5. **Create / edit dialog** — one `Dialog` for both (`editing` is `null` when creating). The `<form id="…">` sits in `DialogContent`; the footer's submit button points at it with `form="…"`. Every field has a `Label for`; an invalid field gets `aria-invalid` and a message linked with `aria-describedby`. Disable the submit button while saving and show "Saving…".
6. **Delete confirmation** — a second small `Dialog`: title "Delete “…”?", description "This cannot be undone.", Cancel (`outline`) and Delete (`destructive`).
7. **Feedback** — `toast.success('Added' | 'Saved' | 'Deleted “…”')` after each change succeeds; errors go to the `Alert`.

## Complete example

<!-- demo: CrudPageDemo -->

## Adapting it

- Rename the entity and its fields; keep the order of the page (toolbar → list → dialogs).
- More fields: add them to `Draft`, `validate` and the form. A form with many rules can use VeeValidate + Zod instead (${SITE}/llms/guides/form.md).
- Sorting, pagination or column visibility: build the list with TanStack Table (${SITE}/llms/guides/data-table.md), keeping the loading, empty and error states from this recipe.
- On narrow screens hide secondary columns (`class="hidden sm:table-cell"` on both the `TableHead` and the `TableCell`), never the title or the actions.
