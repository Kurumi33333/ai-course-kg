<script lang="ts">
import type { Component } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

export interface CourseMoreActionsMenuItem {
  id: string
  label: string
  icon?: Component
  to?: RouteLocationRaw
  separator?: boolean
  disabled?: boolean
  destructive?: boolean
}
</script>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { Button } from '../ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'

const props = defineProps<{
  items: readonly CourseMoreActionsMenuItem[]
  label: string
}>()

const emit = defineEmits<{
  select: [id: string]
}>()

function selectItem(item: CourseMoreActionsMenuItem) {
  emit('select', item.id)
}
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button
        type="button"
        variant="outline"
        shape="circle"
        size="icon-sm"
        :aria-label="props.label"
      >
        <slot name="trigger" />
      </Button>
    </DropdownMenuTrigger>

    <DropdownMenuContent
      align="end"
      class="min-w-56"
    >
      <template
        v-for="item in props.items"
        :key="item.id"
      >
        <DropdownMenuSeparator v-if="item.separator" />
        <DropdownMenuItem
          v-else
          as-child
          :disabled="item.disabled"
          :variant="item.destructive ? 'destructive' : 'default'"
          @select="selectItem(item)"
        >
          <component
            :is="item.to ? RouterLink : 'span'"
            v-bind="item.to ? { to: item.to } : {}"
            class="course-more-actions-menu-item"
          >
            <component
              :is="item.icon"
              v-if="item.icon"
              class="size-4"
              aria-hidden="true"
            />
            <span>{{ item.label }}</span>
          </component>
        </DropdownMenuItem>
      </template>
    </DropdownMenuContent>
  </DropdownMenu>
</template>

<style scoped>
.course-more-actions-menu-item { display: flex; width: 100%; align-items: center; gap: var(--swiss-space-3); text-decoration: none; }
</style>
