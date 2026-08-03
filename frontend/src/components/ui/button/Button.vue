<script setup lang="ts">
defineProps<{
  as?: 'button' | 'span'
  type?: 'button' | 'submit'
  disabled?: boolean
  variant?: 'primary' | 'secondary' | 'secondary-outline' | 'ghost' | 'danger' | 'primary-outline' | 'success-outline' | 'danger-outline'
  size?: 'sm' | 'md' | 'lg' | 'wide' | 'hero' | 'icon' | 'block'
}>()
</script>

<template>
  <component
    :is="as ?? 'button'"
    :type="as ? undefined : (type ?? 'button')"
    :disabled="as ? undefined : disabled"
    :aria-disabled="as && disabled ? 'true' : undefined"
    :data-variant="variant ?? 'primary'"
    class="app-button inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap border font-medium outline-none disabled:cursor-not-allowed disabled:opacity-55"
    :class="[
      size === 'sm' && 'h-9 rounded-[var(--kg-radius-sm)] px-3 text-sm',
      (!size || size === 'md') && 'h-10 rounded-[var(--kg-radius-md)] px-4 text-sm',
      size === 'lg' && 'h-12 rounded-[var(--kg-radius-lg)] px-5 text-base',
      size === 'wide' && 'h-12 min-w-44 rounded-[var(--kg-radius-lg)] px-8 text-base',
      size === 'hero' && 'h-12 min-w-[var(--kg-hero-action-min-width)] rounded-[var(--kg-radius-lg)] px-5 text-base',
      size === 'icon' && 'h-10 w-10 rounded-[var(--kg-radius-md)] p-0',
      size === 'block' && 'h-12 w-full rounded-[var(--kg-radius-lg)] px-5 text-base',
      (!variant || variant === 'primary') && 'border-transparent bg-[var(--kg-primary)] text-[var(--kg-primary-foreground)] shadow-[var(--kg-shadow-card)]',
      variant === 'secondary' && 'border-transparent bg-[var(--kg-secondary)] text-[var(--kg-secondary-foreground)]',
      variant === 'secondary-outline' && 'border-[var(--kg-border)] bg-[var(--kg-card)] text-[var(--kg-foreground)] shadow-[var(--kg-shadow-card)]',
      variant === 'ghost' && 'border-transparent bg-transparent text-[var(--kg-foreground)]',
      variant === 'danger' && 'border-transparent bg-[var(--kg-danger)] text-[var(--kg-danger-foreground)]',
      variant === 'primary-outline' && 'border-[var(--kg-primary-border)] bg-[var(--kg-card)] text-[var(--kg-primary)]',
      variant === 'success-outline' && 'border-[var(--kg-success-border)] bg-[var(--kg-success-soft-surface)] text-[var(--kg-success-soft-foreground)]',
      variant === 'danger-outline' && 'border-[var(--kg-danger-border)] bg-[var(--kg-danger-soft-surface)] text-[var(--kg-danger-soft-foreground)]',
    ]"
  >
    <slot />
  </component>
</template>
