<script setup lang="ts">
import {
  IconChevronLeft,
  IconChevronRight,
  IconLayoutGrid,
  IconSearch,
} from '@tabler/icons-vue'
import type { CourseSort, CourseSortOption } from '../../composables/useCourseManagementWorkspace'
import type { Course } from '../../types'
import EmptyState from '../primitives/EmptyState.vue'
import AppSelectControl from '../primitives/AppSelectControl.vue'
import CourseCard from './CourseCard.vue'
import { Field, FieldLabel } from '../ui/field'
import { Button } from '../ui/button'
import { Input } from '../ui/input'

defineProps<{
  courses: Course[]
  visibleCourses: Course[]
  featuredId: number | null
  pageTotal: number
  search: string
  sort: CourseSort
  sortOptions: CourseSortOption[]
  denseGrid: boolean
  loading: boolean
  page: number
  pageCount: number
}>()

const emit = defineEmits<{
  'update:search': [value: string]
  'update:sort': [value: unknown]
  'toggle-density': []
  'change-page': [page: number]
}>()

function updateSearch(value: string | number) {
  emit('update:search', String(value))
}
</script>

<template>
  <div class="course-management-library-head">
    <div class="course-management-library-title">
      <h2>全部课程</h2>
      <span>{{ pageTotal }}</span>
    </div>
    <div class="course-management-library-controls">
      <div class="relative flex-1 max-w-sm">
        <Field class="space-y-0">
          <FieldLabel
            for="course-management-search"
            class="sr-only"
          >
            搜索课程
          </FieldLabel>
          <div class="relative flex items-center">
            <IconSearch class="absolute left-3 size-4 text-muted-foreground/70 pointer-events-none" />
            <Input
              id="course-management-search"
              :model-value="search"
              type="search"
              class="course-management-search-input h-8 pl-9 pr-3"
              placeholder="搜索课程名称或代码..."
              @update:model-value="updateSearch"
            />
          </div>
        </Field>
      </div>

      <div class="flex items-center gap-2 shrink-0 self-end sm:self-auto">
        <div class="flex items-center gap-2 text-xs text-muted-foreground">
          <span class="text-xs font-medium">排序</span>
          <AppSelectControl
            :model-value="sort"
            aria-label="课程排序"
            :options="sortOptions"
            placeholder="知识点最多"
            class="w-32"
            @update:model-value="$emit('update:sort', $event)"
          />
        </div>

        <Button
          variant="outline"
          size="sm"
          :class="{ 'bg-muted': denseGrid }"
          @click="$emit('toggle-density')"
        >
          <IconLayoutGrid class="size-3.5" />
          <span>{{ denseGrid ? '紧凑网格' : '标准网格' }}</span>
        </Button>
      </div>
    </div>
  </div>

  <EmptyState
    v-if="!courses.length"
    icon="course"
    title="暂无课程"
    description="创建第一门课程后，课程资源和知识建设进度会显示在这里。"
  />
  <EmptyState
    v-else-if="!visibleCourses.length"
    icon="search"
    title="没有匹配课程"
    description="调整搜索关键词后重试。"
  />
  <div
    v-else
    class="course-management-course-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3"
    :class="{ 'md:grid-cols-3 lg:grid-cols-4': denseGrid }"
  >
    <CourseCard
      v-for="course in visibleCourses"
      :key="course.id"
      :course="course"
      :featured="course.id === featuredId"
    />
  </div>

  <nav
    v-if="pageCount > 1"
    class="course-management-pagination flex items-center justify-between text-xs"
    aria-label="课程分页"
  >
    <span class="text-muted-foreground font-medium">第 {{ page }} / {{ pageCount }} 页，共 {{ pageTotal }} 门课程</span>
    <div class="flex items-center gap-2">
      <Button
        size="sm"
        variant="outline"
        aria-label="课程上一页"
        :disabled="loading || page <= 1"
        @click="$emit('change-page', page - 1)"
      >
        <IconChevronLeft class="size-3.5" />
        <span>上一页</span>
      </Button>
      <Button
        size="sm"
        variant="outline"
        aria-label="课程下一页"
        :disabled="loading || page >= pageCount"
        @click="$emit('change-page', page + 1)"
      >
        <span>下一页</span>
        <IconChevronRight class="size-3.5" />
      </Button>
    </div>
  </nav>
</template>
