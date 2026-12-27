# Data Table (TanStack Table v9)

> A list page with sorting, filtering, pagination, row actions, row selection, and empty/loading states — built from the `table` component and TanStack Table. Every complete example below comes from a demo that is type-checked and built in the Kliping repo.

## When to use what

- Plain list, no interaction: `table` only (`npx kliping@latest add table`).
- Sorting, filtering, pagination, row actions: this guide (`table` + `@tanstack/vue-table`).
- Toolbar with faceted filters, column header menus and a pagination bar ready-made: `data-table-advanced` (${SITE}/llms/components/data-table-advanced.md).

## Install

```bash
npx kliping@latest add table button checkbox dropdown-menu input
npm install @tanstack/vue-table@^9
```

Kliping uses **TanStack Table v9**. The v8 API (`useVueTable`, `getCoreRowModel`, `getSortedRowModel`, …) does not exist in v9 — do not write it. In v9:

- `tableFeatures({ … })` declares the features and row models the table uses; anything not registered is not available.
- `createColumnHelper<typeof features, Row>()` and `columnHelper.columns([...])` define columns.
- `useTable({ features, data, columns })` creates the table; render cells and headers with `<FlexRender :cell="cell" />` / `<FlexRender :header="header" />`.

## Complete example

Sorting (Email header), text filter (email), column visibility, row selection, a row action menu, expandable rows, pagination, and the empty state:

<!-- demo: DataTableDemo -->

## Patterns

- **Data from an API**: keep the rows in a `ref` and pass a getter so the table follows changes: `useTable({ features, columns, get data() { return rows.value } })`.
- **Empty state**: when `table.getRowModel().rows` is empty render one row spanning all columns (`<TableCell :colspan="columns.length" class="h-24 text-center">No results.</TableCell>`), or `<TableEmpty :colspan="columns.length">` from `@/components/ui/table`. For a page with no data at all, use the `empty` component (${SITE}/llms/components/empty.md) with a call to action.
- **Loading state**: while the first request runs, render a few `TableRow`s whose cells hold `<Skeleton class="h-4 w-full" />` (`npx kliping@latest add skeleton`). Do not show "No results." before the first response.
- **Row actions**: put a `DropdownMenu` in a `display` column (`id: 'actions'`); the trigger is an icon `Button` with `<span class="sr-only">Open menu</span>`. Destructive actions open an `alert-dialog` to confirm.
- **Controlled state**: keep `rowSelection` (or sorting, filters) in a `ref` outside the table and wire `state` + `on…Change`, as `rowSelection` is in the example.
- **Money and dates**: format in the cell with `Intl.NumberFormat` / `Intl.DateTimeFormat`; right-align numbers.
- Use theme tokens for colours (`text-muted-foreground`, `bg-muted`, …), never raw colours.
