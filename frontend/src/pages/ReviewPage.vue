<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  IconCheck,
  IconSparkles,
} from '@tabler/icons-vue'
import { useEventListener } from '@vueuse/core'
import PageHeader from '../components/app/PageHeader.vue'
import ReviewBulkConfirmSheet from '../components/review/ReviewBulkConfirmSheet.vue'
import ReviewCandidateQueue from '../components/review/ReviewCandidateQueue.vue'
import ReviewCommandBar from '../components/review/ReviewCommandBar.vue'
import ReviewDetailDialog from '../components/review/ReviewDetailDialog.vue'
import ReviewProgressPanel from '../components/review/ReviewProgressPanel.vue'
import ReviewQueueSkeleton from '../components/review/ReviewQueueSkeleton.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import { Button } from '../components/ui/button'
import { useReviewQueue } from '../composables/useReviewQueue'
import { useListKeyboardNavigation } from '../composables/useListKeyboardNavigation'
import {
  candidateNodeTypes as nodeTypes,
  candidateRelationTypes as relationTypes,
  canReviewCandidate,
  type ReviewCandidate,
  type ReviewKind,
  type ReviewStatus,
} from '../domain/reviewModel'
import { vSmoothCorner } from '../directives/smoothCorner'
import { uiConfig } from '../design/tokens'

const {
  bulkConfirmOpen,
  bulkResult,
  bulkLoading,
  bulkAccept,
  busy,
  closeDetail,
  course,
  courseId,
  counts,
  decide,
  detailOpen,
  editingNode,
  editingRelation,
  error,
  isAggregate,
  kind,
  kindLabel,
  loading,
  nodeEdit,
  nodeEditError,
  nodeFieldErrors,
  openDetail,
  overallCounts,
  page,
  pageCount,
  relationEdit,
  relationEditError,
  relationFieldErrors,
  resourceMap,
  reviewedCount,
  reviewProgress,
  reviewTotal,
  rows,
  saveNode,
  saveRelation,
  selectKind,
  selectStatus,
  selectTask,
  setPage,
  status,
  taskId,
  tasks,
  total,
} = useReviewQueue()

const lastDetailTrigger = ref<HTMLElement | null>(null)

const { selectedIndex, reset: resetKeyboardSelection } = useListKeyboardNavigation({
  itemCount: computed(() => rows.value.length),
  enabled: computed(() => rows.value.length > 0),
  onOpen(index) {
    const candidate = rows.value[index]
    if (candidate) handleDetail(candidate)
  },
})
watch(() => [status.value, kind.value, taskId.value], resetKeyboardSelection)

function getShortcutCandidate() {
  const editingCandidate = editingNode.value || editingRelation.value
  if (editingCandidate) return editingCandidate

  const selectedCandidate = rows.value[selectedIndex.value]
  if (selectedCandidate && canReviewCandidate(selectedCandidate)) return selectedCandidate

  return rows.value.find((item) => canReviewCandidate(item))
}

function handleDetail(candidate: ReviewCandidate) {
  lastDetailTrigger.value = document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null
  openDetail(candidate)
}

function handleCloseDetail() {
  closeDetail()
  lastDetailTrigger.value = null
}

function updateNodeEdit(update: Partial<typeof nodeEdit.value>) {
  Object.assign(nodeEdit.value, update)
}

function updateRelationEdit(update: Partial<typeof relationEdit.value>) {
  Object.assign(relationEdit.value, update)
}

watch(detailOpen, (open, wasOpen) => {
  if (open || !wasOpen) return
  const trigger = lastDetailTrigger.value
  lastDetailTrigger.value = null
  void nextTick(() => trigger?.focus({ preventScroll: true }))
})

function handleKindChange(value: ReviewKind) {
  selectKind(value)
}

function handleStatusChange(value: ReviewStatus) {
  selectStatus(value)
}

function handleTaskSelect(value: unknown) {
  selectTask(value)
}

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  const target = event.target as HTMLElement | null
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return

  if ((event.key === 'a' || event.key === 'A') && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const candidate = getShortcutCandidate()
    if (candidate && canReviewCandidate(candidate) && busy.value !== candidate.id) {
      event.preventDefault()
      void decide(true, candidate)
    }
  }

  if ((event.key === 'r' || event.key === 'R') && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const candidate = getShortcutCandidate()
    if (candidate && canReviewCandidate(candidate) && busy.value !== candidate.id) {
      event.preventDefault()
      void decide(false, candidate)
    }
  }
})
</script>

