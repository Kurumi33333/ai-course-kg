<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { IconFileDescription } from '@/components/icons/lucide-motion-adapter'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { routePaths } from '../lib/routes'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import DashboardTaskQueue from '../components/dashboard/DashboardTaskQueue.vue'
import DashboardBottomSection from '../components/dashboard/DashboardBottomSection.vue'
import DashboardCourseInformation from '../components/dashboard/DashboardCourseInformation.vue'
import DashboardCourseOverview from '../components/dashboard/DashboardCourseOverview.vue'
import DashboardGraphPreview from '../components/dashboard/DashboardGraphPreview.vue'
import DashboardConstructionFlow from '../components/dashboard/DashboardConstructionFlow.vue'
import DashboardTaskDialog from '../components/dashboard/DashboardTaskDialog.vue'
import DashboardWelcome from '../components/dashboard/DashboardWelcome.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import WorkspaceColumns from '../components/layout/WorkspaceColumns.vue'
import { usePageEntryMotion } from '../composables/usePageEntryMotion'
import { useDashboardWorkspace } from '../composables/useDashboardWorkspace'

const router = useRouter()
const {
  auth,
  currentCourse,
  loading,
  error,
  graphNodes,
  featuredEdges,
  recentNodes,
  recentResources,
  recentActivityError,
  actionableTasks,
  recentTasks,
  taskOverview,
  showConstructionGuide,
  nextAction,
  load,
  handleTaskStarted,
} = useDashboardWorkspace()
const { scope: pageContentScope, enter: enterPageContent } = usePageEntryMotion()
let hasAnimatedInitialContent = false
const taskDialogOpen = ref(false)

watch(loading, async (isLoading, wasLoading) => {
  if (isLoading || !wasLoading || hasAnimatedInitialContent) return
  hasAnimatedInitialContent = true
  await nextTick()
  enterPageContent(pageContentScope.value as HTMLElement | undefined)
}, { flush: 'post' })

</script>

<template>
  <MotionPage>
    <main
      ref="pageContentScope"
      class="workspace-page dashboard-home-page"
    >
      <span
        data-page-large-title
        class="sr-only"
      >工作台</span>

      <Alert
        v-if="error"
        variant="destructive"
        class="mb-6"
      >
        <AlertTitle>工作台加载失败</AlertTitle>
        <AlertDescription class="flex items-center justify-between gap-4">
          <span>{{ error }}</span>
          <Button
            variant="secondary"
            size="sm"
            @click="load"
          >
            重试
          </Button>
        </AlertDescription>
      </Alert>

      <LoadingState
        v-else-if="loading"
        placement="page"
        label="正在加载工作台..."
      />

      <template v-else-if="currentCourse">
        <DashboardWelcome
          :course="currentCourse"
          :next-action="nextAction"
          @create-task="taskDialogOpen = true"
        />

        <WorkspaceColumns
          class="dashboard-workbench-layout relative isolate w-full min-w-0"
          main-class="dashboard-workbench-primary"
          context-class="dashboard-workbench-context"
          context-label="课程上下文"
          :data-dashboard-guidance="showConstructionGuide ? 'true' : 'false'"
        >
          <div class="dashboard-workbench-tasks">
            <DashboardTaskQueue
              :tasks="actionableTasks"
              :resources="recentResources"
              :course-id="currentCourse.id"
              :course-resource-count="currentCourse.resource_count"
              :can-review="auth.isAdmin"
              :pending-candidate-count="taskOverview.pending"
              :failed-task-count="taskOverview.failed"
            />
            <DashboardBottomSection
              :course="currentCourse"
              :resources="recentResources"
              :nodes="recentNodes"
              :tasks="recentTasks"
              :load-error="recentActivityError"
              @retry="load"
            />
          </div>

          <template #context>
            <div class="dashboard-workbench-overview">
              <DashboardCourseOverview
                :course="currentCourse"
              />
            </div>
            <div
              v-if="showConstructionGuide"
              class="dashboard-workbench-flow"
            >
              <DashboardConstructionFlow
                :course="currentCourse"
              />
            </div>
            <DashboardGraphPreview
              v-if="currentCourse.node_count > 0"
              :course-id="currentCourse.id"
              :nodes="graphNodes"
              :edges="featuredEdges"
              :node-count="currentCourse.node_count"
              :relation-count="currentCourse.relation_count"
              compact
            />
            <DashboardCourseInformation :course="currentCourse" />
          </template>
        </WorkspaceColumns>
      </template>

      <Empty
        v-else
        class="dashboard-home-empty text-center"
      >
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <IconFileDescription class="size-8 text-muted-foreground" />
          </EmptyMedia>
          <EmptyTitle>还没有课程</EmptyTitle>
          <EmptyDescription>创建课程并上传资源后，这里会显示真实的课程建设数据。</EmptyDescription>
        </EmptyHeader>
        <Button
          size="sm"
          @click="router.push(routePaths.courses)"
        >
          进入课程管理
        </Button>
      </Empty>

      <DashboardTaskDialog
        v-if="currentCourse"
        v-model:open="taskDialogOpen"
        :course-id="currentCourse.id"
        @started="handleTaskStarted"
      />
    </main>
  </MotionPage>
</template>

<style src="../styles/domains/dashboard.css"></style>
<style src="../styles/domains/dashboard-home-layout.css"></style>
<style src="../styles/domains/dashboard-home-flow.css"></style>
<style src="../styles/domains/dashboard-home-overview.css"></style>
<style src="../styles/domains/dashboard-home-task-board.css"></style>
<style src="../styles/domains/dashboard-home-activity.css"></style>
<style src="../styles/domains/dashboard-home-graph-preview.css"></style>
<style src="../styles/domains/dashboard-home-responsive.css"></style>
