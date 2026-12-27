# Kliping style rules for agents

> Rules for UI built with Kliping components. Follow them in every file you write; they keep projects consistent and accessible.

## Components

1. Use Kliping components for UI (`npx kliping@latest add <name>`); do not add another UI library (Element Plus, Vuetify, PrimeVue, Naive UI, Quasar, …).
2. Read the component's agent page before using it: `https://kliping.pro/llms/components/<name>.md`. Use only the props, events and slots listed in its API Reference — do not guess.
3. Import UI from `@/components/ui/<name>` (blocks from `@/components/blocks/<name>`); never from a component's internal file.
4. Before writing a new section or page, look for a block or variant that already does it (`https://kliping.pro/llms.txt`) and adapt its text and sample data.
5. For a list page follow `https://kliping.pro/llms/recipes/crud-page.md`; for tables `…/llms/guides/data-table.md`; for forms `…/llms/guides/form.md`.

## Colour and spacing

6. Colours come from theme tokens only: `bg-background`, `text-foreground`, `bg-card`, `bg-muted`, `text-muted-foreground`, `border`, `bg-primary` / `text-primary-foreground`, `bg-secondary`, `bg-accent`, `text-destructive`, `ring-ring`, `chart-1` … `chart-5` (charts only). Status uses `success`, `info`, `warning` and `destructive`: `text-success`, a tint such as `bg-success/10 text-success`, or `bg-success text-success-foreground`; never for decoration. The same class works in dark mode, so status colours need no `dark:` variant. No raw colours: no `#hex`, `rgb()`, `hsl()`, `oklch()` in templates or styles, and no palette classes such as `bg-red-500` or `text-gray-600`.
7. Change the look through the theme variables in the global CSS (`:root` and `.dark`), not per component. Corners follow `--radius`: `rounded-md` for buttons and fields, `rounded-lg` for cards and menus, `rounded-xl` for dialogs, `rounded-full` for badges and avatars only. Shadows: `shadow-xs` on cards, `shadow-md` on menus, `shadow-lg` on dialogs, none on fields. No decorative gradients.
8. Use Tailwind's spacing scale (`gap-2`, `p-4`, `gap-6`, …); no arbitrary pixel values for layout unless a component needs a fixed size.

## Patterns

9. Panels and summaries: `Card` (`CardHeader` > `CardTitle` + `CardDescription`, `CardContent`, `CardFooter`).
10. Tables: `Table` inside `Card class="py-0"` > `CardContent class="p-0"`; actions in the last column; an empty row when a filter matches nothing.
11. Switching views: `Tabs`; on/off settings: `Switch`; one of a few options: `RadioGroup` or `Select`; destructive actions: `variant="destructive"` and a confirmation dialog.
12. States: loading = `Skeleton`; nothing yet = `Empty` with a call to action; failure = `Alert variant="destructive"`; success = `toast` from `vue-sonner`.

## Text

13. All UI text is English and sentence case ("New item", not "NEW ITEM" or "New Item").
14. Buttons say what they do ("Save changes", "Delete"), not "OK" or "Submit".

## Accessibility

15. Every input has a visible `Label` (or an `aria-label` when there is no room, e.g. a search box). Placeholders are not labels.
16. Icon-only buttons have an `aria-label`; decorative icons need nothing.
17. Invalid fields get `aria-invalid="true"` and an error message linked with `aria-describedby`.
18. Use real elements: `<button>` / `Button` for actions, `<a>` / `RouterLink` for navigation; one `<h1>` per page.

## Responsive

19. Build mobile first; the page works at 320 px wide with no sideways scroll. Wide tables scroll inside their own container.
20. Hide secondary table columns below `sm`/`md` (`hidden sm:table-cell` on head and cell); never hide the primary column or the actions.
21. Touch targets are at least 44 px on touch screens (`pointer-coarse:` variant when the default size is smaller).
