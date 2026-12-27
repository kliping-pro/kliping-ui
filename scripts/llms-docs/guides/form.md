# Form (VeeValidate + Zod)

> A validated form: a Zod schema, `useForm` from VeeValidate, and the `form` components (`FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormDescription`, `FormMessage`). Every complete example below comes from a demo that is type-checked and built in the Kliping repo.

## Install

```bash
npx kliping@latest add form input button textarea dialog field sonner
npm install vee-validate@^4 @vee-validate/zod@^4 zod@^3
```

Tested with `vee-validate` 4, `@vee-validate/zod` 4 and `zod` 3. `textarea`, `dialog`, `field` and `sonner` are for the examples below; the minimal form needs only `form input button`. Render `<Toaster />` (from `@/components/ui/sonner`) once in `App.vue` to show toasts.

## Steps

1. **Schema** — describe the fields with Zod and wrap it: `const formSchema = toTypedSchema(z.object({ … }))`. Put the error message in each rule.
2. **Form** — `const form = useForm({ validationSchema: formSchema })`, and `const onSubmit = form.handleSubmit(values => { … })`. Values reach the handler only when they are valid.
3. **Fields** — one `<FormField v-slot="{ componentField }" name="…">` per field; inside it `FormItem` > `FormLabel` + `FormControl` (wrapping the input, with `v-bind="componentField"`) + `FormDescription` (optional) + `FormMessage` (shows the error).
4. **Submit** — `<form @submit="onSubmit">` and a `<Button type="submit">`.

## Minimal form

<!-- demo: InputForm -->

## Several fields

<!-- demo: FormDemo -->

## Form in a dialog (create / edit)

The `field` components (`Field`, `FieldLabel`, `FieldError`, …) with VeeValidate's `<Form>` and `<Field>`; the footer button submits the form by its `id`:

<!-- demo: DialogForm -->

## Rules

- `componentField` carries `modelValue`, `onUpdate:modelValue`, `onBlur` and `name`, so every Kliping input that works with `v-model` takes `v-bind="componentField"` the same way as `Input` (`Textarea`, `Select`, `Checkbox`, `Switch`, `NumberField`, …).
- Set initial values for edit forms with `useForm({ validationSchema, initialValues })` or `form.setValues(row)`.
- Disable the submit button while saving (`form.isSubmitting`), show the result with `toast` from `vue-sonner` (`npx kliping@latest add sonner`).
- Labels are required for every field; do not rely on placeholders.
