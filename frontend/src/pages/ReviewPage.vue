<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { AnimatePresence, motion } from 'motion-v'
import { IconCheck } from '@/components/icons/lucide-motion-adapter'
import PageHeader from '../components/app/PageHeader.vue'
import ReviewBulkConfirmSheet from '../components/review/ReviewBulkConfirmSheet.vue'
import ReviewCandidateQueue from '../components/review/ReviewCandidateQueue.vue'
import ReviewDetailDialog from '../components/review/ReviewDetailDialog.vue'
import ReviewEvidenceWorkspace from '../components/review/ReviewEvidenceWorkspace.vue'
import ReviewHeaderActions from '../components/review/ReviewHeaderActions.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import { useReviewQueue } from '../composables/useReviewQueue'
import { useReviewCandidateNavigation } from '../composables/useReviewCandidateNavigation'
import { useReviewSourceSegments } from '../composables/useReviewSourceSegments'
import { useResourceOpening } from '../composables/useResourceOpening'
import {
  type ReviewCandidate,
} from '../domain/reviewModel'
import { knowledgeNodeTypes, knowledgeRelationTypes } from '../domain/graphModel'
import { appConfig } from '../config'

const {
  bulkConfirmOpen,
  bulkResult,
  bulkLoading,
  bulkAccept,
  bulkActionDisabled,
  busy,
  closeDetail,
  course,
  courseId,
  decide,
  detailOpen,
  editingNode,
  editingRelation,
  error,
  isAggregate,
  loadError,
  contextError,
  loading,
  nodeEdit,
  nodeEditError,
  nodeFieldErrors,
  openDetail,
  openBulkConfirm,
  overallCounts,
  page,
  pageCount,
  pageOffset,
  relationEdit,
  relationEditError,
  relationFieldErrors,
  resourceMap,
  resources,
  reviewedCount,
  reviewProgress,
  reviewTotal,
  rows,
  reloadQueue,
  reloadContext,
  saveNode,
  saveRelation,
  setPage,
  status,
  taskId,
  total,
} = useReviewQueue()

const navigation = useReviewCandidateNavigation({
  rows,
  taskId,
  loading,
  page,
  pageCount,
  pageOffset,
  busy,
  setPage,
  getShortcutCandidate: () => editingNode.value || editingRelation.value,
  decide,
})
const {
  activeIndex,
  candidateDirection,
  candidateTransition,
  candidateVariants,
  currentPosition,
  moveCandidate,
  reducedMotion,
  selectedCandidate,
  selectedIndex,
} = navigation
const selectedResource = computed(() => (
  selectedCandidate.value
    ? resources.value.find((resource) => resource.id === selectedCandidate.value?.resource_id) ?? null
    : null
))
const resourceOpenError = ref('')
const { openingResourceId, open: openSourceResource } = useResourceOpening(resourceOpenError)
const {
  selectedSourceSegments,
  selectedSourceLoading,
  selectedSourceError,
  retrySelectedSourceSegments,
} = useReviewSourceSegments(selectedResource)

watch(() => selectedCandidate.value?.id, () => {
  resourceOpenError.value = ''
})

const lastDetailTrigger = ref<HTMLElement | null>(null)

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
</script>

<template>
  <MotionPage>
    <main class="workspace-page review-decision-page">
      <PageHeader
        :description="`${course?.name || `课程 #${courseId}`} · ${taskId ? `任务 #${taskId}` : '全部审核任务'}`"
        title="审核中心"
      >
        <template #actions>
          <ReviewHeaderActions
            :pending-count="overallCounts.pending"
            :reviewed-count="reviewedCount"
            :review-total="reviewTotal"
            :review-progress="reviewProgress"
            :reduced-motion="reducedMotion"
            :loading="loading"
            :row-count="rows.length"
            :active-index="activeIndex"
            :page="page"
            :page-count="pageCount"
            :current-position="currentPosition"
            :total="total"
            :is-aggregate="isAggregate"
            :bulk-disabled="bulkActionDisabled"
            @move-candidate="moveCandidate"
            @open-bulk-confirm="openBulkConfirm"
          />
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
      <ErrorState
        v-if="contextError && !loading"
        class="mb-4"
        :message="contextError"
        show-retry
        retry-label="重试加载课程信息"
        @retry="reloadContext"
      />

      <div class="review-decision-queue">
        <LoadingState
          v-if="loading"
          placement="page"
          label="正在加载审核队列..."
        />

        <ErrorState
          v-else-if="loadError"
          :message="loadError"
          show-retry
          retry-label="重试加载审核队列"
          @retry="reloadQueue"
        />

        <EmptyState
          v-else-if="!error && !rows.length"
          title="全部候选已审核完毕"
          description="当前课程的所有抽取候选均已处理完成，正式图谱已同步更新。"
        />

        <div
          v-else-if="rows.length"
          class="review-decision-desk"
        >
          <ReviewCandidateQueue
            :rows="rows"
            :busy="busy"
            :resource-map="resourceMap"
            :selected-index="activeIndex"
            :position-offset="pageOffset"
            :total-count="total"
            @select="selectedIndex = $event"
          />
          <AnimatePresence
            mode="wait"
            :initial="false"
            :custom="candidateDirection"
          >
            <motion.div
              v-if="selectedCandidate"
              :key="selectedCandidate.id"
              :variants="candidateVariants"
              initial="enter"
              animate="center"
              exit="exit"
              :transition="candidateTransition"
              class="review-evidence-stage min-w-0 w-full"
            >
              <ReviewEvidenceWorkspace
                :candidate="selectedCandidate"
                :status="status"
                :busy="busy"
                :resource="selectedResource"
                :source-segments="selectedSourceSegments"
                :loading-source="selectedSourceLoading"
                :source-error="selectedSourceError"
                :resource-open-error="resourceOpenError"
                :opening-resource="openingResourceId === selectedResource?.id"
                @decide="decide"
                @detail="handleDetail"
                @open-resource="openSourceResource"
                @retry-source="retrySelectedSourceSegments"
              />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <ReviewDetailDialog
        :open="detailOpen"
        :kind="editingNode ? 'nodes' : 'relations'"
        :editing-node="editingNode"
        :editing-relation="editingRelation"
        :node-edit="nodeEdit"
        :node-edit-error="nodeEditError"
        :node-field-errors="nodeFieldErrors"
        :relation-edit="relationEdit"
        :relation-edit-error="relationEditError"
        :relation-field-errors="relationFieldErrors"
        :busy="busy"
        :node-types="knowledgeNodeTypes"
        :relation-types="knowledgeRelationTypes"
        @close="handleCloseDetail"
        @save-node="saveNode"
        @save-relation="saveRelation"
        @update:node-edit="updateNodeEdit"
        @update:relation-edit="updateRelationEdit"
      />

      <ReviewBulkConfirmSheet
        :open="bulkConfirmOpen"
        :bulk-loading="bulkLoading"
        :minimum-confidence="appConfig.bulkAcceptMinConfidence"
        :pending-count="overallCounts.pending"
        @update:open="bulkConfirmOpen = $event"
        @confirm="bulkAccept"
      />
    </main>
  </MotionPage>
</template>

<style src="../styles/domains/review.css"></style>
<style src="../styles/domains/review-workspace.css"></style>
