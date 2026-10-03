<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  IconChevronLeft,
  IconChevronRight,
  IconLayoutGrid,
  IconList,
} from '@tabler/icons-vue'
import type { CourseSort, CourseSortOption } from '../../composables/useCourseManagementWorkspace'
import type { Course } from '../../types'
import EmptyState from '../primitives/EmptyState.vue'
import AppSelectControl from '../primitives/AppSelectControl.vue'
import CourseCard from './CourseCard.vue'
import { Button } from '../ui/button'
import SearchField from '../search/SearchField.vue'

const courseGrid = ref<HTMLElement | null>(null)
const isCourseGridScrolled = ref(false)

watch(courseGrid, grid => {
  isCourseGridScrolled.value = Boolean(grid && grid.scrollTop > 0.5)
}, { flush: 'post' })

function updateCourseGridScroll(event: Event) {
  const grid = event.currentTarget as HTMLElement | null
  isCourseGridScrolled.value = Boolean(grid && grid.scrollTop > 0.5)
}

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
  'select-course': [id: number]
}>()

function updateSearch(value: string | number) {
  emit('update:search', String(value))
}
</script>

<template>
  <section
    class="course-management-library-section"
    :class="{ 'is-scrolled': isCourseGridScrolled }"
    aria-labelledby="course-management-library-title"
  >
    <div class="course-management-library-head app-frosted-surface">
      <div class="course-management-library-title">
        <h2 id="course-management-library-title">
          课程列表
        </h2>
        <span>{{ pageTotal }} 门课程</span>
      </div>

      <div class="course-management-library-controls">
        <label
          for="course-management-search"
          class="sr-only"
        >搜索课程</label>
        <SearchField
          input-id="course-management-search"
          aria-label="搜索课程"
          :model-value="search"
          placeholder="搜索课程名称或代码..."
          :clearable="true"
          size="compact"
          class="flex-1 max-w-xs"
          @update:model-value="updateSearch"
          @clear="updateSearch('')"
        />

        <div class="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <div
            class="course-management-view-toggle"
            role="group"
            aria-label="视图模式切换"
          >
            <button
              type="button"
              :class="{ 'is-active': !denseGrid }"
              aria-label="网格视图"
              :aria-pressed="!denseGrid"
              @click="denseGrid && $emit('toggle-density')"
            >
              <IconLayoutGrid class="size-3.5" />
            </button>
            <button
              type="button"
              :class="{ 'is-active': denseGrid }"
              aria-label="紧凑视图"
              :aria-pressed="denseGrid"
              @click="!denseGrid && $emit('toggle-density')"
            >
              <IconList class="size-3.5" />
            </button>
          </div>

          <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
            <AppSelectControl
              :model-value="sort"
              aria-label="课程排序"
              :options="sortOptions"
              placeholder="按最近更新"
              class="course-management-sort-select"
              @update:model-value="$emit('update:sort', $event)"
            />
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="!courses.length"
      class="course-management-empty-frame app-frosted-surface"
    >
      <EmptyState
        icon="course"
        title="暂无课程"
        description="创建第一门课程后，课程资源和知识建设进度会显示在这里。"
      />
    </div>
    <div
      v-else-if="!visibleCourses.length"
      class="course-management-empty-frame app-frosted-surface"
    >
      <EmptyState
        icon="search"
        title="没有匹配课程"
        description="调整搜索关键词后重试。"
      >
        <Button
          variant="outline"
          size="sm"
          class="mt-2"
          @click="updateSearch('')"
        >
          清空搜索
        </Button>
      </EmptyState>
    </div>
    <div
      v-else
      class="course-management-course-grid-viewport"
    >
      <div
        ref="courseGrid"
        class="course-management-course-grid"
        :class="{ 'is-dense': denseGrid }"
        role="region"
        aria-label="课程卡片列表"
        tabindex="0"
        @scroll.passive="updateCourseGridScroll"
      >
        <CourseCard
          v-for="course in visibleCourses"
          :key="course.id"
          :course="course"
          :featured="course.id === featuredId"
          @select="$emit('select-course', course.id)"
        />
      </div>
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
  </section>
</template>
