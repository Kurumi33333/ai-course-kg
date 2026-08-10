<script setup lang="ts">
withDefaults(defineProps<{
  eyebrow?: string
  title: string
  description?: string
}>(), {
  eyebrow: undefined,
  description: undefined,
})
</script>

<template>
  <header class="page-header page-header-system">
    <div class="page-header-main">
      <div
        v-if="$slots.leading"
        class="page-header-leading"
      >
        <slot name="leading" />
      </div>
      <div class="page-header-copy">
        <p
          v-if="eyebrow"
          class="page-header-eyebrow"
        >
          {{ eyebrow }}
        </p>
        <h1 class="page-header-title">
          {{ title }}
        </h1>
        <p
          v-if="description"
          class="page-header-description"
        >
          {{ description }}
        </p>
      </div>
    </div>
    <div
      v-if="$slots.actions"
      class="page-header-actions"
    >
      <slot name="actions" />
    </div>
  </header>
</template>
