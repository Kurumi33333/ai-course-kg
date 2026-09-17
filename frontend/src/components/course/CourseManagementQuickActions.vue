<script setup lang="ts">
import { IconChevronRight } from '@tabler/icons-vue'
import type { CourseQuickAction } from '../../composables/useCourseManagementWorkspace'
import AppCardLink from '../primitives/AppCardLink.vue'
import { Button } from '../ui/button'

defineProps<{
  actions: CourseQuickAction[]
  exporting: boolean
}>()

defineEmits<{
  export: []
}>()
</script>

<template>
  <nav
    class="course-management-quick-actions"
    aria-label="课程快捷操作"
  >
    <template
      v-for="action in actions"
      :key="action.title"
    >
      <AppCardLink
        v-if="action.kind === 'link'"
        :to="action.to"
        :label="action.title"
        class="course-management-quick-action"
      >
        <span :class="['course-management-quick-icon', `is-${action.tone}`]">
          <component
            :is="action.icon"
            aria-hidden="true"
          />
        </span>
        <span class="course-management-quick-copy">
          <strong>{{ action.title }}</strong>
          <small>{{ action.description }}</small>
        </span>
        <IconChevronRight
          class="course-management-quick-arrow"
          aria-hidden="true"
        />
      </AppCardLink>
      <Button
        v-else
        variant="ghost"
        class="course-management-quick-action"
        :disabled="exporting"
        @click="$emit('export')"
      >
        <span :class="['course-management-quick-icon', `is-${action.tone}`]">
          <component
            :is="action.icon"
            aria-hidden="true"
          />
        </span>
        <span class="course-management-quick-copy">
          <strong>{{ action.title }}</strong>
          <small>{{ exporting ? '正在生成报告…' : action.description }}</small>
        </span>
        <IconChevronRight
          class="course-management-quick-arrow"
          aria-hidden="true"
        />
      </Button>
    </template>
  </nav>
</template>
