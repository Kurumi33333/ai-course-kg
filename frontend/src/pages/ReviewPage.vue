<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconSparkles,
} from '@tabler/icons-vue'
import { useEventListener } from '@vueuse/core'
import { resourceApi } from '../api'
import { errorText } from '../api/client'
import PageHeader from '../components/app/PageHeader.vue'
import ReviewBulkConfirmSheet from '../components/review/ReviewBulkConfirmSheet.vue'
import ReviewDetailDialog from '../components/review/ReviewDetailDialog.vue'
import ReviewEvidenceWorkspace from '../components/review/ReviewEvidenceWorkspace.vue'
import ReviewQueueSkeleton from '../components/review/ReviewQueueSkeleton.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import { Button } from '../components/ui/button'
import { useReviewQueue } from '../composables/useReviewQueue'
import {
  candidateNodeTypes as nodeTypes,
  candidateRelationTypes as relationTypes,
  canReviewCandidate,
  type ReviewCandidate,
} from '../domain/reviewModel'
import { uiConfig } from '../design/tokens'
import { openUrlInNewTab } from '../lib/open-url'
import type { Resource, ResourceSegment } from '../types'

const {
  bulkConfirmOpen,
  bulkResult,
  bulkLoading,
  bulkAccept,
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
  loading,
  nodeEdit,
  nodeEditError,
  nodeFieldErrors,
  openDetail,
  overallCounts,
  relationEdit,
  relationEditError,
  relationFieldErrors,
  resources,
  reviewedCount,
  reviewProgress,
  reviewTotal,
  rows,
  saveNode,
  saveRelation,
  status,
  taskId,
} = useReviewQueue()

const selectedIndex = ref(0)
const activeIndex = computed(() => Math.min(selectedIndex.value, Math.max(rows.value.length - 1, 0)))
const selectedCandidate = computed(() => rows.value[activeIndex.value] ?? null)
const selectedResource = computed(() => (
  selectedCandidate.value
    ? resources.value.find((resource) => resource.id === selectedCandidate.value?.resource_id) ?? null
    : null
))
const openingResourceId = ref<number | null>(null)
const loadingSourceIds = ref(new Set<number>())
const resourceSegmentsById = ref<Record<number, ResourceSegment[]>>({})
const resourceSegmentRequests = new Map<number, Promise<ResourceSegment[]>>()
const selectedSourceSegments = computed(() => (
  selectedResource.value ? resourceSegmentsById.value[selectedResource.value.id] ?? [] : []
))
const selectedSourceLoading = computed(() => (
  selectedResource.value ? loadingSourceIds.value.has(selectedResource.value.id) : false
))

async function loadResourceSegments(resourceId: number) {
  if (Object.hasOwn(resourceSegmentsById.value, resourceId)) return resourceSegmentsById.value[resourceId] ?? []

  let request = resourceSegmentRequests.get(resourceId)
  if (!request) {
    const nextLoading = new Set(loadingSourceIds.value)
    nextLoading.add(resourceId)
    loadingSourceIds.value = nextLoading
    request = resourceApi.segments(resourceId)
      .catch(() => [])
      .then((segments) => {
        resourceSegmentsById.value = { ...resourceSegmentsById.value, [resourceId]: segments }
        return segments
      })
      .finally(() => {
        resourceSegmentRequests.delete(resourceId)
        const updatedLoading = new Set(loadingSourceIds.value)
        updatedLoading.delete(resourceId)
        loadingSourceIds.value = updatedLoading
      })
    resourceSegmentRequests.set(resourceId, request)
  }

  return request
}

watch([taskId, status], () => {
  selectedIndex.value = 0
})
watch(selectedResource, (resource) => {
  if (resource) void loadResourceSegments(resource.id)
}, { immediate: true })

const lastDetailTrigger = ref<HTMLElement | null>(null)

function getShortcutCandidate() {
  const editingCandidate = editingNode.value || editingRelation.value
  if (editingCandidate) return editingCandidate
  return selectedCandidate.value
}

