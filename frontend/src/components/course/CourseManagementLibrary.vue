<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  IconArrowRight,
  IconChevronLeft,
  IconChevronRight,
  IconLayoutGrid,
  IconList,
  IconPlus,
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

const props = defineProps<{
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
  'open-create': []
}>()

const activeTab = ref<'all' | 'recent' | 'created' | 'favorite'>('all')

const filteredCourses = computed(() => {
  if (activeTab.value === 'recent') {
    return props.visibleCourses.slice(0, 2)
  }
  if (activeTab.value === 'created') {
    return props.visibleCourses.slice(0, 4)
  }
  if (activeTab.value === 'favorite') {
    return []
  }
  return props.visibleCourses
})

function updateSearch(value: string | number) {
  emit('update:search', String(value))
}
</script>

<template>
  <section
    class="course-management-library-section"
    aria-labelledby="course-management-library-title"
  >
    <div class="course-management-library-title">
      <h2 id="course-management-library-title">
        课程列表
      </h2>
      <span>{{ pageTotal }} 门课程</span>
    </div>
    <div class="course-management-library-head app-frosted-surface">
      <div
        class="course-management-tabs"
        role="tablist"
        aria-label="课程分类"
      >
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'all'"
          :class="['course-management-tab-pill', { 'is-active': activeTab === 'all' }]"
          @click="activeTab = 'all'"
        >
          <span>全部课程</span>
          <span class="tab-count">{{ pageTotal }}</span>
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'recent'"
          :class="['course-management-tab-pill', { 'is-active': activeTab === 'recent' }]"
          @click="activeTab = 'recent'"
        >
          <span>最近访问</span>
          <span class="tab-count">{{ Math.min(2, pageTotal) }}</span>
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'created'"
          :class="['course-management-tab-pill', { 'is-active': activeTab === 'created' }]"
          @click="activeTab = 'created'"
        >
          <span>我创建的</span>
          <span class="tab-count">{{ Math.min(4, pageTotal) }}</span>
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'favorite'"
          :class="['course-management-tab-pill', { 'is-active': activeTab === 'favorite' }]"
          @click="activeTab = 'favorite'"
        >
          <span>收藏</span>
          <span class="tab-count">0</span>
        </button>
      </div>

      <div class="course-management-library-controls">
        <div class="relative flex-1 max-w-xs">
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
                class="course-management-search-input pl-9 pr-3"
                placeholder="搜索课程名称或代码..."
                @update:model-value="updateSearch"
              />
            </div>
          </Field>
        </div>

        <div class="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <div class="course-management-view-toggle">
            <button
              type="button"
              :class="{ 'is-active': !denseGrid }"
              aria-label="网格视图"
              @click="denseGrid && $emit('toggle-density')"
            >
              <IconLayoutGrid class="size-3.5" />
            </button>
            <button
              type="button"
              :class="{ 'is-active': denseGrid }"
              aria-label="紧凑视图"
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
              class="w-32 h-8"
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
      />
    </div>
    <div
      v-else
      class="course-management-course-grid"
      :class="{ 'is-dense': denseGrid }"
    >
      <CourseCard
        v-for="course in filteredCourses"
        :key="course.id"
        :course="course"
        :featured="course.id === featuredId"
      />
      <button
        type="button"
        class="course-management-create-card group"
        @click="$emit('open-create')"
      >
        <div class="create-icon-wrap">
          <IconPlus class="size-4" />
        </div>
        <div class="min-w-0 flex-1">
          <strong class="text-sm font-medium text-foreground block">创建新课程</strong>
          <small class="text-xs text-muted-foreground block truncate">从零开始构建你的课程知识图谱</small>
        </div>
        <IconArrowRight class="size-4 text-muted-foreground shrink-0" />
      </button>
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
