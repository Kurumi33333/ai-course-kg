<script setup lang="ts">
import { computed } from 'vue'
import { vSmoothCorner } from '../directives/smoothCorner'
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

const sectionOrder = computed(() => activeSection.value === 'extraction'
  ? ['extraction', 'resources'] as const
  : ['resources', 'extraction'] as const)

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
        :title="pageCourse?.name || '课程详情'"
        :description="activeSection === 'resources' ? '集中管理课程文档、课件与媒体，为知识抽取准备可靠来源。' : '跟踪资源抽取进度，检查候选知识点与关系。'"
      >
        <template #leading>
          <CourseCover
            v-if="pageCourse"
            :course="pageCourse"
          />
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
        <div
          v-smooth-corner
          class="workspace-stack course-detail-content app-frosted-surface"
        >
          <template
            v-for="section in sectionOrder"
            :key="section"
          >
            <CourseResourceWorkspace
              v-if="section === 'resources'"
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
              @retry-upload="retryUpload"
              @retry-page="retryResourcePage"
              @change-page="changeResourcePage"
              @extract="extract"
              @open="openResource"
            />

            <CourseExtractionWorkspace
              v-else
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
          </template>
        </div>
      </template>
    </main>
  </MotionPage>
</template>
