<script setup lang="ts">
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarMenuButton,
} from '@/components/ui/sidebar'
import type { Course } from '../../types'
import CourseCover from '../course/CourseCover.vue'
import AppIcon from '../primitives/AppIcon.vue'

const props = defineProps<{
  currentCourse: Course | null
  courses: Course[]
}>()

const emit = defineEmits<{
  select: [courseId: number]
}>()
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <SidebarMenuButton
        variant="outline"
        size="lg"
        class="course-switcher"
        :disabled="props.courses.length === 0"
        :tooltip="props.currentCourse ? `切换课程：${props.currentCourse.name}` : '选择课程'"
      >
        <CourseCover
          v-if="props.currentCourse"
          :course="props.currentCourse"
          class="course-switcher-cover"
        />
        <span
          v-else
          class="course-switcher-placeholder"
        >
          <AppIcon name="course" />
        </span>
        <span class="course-switcher-copy">
          <strong>{{ props.currentCourse?.name || '选择课程' }}</strong>
          <small>{{ props.currentCourse?.code || '课程空间' }}</small>
        </span>
        <AppIcon
          name="chevronDown"
          class="course-switcher-chevron"
        />
      </SidebarMenuButton>
    </DropdownMenuTrigger>
    <DropdownMenuContent
      align="start"
      side="bottom"
      class="w-64"
    >
      <DropdownMenuLabel>切换课程</DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem
          v-for="course in props.courses"
          :key="course.id"
          class="course-switcher-option"
          @select="emit('select', course.id)"
        >
          <CourseCover
            :course="course"
            class="course-switcher-option-cover"
          />
          <span class="course-switcher-option-copy">
            <strong>{{ course.name }}</strong>
            <small>{{ course.code || '课程空间' }}</small>
          </span>
          <AppIcon
            v-if="course.id === props.currentCourse?.id"
            name="check"
            class="course-switcher-check"
          />
        </DropdownMenuItem>
      </DropdownMenuGroup>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
