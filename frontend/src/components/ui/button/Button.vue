<script setup lang="ts">
defineProps<{
  type?: 'button' | 'submit'
  disabled?: boolean
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg' | 'icon'
}>()
</script>

<template>
  <button
    :type="type ?? 'button'"
    :disabled="disabled"
    class="inline-flex items-center justify-center gap-2 whitespace-nowrap border font-medium outline-none disabled:cursor-not-allowed disabled:opacity-55"
    :class="[
      size === 'sm' && 'h-9 rounded-[var(--kg-radius-sm)] px-3 text-sm',
      (!size || size === 'md') && 'h-10 rounded-[var(--kg-radius-md)] px-4 text-sm',
      size === 'lg' && 'h-12 rounded-[var(--kg-radius-lg)] px-5 text-base',
      size === 'icon' && 'h-10 w-10 rounded-[var(--kg-radius-md)] p-0',
      (!variant || variant === 'primary') && 'border-transparent bg-[var(--kg-primary)] text-[var(--kg-primary-foreground)] shadow-[var(--kg-shadow-card)]',
      variant === 'secondary' && 'border-transparent bg-[var(--kg-secondary)] text-[var(--kg-secondary-foreground)]',
      variant === 'ghost' && 'border-transparent bg-transparent text-[var(--kg-foreground)]',
      variant === 'danger' && 'border-transparent bg-[var(--kg-danger)] text-white',
    ]"
  >
    <slot />
  </button>
</template>
