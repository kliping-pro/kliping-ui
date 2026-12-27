import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'

export { default as Stat } from './Stat.vue'
export { default as StatDescription } from './StatDescription.vue'
export { default as StatIndicator } from './StatIndicator.vue'
export { default as StatLabel } from './StatLabel.vue'
export { default as StatSeparator } from './StatSeparator.vue'
export { default as StatTrend } from './StatTrend.vue'
export { default as StatValue } from './StatValue.vue'

export const statIndicatorVariants = cva(
  "flex shrink-0 items-center justify-center [&_svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "text-muted-foreground [&_svg:not([class*='size-'])]:size-5",
        icon: "size-8 rounded-md border [&_svg:not([class*='size-'])]:size-3.5",
        badge:
          "h-6 min-w-6 rounded-sm border px-1.5 font-medium text-xs [&_svg:not([class*='size-'])]:size-3",
        action:
          "size-8 cursor-pointer rounded-md transition-colors hover:bg-muted/50 [&_svg:not([class*='size-'])]:size-4",
      },
      color: {
        default: "bg-muted text-muted-foreground",
        success:
          "border-success/20 bg-success/10 text-success",
        info: "border-info/20 bg-info/10 text-info",
        warning:
          "border-warning/20 bg-warning/10 text-warning",
        error: "border-destructive/20 bg-destructive/10 text-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
      color: "default",
    },
  },
)

export type StatIndicatorVariants = VariantProps<typeof statIndicatorVariants>
