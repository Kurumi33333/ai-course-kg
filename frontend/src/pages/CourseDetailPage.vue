<script setup lang="ts">
import { computed } from 'vue'
import { Button } from '../components/ui/button'
import CourseDetailSkeleton from '../components/course/CourseDetailSkeleton.vue'
import CourseDetailWorkflowBar from '../components/course/CourseDetailWorkflowBar.vue'
import CourseExtractionWorkspace from '../components/course/CourseExtractionWorkspace.vue'
import CourseExtractionOverview from '../components/course/CourseExtractionOverview.vue'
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

const courseEyebrow = computed(() => {
  const courseName = pageCourse.value?.name || '当前课程'
  return `知识工作台 / ${courseName} / 资源与抽取`
})

const pageDescription = computed(() => activeSection.value === 'resources'
  ? '整理课程相关的源材料，进行知识抽取并跟踪处理进度。'
  : '跟踪抽取任务与候选结果，经人工审核后写入知识图谱。')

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
        :eyebrow="courseEyebrow"
        title="资源与抽取"
        :description="pageDescription"
      >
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
        v-if="activeSection === 'extraction'"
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
          class="workspace-stack course-detail-content"
          :class="`course-detail-content--${activeSection}`"
        >
          <template v-if="activeSection === 'resources'">
            <CourseResourceWorkspace
              class="course-detail-reference-workspace course-detail-resource-workspace app-frosted-surface"
              :resources="resources"
              :tasks="tasks"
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

            <CourseExtractionOverview
              class="course-detail-extraction-overview app-frosted-surface"
              :course-id="courseId"
              :resource-count="resourceTotal"
              :resources="resources"
              :tasks="tasks"
              :task-total="taskTotal"
              :task-loading="taskLoading"
              :task-error="taskPageError"
              @retry="retryTaskPage"
            />
          </template>

          <template v-else>
            <CourseExtractionWorkspace
              class="course-detail-reference-workspace course-detail-extraction-workspace app-frosted-surface"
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

            <CourseResourceWorkspace
              class="course-detail-reference-workspace course-detail-resource-workspace app-frosted-surface"
              compact
              :resources="resources"
              :tasks="tasks"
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
          </template>
        </div>
      </template>
    </main>
  </MotionPage>
</template>