function moveCandidate(direction: -1 | 1) {
  if (loading.value || !rows.value.length) return
  selectedIndex.value = Math.min(rows.value.length - 1, Math.max(0, activeIndex.value + direction))
}

async function openSourceResource(resource: Resource) {
  openingResourceId.value = resource.id
  error.value = ''
  try {
    const result = await resourceApi.open(resource)
    if (result.kind === 'external') {
      openUrlInNewTab(result.url)
      return
    }
    openUrlInNewTab(URL.createObjectURL(result.blob))
  } catch (caught) {
    error.value = errorText(caught)
  } finally {
    openingResourceId.value = null
  }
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

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  const target = event.target as HTMLElement | null
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return

  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    moveCandidate(-1)
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault()
    moveCandidate(1)
  }

  if ((event.key === 'a' || event.key === 'A') && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const candidate = getShortcutCandidate()
    if (candidate && canReviewCandidate(candidate) && busy.value !== candidate.id) {
      event.preventDefault()
      void decide(true, candidate)
    }
  }

  if ((event.key === 'r' || event.key === 'R') && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const candidate = getShortcutCandidate()
    if (candidate && busy.value !== candidate.id) {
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
        :description="`${course?.name || `课程 #${courseId}`} · ${taskId ? `任务 #${taskId}` : '全部审核任务'}`"
        title="审核中心"
      >
        <template #actions>
          <div class="review-header-actions">
            <div
              class="review-header-progress"
              role="meter"
              :aria-valuemin="0"
              :aria-valuemax="reviewTotal"
              :aria-valuenow="reviewedCount"
              :aria-label="`已完成 ${reviewedCount} / ${reviewTotal} 条审核`"
            >
              <span class="review-header-pending"><strong>{{ overallCounts.pending }}</strong> 待审核</span>
              <span class="review-header-complete">已完成 {{ reviewedCount }}</span>
              <span class="review-header-progress-track" aria-hidden="true">
                <span :style="{ width: `${reviewProgress}%` }" />
              </span>
            </div>
            <nav
              v-if="!loading && rows.length"
              class="review-item-navigation"
              aria-label="候选切换"
            >
              <Button
                variant="outline"
                size="sm"
                :disabled="activeIndex === 0"
                aria-label="上一条候选"
                @click="moveCandidate(-1)"
              >
                <IconChevronLeft class="size-4" aria-hidden="true" />
                <span>上一条</span>
              </Button>
              <span class="review-item-position" aria-live="polite">{{ activeIndex + 1 }} / {{ rows.length }}</span>
              <Button
                variant="outline"
                size="sm"
                :disabled="activeIndex >= rows.length - 1"
                aria-label="下一条候选"
                @click="moveCandidate(1)"
              >
                <span>下一条</span>
                <IconChevronRight class="size-4" aria-hidden="true" />
              </Button>
            </nav>
            <span
              v-else-if="isAggregate"
              class="review-header-hint"
            >
              选择具体任务后可批量通过
            </span>
            <Button
              variant="outline"
              size="sm"
              class="review-header-bulk-button text-xs gap-1.5 shadow-2xs"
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

      <div class="review-decision-queue">
        <ReviewQueueSkeleton v-if="loading" />

        <EmptyState
          v-else-if="!rows.length"
          title="全部候选已审核完毕"
          description="当前课程的所有抽取候选均已处理完成，正式图谱已同步更新。"
        />

        <ReviewEvidenceWorkspace
          v-else-if="selectedCandidate"
          :candidate="selectedCandidate"
          :status="status"
          :busy="busy"
          :resource="selectedResource"
          :source-segments="selectedSourceSegments"
          :loading-source="selectedSourceLoading"
          :opening-resource="openingResourceId === selectedResource?.id"
          @decide="decide"
          @detail="handleDetail"
          @open-resource="openSourceResource"
        />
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
