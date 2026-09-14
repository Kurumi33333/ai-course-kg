import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'

export { default as Button } from './Button.vue'

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--kg-apple-radius-control)] text-sm font-medium transition-all duration-150 ease-out active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50 disabled:active:scale-100 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-1 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive select-none cursor-pointer disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 active:bg-primary/95',
        destructive: 'bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60',
        outline: 'border border-border bg-background shadow-xs hover:bg-muted hover:text-foreground active:bg-muted/80 dark:bg-input/30 dark:border-input dark:hover:bg-input/50',
        secondary: 'bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80 active:bg-secondary/90',
        ghost: 'hover:bg-muted hover:text-foreground active:bg-muted/80 dark:hover:bg-accent/50',
        link: 'text-primary underline-offset-4 hover:underline active:scale-100',
        pill: 'rounded-[var(--kg-apple-radius-pill)] bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 active:bg-primary/95',
        'pill-secondary': 'rounded-[var(--kg-apple-radius-pill)] bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80 active:bg-secondary/90',
        'pill-outline': 'rounded-[var(--kg-apple-radius-pill)] border border-border bg-background shadow-xs hover:bg-muted hover:text-foreground active:bg-muted/80',
      },
      size: {
        default: "h-8 px-3.5 py-1.5 has-[>svg]:px-2.5 text-xs font-medium",
        xs: "h-6 gap-1 rounded-[var(--kg-apple-radius-control)] px-2 text-[11px] has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 rounded-[var(--kg-apple-radius-control)] gap-1 px-2.5 has-[>svg]:px-2 text-xs",
        lg: "h-9 rounded-[var(--kg-apple-radius-control)] px-4 has-[>svg]:px-3 text-sm font-medium",
        xl: "h-10 rounded-[var(--kg-apple-radius-control)] px-5 has-[>svg]:px-4 text-sm font-medium",
        icon: 'size-8 rounded-[var(--kg-apple-radius-control)]',
        'icon-xs': "size-6 rounded-[var(--kg-apple-radius-control)] [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-7 rounded-[var(--kg-apple-radius-control)]',
        'icon-lg': 'size-9 rounded-[var(--kg-apple-radius-control)]',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export type ButtonVariants = VariantProps<typeof buttonVariants>
