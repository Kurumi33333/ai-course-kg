<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { cn } from '@/lib/utils'
import type { AppIconName } from '../icons/app-icon-map'
import AppIcon from './AppIcon.vue'

const props = withDefaults(defineProps<{
  title: string
  description?: string
  icon?: AppIconName
  image?: string
  class?: HTMLAttributes['class']
}>(), {
  description: '',
  icon: 'search',
  image: undefined,
  class: undefined,
})
</script>

<template>
  <Empty
    :class="cn('empty-state w-full min-h-[var(--workspace-empty-min-height)] flex flex-col items-center justify-center m-auto text-center', props.class)"
    role="status"
    aria-live="polite"
  >
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <slot name="media">
          <img
            v-if="props.image"
            class="empty-state-image"
            :src="props.image"
            alt=""
            aria-hidden="true"
          >
          <AppIcon
            v-else
            :name="icon"
          />
        </slot>
      </EmptyMedia>
      <EmptyTitle>{{ title }}</EmptyTitle>
      <EmptyDescription v-if="description">
        {{ description }}
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent v-if="$slots.default">
      <slot />
    </EmptyContent>
  </Empty>
</template>