<template>
  <MotionPage>
    <main class="workspace-page review-decision-page">
      <PageHeader
        :eyebrow="`${course?.name || `课程 #${courseId}`} · ${taskId ? `任务 #${taskId}` : '全部审核任务'}`"
        title="审核候选知识"
        description="先核对待审核内容；通过后写入知识图谱，拒绝内容仍可在历史状态中查看。"
      >
        <template #actions>
          <div class="review-page-actions">
            <span
              v-if="isAggregate"
              class="text-xs text-muted-foreground"
            >
              选择具体任务后可批量通过
            </span>
            <Button
              variant="outline"
              size="sm"
              class="text-xs gap-1.5 shadow-2xs"
              :disabled="overallCounts.pending === 0 || isAggregate"
              @click="bulkConfirmOpen = true"
            >
              <IconSparkles class="size-3.5 text-foreground" />
              <span>通过高置信候选</span>
            </Button>
          </div>
        </template>
      </PageHeader>

      <div
        v-if="bulkResult"
        class="review-bulk-result"
        role="status"
      >
        <IconCheck class="size-4 shrink-0" />
        <span>批量通过 {{ bulkResult.accepted_nodes }} 个知识点、{{ bulkResult.accepted_relations }} 个关系。</span>
        <span
          v-if="bulkResult.failed_nodes.length || bulkResult.failed_relations.length"
          class="text-muted-foreground ml-1"
        >
          ({{ bulkResult.failed_nodes.length + bulkResult.failed_relations.length }} 条失败已保留)
        </span>
      </div>

      <ErrorState
        v-if="error"
        class="mb-4"
        :message="error"
      />

      <div class="review-decision-workspace">
        <aside
          class="review-decision-summary"
          aria-label="审核队列概况"
        >
          <ReviewProgressPanel
            :pending="overallCounts.pending"
            :reviewed="reviewedCount"
            :total="reviewTotal"
            :progress="reviewProgress"
            :accepted="overallCounts.accepted"
            :rejected="overallCounts.rejected"
          />
        </aside>
        <section
          v-smooth-corner
          class="workspace-section review-decision-queue"
        >
          <ReviewCommandBar
            :kind="kind"
            :status="status"
            :counts="counts"
            :task-id="taskId"
            :tasks="tasks"
            :resource-map="resourceMap"
            :pending-count="overallCounts.pending"
            @kind-change="handleKindChange"
            @status-change="handleStatusChange"
            @task-change="handleTaskSelect"
          />

          <ReviewQueueSkeleton v-if="loading" />

          <EmptyState
            v-else-if="!rows.length"
            :title="`当前状态下暂无${kindLabel}`"
            description="从课程资源抽取或切换审核范围/状态后即可查看。"
          />

          <ReviewCandidateQueue
            v-else
            :rows="rows"
            :status="status"
            :busy="busy"
            :resource-map="resourceMap"
            :selected-index="selectedIndex"
            :page="page"
            :page-count="pageCount"
            :total="total"
            @decide="decide"
            @detail="handleDetail"
            @page-change="setPage"
          />
        </section>
      </div>

      <ReviewDetailDialog
        :open="detailOpen"
        :kind="kind"
        :editing-node="editingNode"
        :editing-relation="editingRelation"
        :node-edit="nodeEdit"
        :node-edit-error="nodeEditError"
        :node-field-errors="nodeFieldErrors"
        :relation-edit="relationEdit"
        :relation-edit-error="relationEditError"
        :relation-field-errors="relationFieldErrors"
        :busy="busy"
        :node-types="nodeTypes"
        :relation-types="relationTypes"
        @close="handleCloseDetail"
        @save-node="saveNode"
        @save-relation="saveRelation"
        @update:node-edit="updateNodeEdit"
        @update:relation-edit="updateRelationEdit"
      />

      <ReviewBulkConfirmSheet
        :open="bulkConfirmOpen"
        :bulk-loading="bulkLoading"
        :minimum-confidence="uiConfig.bulkAcceptMinConfidence"
        :pending-count="overallCounts.pending"
        @update:open="bulkConfirmOpen = $event"
        @confirm="bulkAccept"
      />
    </main>
  </MotionPage>
</template>
