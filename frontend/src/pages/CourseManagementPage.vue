<script setup lang="ts">
import { IconPlus } from '@tabler/icons-vue'
import { Button } from '../components/ui/button'
import ErrorState from '../components/primitives/ErrorState.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import PageHeader from '../components/app/PageHeader.vue'
import CourseCreateSheet from '../components/course/CourseCreateSheet.vue'
import CourseManagementFeatured from '../components/course/CourseManagementFeatured.vue'
import CourseManagementLibrary from '../components/course/CourseManagementLibrary.vue'
import CourseManagementLoadingState from '../components/course/CourseManagementLoadingState.vue'
import CourseManagementQuickActions from '../components/course/CourseManagementQuickActions.vue'
import { useCourseManagementWorkspace } from '../composables/useCourseManagementWorkspace'

const {
  changePage,
  changeSort,
  closeCreateSheet,
  code,
  createCourse,
  createError,
  createOpen,
  currentCourseId,
  denseGrid,
  description,
  displayCourses,
  exporting,
  exportReport,
  featuredArtSrc,
  featuredCourse,
  featuredCourseIsEmpty,
  featuredMetrics,
  isAdmin,
  load,
  loadError,
  loading,
  name,
  nameError,
  openCreateSheet,
  page,
  pageCount,
  pageTotal,
  quickActions,
  saving,
  search,
  sort,
  sortOptions,
  visibleCourses,
} = useCourseManagementWorkspace()
</script>

<template>
  <MotionPage>
    <main class="workspace-page course-management-reference-page">
      <PageHeader
        eyebrow="课程空间"
        title="你好，继续构建你的知识图谱 ✨"
        description="管理课程内容，探索知识的结构，让学习更有深度。"
      >
        <template
          v-if="isAdmin"
          #actions
        >
          <Button
            size="sm"
            class="rounded-(--kg-apple-radius-pill) px-4 font-medium"
            @click="openCreateSheet"
          >
            <IconPlus class="size-4" />
            <span>创建课程</span>
          </Button>
        </template>
      </PageHeader>

      <ErrorState
        v-if="loadError"
        :message="loadError"
        show-retry
        @retry="load"
      />

      <CourseManagementLoadingState
        v-if="loading"
        :dense-grid="denseGrid"
      />

      <div
        v-else
        class="course-management-content w-full"
      >
        <CourseManagementFeatured
          v-if="featuredCourse"
          :course="featuredCourse"
          :art-src="featuredArtSrc"
          :is-empty="featuredCourseIsEmpty"
          :metrics="featuredMetrics"
          @export="exportReport"
        />

        <CourseManagementQuickActions
          v-if="featuredCourse"
          :actions="quickActions"
          :exporting="exporting"
          @export="exportReport"
        />

        <CourseManagementLibrary
          :courses="displayCourses"
          :visible-courses="visibleCourses"
          :featured-id="currentCourseId"
          :page-total="pageTotal"
          :search="search"
          :sort="sort"
          :sort-options="sortOptions"
          :dense-grid="denseGrid"
          :loading="loading"
          :page="page"
          :page-count="pageCount"
          @update:search="search = $event"
          @update:sort="changeSort"
          @toggle-density="denseGrid = !denseGrid"
          @change-page="changePage"
          @open-create="openCreateSheet"
        />
      </div>
    </main>

    <CourseCreateSheet
      :open="createOpen"
      :saving="saving"
      :name="name"
      :code="code"
      :description="description"
      :name-error="nameError"
      :create-error="createError"
      @update:open="createOpen = $event"
      @update:name="name = $event"
      @update:code="code = $event"
      @update:description="description = $event"
      @submit="createCourse"
      @close="closeCreateSheet"
    />
  </MotionPage>
</template>
