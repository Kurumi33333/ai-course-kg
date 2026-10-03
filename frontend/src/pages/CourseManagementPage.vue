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
  featuredReviewPendingCount,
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
  saving,
  search,
  selectCourse,
  sort,
  sortOptions,
  visibleCourses,
} = useCourseManagementWorkspace()
</script>

<template>
  <MotionPage>
    <main class="workspace-page course-management-reference-page">
      <PageHeader
        eyebrow="知识工作台 / 课程"
        title="课程管理"
        description="选择课程，继续整理资源与构建知识图谱。"
        class="course-page-header"
      >
        <template
          v-if="isAdmin"
          #actions
        >
          <Button
            variant="default"
            class="course-management-create-button shadow-xs"
            @click="openCreateSheet"
          >
            <IconPlus class="size-4 mr-1.5" />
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
        class="course-management-content"
      >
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
          @select-course="selectCourse"
        />
        <aside
          v-if="featuredCourse"
          class="course-management-context"
          aria-label="当前课程档案"
        >
          <CourseManagementFeatured
            :course="featuredCourse"
            :art-src="featuredArtSrc"
            :is-empty="featuredCourseIsEmpty"
            :metrics="featuredMetrics"
            :is-admin="isAdmin"
            :pending-review-count="featuredReviewPendingCount"
            :exporting="exporting"
            @export="exportReport"
          />
        </aside>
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
