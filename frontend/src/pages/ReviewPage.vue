<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import PageHeader from '../components/app/PageHeader.vue'
import ReviewCandidateList from '../components/review/ReviewCandidateList.vue'
import ReviewDetailForm from '../components/review/ReviewDetailForm.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs'
import { Progress } from '../components/ui/progress'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { useMediaQuery } from '@vueuse/core'
import { useReviewQueue } from '../composables/useReviewQueue'
import { vSmoothCorner } from '../directives/smoothCorner'
import {
  candidateNodeTypes as nodeTypes,
  candidateRelationTypes as relationTypes,
  reviewStatuses as statuses,
} from '../domain/reviewModel'
import { responsiveAcceptanceTokens, uiConfig } from '../design/tokens'

const isMobileReview = useMediaQuery(`(max-width: ${responsiveAcceptanceTokens.mobileBreakpointPx - 1}px)`)

const {
  bulkConfirmOpen,
  bulkResult,
  bulkLoading,
  bulkAccept,
  busy,
  candidateEvidence,
  candidateName,
  candidateType,
  candidateValidationMessage,
  canReviewCandidate,
  closeDetail,
  confidencePercent,
  counts,
  course,
  courseId,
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

function handleDetail(candidate: Parameters<typeof openDetail>[0]) {
  lastDetailTrigger.value = document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null
  openDetail(candidate)
}

function handleCloseDetail() {
  closeDetail()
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

function handleKindTab(value: unknown) {
  if (value === 'nodes' || value === 'relations') selectKind(value)
}

function handleStatusTab(value: unknown) {
  if (typeof value === 'string' && statuses.some((item) => item.value === value)) {
    selectStatus(value as (typeof statuses)[number]['value'])
  }
}

function handleTaskSelect(value: unknown) {
  selectTask(value)
}

function taskPendingCount(task: { pending_candidate_node_count?: number; pending_candidate_relation_count?: number }) {
  return (task.pending_candidate_node_count || 0) + (task.pending_candidate_relation_count || 0)
}
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="review-page-container">
        <PageHeader
          :eyebrow="`${course?.name || `课程 #${courseId}`} · ${taskId ? `任务 #${taskId}` : '全部审核任务'}`"
          title="审核候选知识"
          description="先核对待审核内容；通过后写入知识图谱，拒绝内容仍可在历史状态中查看。"
        >
          <template #actions>
            <span
              v-if="isAggregate"
              class="review-bulk-hint"
            >选择具体任务后可批量通过</span>
            <AppButton
              icon="sparkles"
              variant="primary-outline"
              :disabled="overallCounts.pending === 0 || isAggregate"
              @click="bulkConfirmOpen = true"
            >
              通过高置信候选
            </AppButton>
          </template>
        </PageHeader>

        <section
          v-smooth-corner
          class="review-progress-panel"
          aria-label="当前审核进度"
        >
          <div class="review-progress-copy">
            <strong>{{ overallCounts.pending }} 条待处理</strong>
            <small>已完成 {{ reviewedCount }} / {{ reviewTotal }} 条</small>
          </div>
          <div class="review-progress-track">
            <Progress
              :model-value="reviewProgress"
              class="review-progress-bar"
              :aria-label="`审核进度 ${reviewProgress}%`"
            />
            <strong>{{ reviewProgress }}%</strong>
          </div>
          <dl class="review-progress-counts">
            <div><dt>已通过</dt><dd>{{ overallCounts.accepted }}</dd></div>
            <div><dt>已拒绝</dt><dd>{{ overallCounts.rejected }}</dd></div>
          </dl>
        </section>

        <ErrorState
          v-if="error"
          class="mb-4"
          :message="error"
        />
        <div
          v-if="bulkResult"
          class="review-bulk-result"
          role="status"
        >
          <AppIcon
            name="check"
            :size="18"
          />
          <span>批量通过 {{ bulkResult.accepted_nodes }} 个知识点、{{ bulkResult.accepted_relations }} 个关系。</span>
          <span v-if="bulkResult.failed_nodes.length || bulkResult.failed_relations.length">
            {{ bulkResult.failed_nodes.length + bulkResult.failed_relations.length }} 条失败结果已保留，可在当前队列中查看原因。
          </span>
        </div>
        <div class="review-workspace-grid">
          <section
            v-smooth-corner
            class="review-workspace"
          >
            <div class="review-command-bar">
              <div>
                <h2>{{ status === 'pending' ? '逐条确认候选内容' : `${statuses.find((item) => item.value === status)?.label}记录` }}</h2>
                <small v-if="status === 'pending'">建议先处理高置信内容，详情中可核对原文证据。</small>
              </div>
              <div class="review-task-filter">
                <span>审核范围</span>
                <Select
                  :key="`review-task-scope-${taskId ?? 'all'}-${tasks.length}-${overallCounts.pending}`"
                  :model-value="taskId ? String(taskId) : 'all'"
                  @update:model-value="handleTaskSelect"
                >
                  <SelectTrigger
                    aria-label="选择审核任务范围"
                    class="review-task-select"
                  >
                    <SelectValue placeholder="全部任务" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="all">
                        全部任务（{{ tasks.length }}） · {{ overallCounts.pending }} 条待审核
                      </SelectItem>
                      <SelectItem
                        v-for="task in tasks"
                        :key="task.id"
                        :value="String(task.id)"
                      >
                        任务 #{{ task.id }} · {{ resourceMap.get(task.resource_id) || '课程资料' }} · {{ taskPendingCount(task) }} 条待审核
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <Tabs
                :model-value="kind"
                class="review-kind-tabs"
                @update:model-value="handleKindTab"
              >
                <TabsList
                  aria-label="候选类型"
                  class="review-tabs-list"
                >
                  <TabsTrigger
                    value="nodes"
                    class="review-tab"
                  >
                    知识点
                  </TabsTrigger>
                  <TabsTrigger
                    value="relations"
                    class="review-tab"
                  >
                    关系
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <Tabs
              :model-value="status"
              class="review-status-tabs"
              @update:model-value="handleStatusTab"
            >
              <TabsList
                aria-label="审核状态"
                class="review-tabs-list"
              >
                <TabsTrigger
                  v-for="item in statuses"
                  :key="item.value"
                  :value="item.value"
                  class="review-tab"
                >
                  {{ item.label }}（{{ counts[item.value] }}）
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <LoadingState
              v-if="loading"
              label="加载候选记录"
            />
            <p
              v-else-if="!rows.length"
              class="review-empty"
            >
              当前状态下暂无{{ kindLabel }}。
            </p>
            <template v-else>
              <div class="review-table-scroll">
                <Table class="review-table">
                  <TableHeader class="review-table-header">
                    <TableRow>
                      <TableHead>
                        候选内容
                      </TableHead>
                      <TableHead>
                        类型
                      </TableHead>
                      <TableHead>
                        置信度
                      </TableHead>
                      <TableHead>
                        抽取来源
                      </TableHead>
                      <TableHead class="text-right">
                        操作
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow
                      v-for="candidate in rows"
                      :key="candidate.id"
                      class="review-row"
                      :data-status="status"
                    >
                      <TableCell class="review-candidate">
                        <strong>{{ candidateName(candidate) }}</strong>
                        <small>{{ candidateEvidence(candidate) }}</small>
                        <small
                          v-if="!canReviewCandidate(candidate)"
                          class="review-validation-error"
                        >{{ candidateValidationMessage(candidate) }}</small>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          class="review-type"
                          :value="candidateType(candidate)"
                          tone="info"
                        />
                      </TableCell>
                      <TableCell>
                        <div class="review-confidence">
                          <span><i :style="{ width: `${confidencePercent(candidate)}%` }" /></span>
                          <strong>{{ confidencePercent(candidate) }}%</strong>
                        </div>
                      </TableCell>
                      <TableCell class="review-source">
                        {{ resourceMap.get(candidate.resource_id) || '课程资料' }}
                      </TableCell>
                      <TableCell class="review-actions text-right">
                        <template v-if="status === 'pending'">
                          <AppButton
                            icon="check"
                            size="sm"
                            variant="success-outline"
                            :loading="busy === candidate.id"
                            :disabled="busy === candidate.id || !canReviewCandidate(candidate)"
                            @click="decide(true, candidate)"
                          >
                            通过
                          </AppButton>
                          <AppButton
                            icon="close"
                            size="sm"
                            variant="danger-outline"
                            :disabled="busy === candidate.id"
                            @click="decide(false, candidate)"
                          >
                            拒绝
                          </AppButton>
                        </template>
                        <AppButton
                          icon="file"
                          size="sm"
                          variant="secondary"
                          :disabled="busy === candidate.id"
                          @click="handleDetail(candidate)"
                        >
                          详情
                        </AppButton>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
              <ReviewCandidateList
                :rows="rows"
                :status="status"
                :busy="busy"
                :resource-map="resourceMap"
                @decide="decide"
                @detail="handleDetail"
              />
            </template>

            <footer class="review-pagination">
              <span>第 {{ page }} / {{ pageCount }} 页，共 {{ total }} 条</span>
              <div class="review-page-buttons">
                <AppButton
                  size="sm"
                  variant="secondary"
                  :disabled="page === 1"
                  icon="back"
                  @click="setPage(page - 1)"
                >
                  上一页
                </AppButton>
                <AppButton
                  size="sm"
                  variant="secondary"
                  :disabled="page === pageCount"
                  icon="next"
                  @click="setPage(page + 1)"
                >
                  下一页
                </AppButton>
              </div>
            </footer>
          </section>

          <aside
            v-if="!isMobileReview"
            v-smooth-corner
            class="review-detail-panel"
            :data-empty="!detailOpen && !editingNode && !editingRelation ? 'true' : undefined"
            aria-label="候选详情"
          >
            <ReviewDetailForm
              :detail-open="detailOpen"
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
          </aside>
        </div>

        <Sheet
          :open="detailOpen && isMobileReview"
          @update:open="(open) => !open && handleCloseDetail()"
        >
          <SheetContent
            side="right"
            class="app-sheet-panel w-full sm:max-w-[var(--kg-sheet-width)]"
          >
            <SheetHeader class="app-sheet-header">
              <SheetTitle>候选详情</SheetTitle>
              <SheetDescription>核对证据并修正字段，保存后才会写入正式知识图谱。</SheetDescription>
            </SheetHeader>
            <div class="app-sheet-content">
              <ReviewDetailForm
                :detail-open="detailOpen"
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
                :show-header="false"
                @close="handleCloseDetail"
                @save-node="saveNode"
                @save-relation="saveRelation"
                @update:node-edit="updateNodeEdit"
                @update:relation-edit="updateRelationEdit"
              />
            </div>
          </SheetContent>
        </Sheet>

        <Sheet
          :open="bulkConfirmOpen"
          @update:open="bulkConfirmOpen = $event"
        >
          <SheetContent
            side="right"
            class="app-sheet-panel w-full sm:max-w-[var(--kg-sheet-width)]"
          >
            <SheetHeader class="app-sheet-header">
              <SheetTitle>批量通过高置信候选</SheetTitle>
              <SheetDescription>{{ `置信度达到 ${Math.round(uiConfig.bulkAcceptMinConfidence * 100)}% 的候选将写入正式知识图谱` }}</SheetDescription>
            </SheetHeader>
            <div class="app-sheet-content">
              <div class="review-bulk-confirm">
                <span><AppIcon
                  name="sparkles"
                  :size="24"
                /></span>
                <h3>确认批量写入</h3>
                <p>此操作会同时处理当前任务中的高置信知识点与关系。请先确认抽取质量符合课程要求。</p>
                <dl>
                  <div><dt>处理范围</dt><dd>知识点与关系</dd></div>
                  <div><dt>最低置信度</dt><dd>{{ Math.round(uiConfig.bulkAcceptMinConfidence * 100) }}%</dd></div>
                  <div><dt>当前待审核</dt><dd>{{ overallCounts.pending }} 条候选</dd></div>
                </dl>
                <div class="review-form-actions">
                  <AppButton
                    variant="secondary"
                    @click="bulkConfirmOpen = false"
                  >
                    取消
                  </AppButton>
                  <AppButton
                    icon="check"
                    :loading="bulkLoading"
                    @click="bulkAccept"
                  >
                    确认通过高置信候选
                  </AppButton>
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
