import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'

export type {
  BannerContext,
  BannersContext,
  BannerSide,
  BannerStrategy,
  BannerVariant,
  RegisteredBanner,
} from './context'
export { ANIMATION_DURATION, injectBannerContext, injectBannersContext, injectBannersContextOptional } from './context'

export { default as Banner } from './Banner.vue'
export { default as BannerActions } from './BannerActions.vue'
export { default as BannerClose } from './BannerClose.vue'
export { default as BannerContent } from './BannerContent.vue'
export { default as BannerDescription } from './BannerDescription.vue'
export { default as BannerIcon } from './BannerIcon.vue'
export { default as Banners } from './Banners.vue'
export { default as BannerTitle } from './BannerTitle.vue'

export const bannerVariants = cva(
  'pointer-events-auto relative flex w-full items-center gap-3 border-b px-4 py-3 text-sm motion-reduce:transition-none',
  {
    variants: {
      variant: {
        default: 'bg-card text-card-foreground',
        info: 'bg-info/10 text-info',
        success: 'bg-success/10 text-success',
        warning: 'bg-warning/10 text-warning',
        destructive: 'bg-destructive/10 text-destructive',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export type BannerVariants = VariantProps<typeof bannerVariants>
