import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'

export { default as Status } from './Status.vue'
export { default as StatusIndicator } from './StatusIndicator.vue'
export { default as StatusLabel } from './StatusLabel.vue'

// Teks memakai tingkat 700 di mode terang: tingkat 600 di atas latar tipisnya
// (warna yang sama 10%) hanya 3–4:1, di bawah ambang WCAG AA 4,5:1. Titik
// indikatornya bukan teks, jadi tetap 600.
export const statusVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full border px-2.5 py-1 font-medium text-xs transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-muted text-muted-foreground **:data-[slot=status-indicator]:bg-muted-foreground",
        success:
          "border-success/20 bg-success/10 text-success **:data-[slot=status-indicator]:bg-success",
        error:
          "border-destructive/20 bg-destructive/10 text-destructive **:data-[slot=status-indicator]:bg-destructive dark:text-destructive",
        warning:
          "border-warning/20 bg-warning/10 text-warning **:data-[slot=status-indicator]:bg-warning",
        info: "border-info/20 bg-info/10 text-info **:data-[slot=status-indicator]:bg-info",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
)

export type StatusVariants = VariantProps<typeof statusVariants>
