<script setup lang="ts">
import { Button } from '../components/ui/button'
import CourseCover from '../components/course/CourseCover.vue'
import CourseDetailSkeleton from '../components/course/CourseDetailSkeleton.vue'
import CourseDetailWorkflowBar from '../components/course/CourseDetailWorkflowBar.vue'
import CourseExtractionWorkspace from '../components/course/CourseExtractionWorkspace.vue'
import CourseResourceWorkspace from '../components/course/CourseResourceWorkspace.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import PageHeader from '../components/app/PageHeader.vue'
import AppFilePicker from '../components/primitives/AppFilePicker.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import { resourceUploadAccept } from '../domain/resourceModel'
import { useCourseDetailWorkspace } from '../composables/useCourseDetailWorkspace'

const {
  isAdmin,
  courseId,
  activeSection,
  pageCourse,
  resources,
  tasks,
  loading,
  uploading,
  openingResourceId,
  extractingId,
  retryingTaskId,
  loadError,
  operationError,
  uploadError,
  selectedFile,
  resourceSummary,
  taskSummary,
  resourcePage,
  resourceTotal,
  resourcePageCount,
  resourceLoading,
  resourcePageError,
  taskPage,
  taskTotal,
  taskPageCount,
  taskLoading,
  taskPageError,
  load,
  upload,
  openResource,
  extract,
  retry,
  retryResourcePage,
  retryTaskPage,
  changeResourcePage,
  changeTaskPage,
  goToCourses,
} = useCourseDetailWorkspace()

function retryUpload() {
  if (selectedFile.value) void upload(selectedFile.value)
}
</script>

<template>
  <MotionPage>
    <main
      class="workspace-page course-detail-reference-page"
      :data-section="activeSection"
    >
      <PageHeader
        class="course-detail-reference-header"
        :eyebrow="activeSection === 'resources' ? '课程资源' : '知识抽取'"
        :title="pageCourse?.name || '课程详情'"
        :description="activeSection === 'resources' ? '集中管理课程文档、课件与媒体，为知识抽取准备可靠来源。' : '跟踪资源抽取进度，检查候选知识点与关系。'"
      >
        <template #leading>
          <div class="size-12 shrink-0 overflow-hidden rounded-(--kg-apple-radius-control) border border-border/80 bg-muted shadow-2xs">
            <CourseCover
              v-if="pageCourse"
              class="size-full object-cover"
              :course="pageCourse"
            />
          </div>
        </template>
        <template #actions>
          <AppFilePicker
            v-if="isAdmin && pageCourse"
            :accept="resourceUploadAccept"
            label="上传资源"
            :selected-file-name="selectedFile?.name"
            :error="uploadError"
            :loading="uploading"
            @select="upload"
          />
        </template>
      </PageHeader>

      <CourseDetailWorkflowBar
        class="course-detail-reference-toolbar"
        :course="pageCourse"
        :course-id="courseId"
        :active-section="activeSection"
        :resource-count="resourceTotal"
        :resource-ready-count="resourceSummary.ready"
        :task-count="taskSummary.total"
      />

      <ErrorState
        v-if="loadError"
        class="mb-4"
        :message="loadError"
        show-retry
        @retry="load"
      >
        <template #actions>
          <Button
            variant="secondary"
            size="sm"
            @click="goToCourses"
          >
            返回课程管理
          </Button>
        </template>
      </ErrorState>

      <CourseDetailSkeleton v-if="loading" />

      <template v-else-if="!loadError">
        <div class="workspace-stack">
          <CourseResourceWorkspace
            class="course-detail-reference-workspace course-detail-resource-workspace"
            :resources="resources"
            :summary="resourceSummary"
            :extracting-id="extractingId"
            :opening-id="openingResourceId"
            :upload-error="uploadError"
            :page-error="resourcePageError"
            :page="resourcePage"
            :page-count="resourcePageCount"
            :total="resourceTotal"
            :loading="resourceLoading"
            :is-admin="isAdmin"
            :upload-accept="resourceUploadAccept"
            :selected-file-name="selectedFile?.name"
            :uploading="uploading"
            @retry-upload="retryUpload"
            @select-file="upload"
            @retry-page="retryResourcePage"
            @change-page="changeResourcePage"
            @extract="extract"
            @open="openResource"
          />

          <CourseExtractionWorkspace
            class="course-detail-reference-workspace course-detail-extraction-workspace"
            :tasks="tasks"
            :summary="taskSummary"
            :operation-error="operationError"
            :page-error="taskPageError"
            :retrying-id="retryingTaskId"
            :page="taskPage"
            :page-count="taskPageCount"
            :total="taskTotal"
            :loading="taskLoading"
            @retry-page="retryTaskPage"
            @change-page="changeTaskPage"
            @retry="retry"
          />
        </div>
      </template>
    </main>
  </MotionPage>
</template>
