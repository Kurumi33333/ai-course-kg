<script setup lang="ts">
import { computed } from 'vue'
import { Button } from '../components/ui/button'
import CourseDetailWorkflowBar from '../components/course/CourseDetailWorkflowBar.vue'
import CourseExtractionWorkspace from '../components/course/CourseExtractionWorkspace.vue'
import CourseExtractionOverview from '../components/course/CourseExtractionOverview.vue'
import CourseResourceWorkspace from '../components/course/CourseResourceWorkspace.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import PageHeader from '../components/app/PageHeader.vue'
import AppFilePicker from '../components/primitives/AppFilePicker.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import WorkspaceColumns from '../components/layout/WorkspaceColumns.vue'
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
  return `知识工作台 / ${courseName}`
})

const pageDescription = computed(() => activeSection.value === 'resources'
  ? '整理课程相关的源材料，进行知识抽取并跟踪处理进度。'
  : '跟踪抽取任务与候选结果，经人工审核后写入知识图谱。')

const hasLoadedResources = computed(() => (
  activeSection.value === 'resources'
  && !resourceLoading.value
  && !resourcePageError.value
  && resourceTotal.value > 0
))

function retryUpload() {
  if (selectedFile.value) void upload(selectedFile.value)
}
</script>

<template>
  <MotionPage>
    <main
      class="workspace-page course-detail-page"
      :data-section="activeSection"
    >
      <PageHeader
        class="course-detail-header"
        :eyebrow="courseEyebrow"
        title="资源与抽取"
        :description="pageDescription"
      >
        <template
          v-if="isAdmin && pageCourse && hasLoadedResources"
          #actions
        >
          <AppFilePicker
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
        v-if="pageCourse && !loading && !loadError"
        class="course-detail-toolbar"
        :course="pageCourse"
        :course-id="courseId"
        :active-section="activeSection"
        :show-stats="activeSection === 'extraction'"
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

      <LoadingState
        v-if="loading"
        placement="page"
        label="正在加载课程..."
      />

      <template v-else-if="!loadError">
        <WorkspaceColumns
          v-if="activeSection === 'resources'"
          class="course-detail-content course-detail-content--resources"
          context-label="课程抽取概览"
          context-class="course-detail-context"
        >
          <CourseResourceWorkspace
            class="course-detail-workspace course-detail-resource-workspace course-detail-resource-workspace--flat"
            :resources="resources"
            :tasks="tasks"
            :summary="resourceSummary"
            :extracting-id="extractingId"
            :opening-id="openingResourceId"
            :upload-error="uploadError"
            :operation-error="operationError"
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
          >
            <template #empty-action>
              <AppFilePicker
                v-if="isAdmin"
                :accept="resourceUploadAccept"
                label="上传课程资料"
                :selected-file-name="selectedFile?.name"
                :loading="uploading"
                @select="upload"
              />
            </template>
          </CourseResourceWorkspace>

          <template #context>
            <CourseExtractionOverview
              class="course-detail-extraction-overview app-frosted-surface"
              :course-id="courseId"
              :resource-count="resourceTotal"
              :resource-loading="resourceLoading"
              :node-count="pageCourse?.node_count ?? 0"
              :resources="resources"
              :tasks="tasks"
              :task-total="taskTotal"
              :task-loading="taskLoading"
              :task-error="taskPageError"
              @retry="retryTaskPage"
            />
          </template>
        </WorkspaceColumns>

        <WorkspaceColumns
          v-else
          class="course-detail-content course-detail-content--extraction"
          context-label="课程资源库"
          context-class="course-detail-context"
        >
          <CourseExtractionWorkspace
            class="course-detail-workspace course-detail-extraction-workspace course-detail-extraction-workspace--flat"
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

          <template #context>
            <CourseResourceWorkspace
              class="course-detail-workspace course-detail-resource-workspace app-frosted-surface"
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
        </WorkspaceColumns>
      </template>
    </main>
  </MotionPage>
</template>

<style src="../styles/domains/course-detail-page.css"></style>
