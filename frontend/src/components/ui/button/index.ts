import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'

export { default as Button } from './Button.vue'

export const buttonVariants = cva(
  "transition-colors duration-(--motion-duration-quick) ease-[var(--motion-ease-out)] motion-reduce:transition-none inline-flex items-center justify-center align-middle gap-2 whitespace-nowrap rounded-(--kg-apple-radius-control) text-sm font-medium disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-1 aria-invalid:ring-destructive/20 aria-invalid:border-destructive select-none cursor-pointer disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 active:bg-primary/80',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90 active:bg-destructive/80 shadow-xs focus-visible:ring-destructive/20',
        outline: 'border border-border bg-background hover:bg-accent active:bg-muted shadow-xs',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-accent active:bg-muted shadow-xs',
        ghost: 'hover:bg-accent hover:text-accent-foreground active:bg-muted',
        link: 'text-primary underline-offset-4 hover:underline',
        pill: 'rounded-(--kg-apple-radius-pill) bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80 shadow-xs',
        'pill-secondary': 'rounded-(--kg-apple-radius-pill) bg-secondary text-secondary-foreground hover:bg-accent active:bg-muted shadow-xs',
        'pill-outline': 'rounded-(--kg-apple-radius-pill) border border-border bg-background hover:bg-accent active:bg-muted shadow-xs',
      },
      shape: {
        default: '',
        pill: 'rounded-(--kg-apple-radius-pill)',
        circle: 'rounded-full',
      },
      size: {
        default: "h-(--workspace-control-height) px-3.5 has-[>svg]:px-2.5 text-sm font-medium leading-none",
        xs: "h-6 gap-1 px-2 text-2xs leading-none has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-(--workspace-control-height-compact) gap-1 px-2.5 has-[>svg]:px-2 text-xs leading-none",
        lg: "h-9 px-4 has-[>svg]:px-3 text-sm font-medium leading-none",
        xl: "h-10 px-5 has-[>svg]:px-4 text-sm font-medium leading-none",
        icon: 'size-(--workspace-control-height)',
        'icon-xs': "size-6 [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-(--workspace-control-height-compact)',
        'icon-lg': 'size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
      shape: 'default',
    },
  },
)

export type ButtonVariants = VariantProps<typeof buttonVariants>
