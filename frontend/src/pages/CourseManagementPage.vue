<script setup lang="ts">
import { Plus } from '@/components/icons/lucide-motion-adapter'
import { Button } from '../components/ui/button'
import ErrorState from '../components/primitives/ErrorState.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import PageHeader from '../components/app/PageHeader.vue'
import CourseCreateSheet from '../components/course/CourseCreateSheet.vue'
import CourseDeleteDialog from '../components/course/CourseDeleteDialog.vue'
import CourseManagementFeatured from '../components/course/CourseManagementFeatured.vue'
import CourseManagementLibrary from '../components/course/CourseManagementLibrary.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import WorkspaceColumns from '../components/layout/WorkspaceColumns.vue'
import { useCourseManagementWorkspace } from '../composables/useCourseManagementWorkspace'

const {
  changePage,
  changeSort,
  cancelDelete,
  closeCreateSheet,
  code,
  confirmDelete,
  createError,
  deleteError,
  deleteTarget,
  deleting,
  editingId,
  openEditSheet,
  requestDelete,
  submitCourse,
  createOpen,
  currentCourseId,
  denseGrid,
  description,
  displayCourses,
  exporting,
  exportReport,
  featuredCourse,
  featuredCourseIsEmpty,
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
        eyebrow="课程工作区"
        title="课程管理"
        description="整理课程资料，查看知识建设进度与下一步操作。"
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
            <Plus class="size-4 mr-1.5" />
            <span>创建课程</span>
          </Button>
        </template>
      </PageHeader>

      <LoadingState
        v-if="loading"
        placement="page"
        label="正在加载课程列表..."
      />

      <ErrorState
        v-else-if="loadError"
        :message="loadError"
        show-retry
        @retry="load"
      />

      <WorkspaceColumns
        v-else
        class="course-management-content"
        context-label="当前课程档案"
        context-class="course-management-context"
        :has-context="Boolean(featuredCourse)"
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
        <template #context>
          <CourseManagementFeatured
            v-if="featuredCourse"
            :course="featuredCourse"
            :is-empty="featuredCourseIsEmpty"
            :is-admin="isAdmin"
            :pending-review-count="featuredReviewPendingCount"
            :exporting="exporting"
            @export="exportReport"
            @edit="openEditSheet"
            @delete="requestDelete"
          />
        </template>
      </WorkspaceColumns>
    </main>

    <CourseCreateSheet
      :open="createOpen"
      :mode="editingId === null ? 'create' : 'edit'"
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
      @submit="submitCourse"
      @close="closeCreateSheet"
    />
    <CourseDeleteDialog
      :course="deleteTarget"
      :deleting="deleting"
      :error="deleteError"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />
  </MotionPage>
</template>

<style src="../styles/domains/course-management-layout.css"></style>
