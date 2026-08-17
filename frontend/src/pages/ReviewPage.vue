<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconEye,
  IconSparkles,
  IconX,
} from '@tabler/icons-vue'
import AppLayout from '../components/layout/AppLayout.vue'
import PageHeader from '../components/app/PageHeader.vue'
import ReviewCandidateList from '../components/review/ReviewCandidateList.vue'
import ReviewDetailForm from '../components/review/ReviewDetailForm.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { Button } from '../components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs'
import { Progress } from '../components/ui/progress'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { useMediaQuery } from '@vueuse/core'
import { useReviewQueue } from '../composables/useReviewQueue'
import { vSmoothCorner } from '../directives/smoothCorner'
import {
  candidateEvidence,
  candidateName,
  candidateType,
  candidateValidationMessage,
  canReviewCandidate,
  confidencePercent,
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

function handleDetail(candidate: Parameters<typeof openDetail>[0]) {
  lastDetailTrigger.value = document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null
  openDetail(candidate)
}

function handleCloseDetail() {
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
      <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <!-- Page Header -->
        <PageHeader
          :eyebrow="`${course?.name || `课程 #${courseId}`} · ${taskId ? `任务 #${taskId}` : '全部审核任务'}`"
          title="审核候选知识"
          description="先核对待审核内容；通过后写入知识图谱，拒绝内容仍可在历史状态中查看。"
        >
          <template #actions>
            <div class="flex items-center gap-3">
              <span
                v-if="isAggregate"
                class="text-xs text-muted-foreground"
              >
                选择具体任务后可批量通过
              </span>
              <Button
                variant="outline"
                size="sm"
                class="rounded-xl h-9 text-xs gap-1.5 shadow-2xs"
                :disabled="overallCounts.pending === 0 || isAggregate"
                @click="bulkConfirmOpen = true"
              >
                <IconSparkles class="size-3.5 text-foreground" />
                <span>通过高置信候选</span>
              </Button>
            </div>
          </template>
        </PageHeader>

        <!-- Progress Hero Card -->
        <section
          v-smooth-corner
          class="flex flex-col md:flex-row md:items-center justify-between gap-6 rounded-2xl border border-border/80 bg-card p-5 shadow-xs"
          aria-label="当前审核进度"
        >
          <!-- Left: Count summary -->
          <div class="space-y-1 min-w-[180px]">
            <div class="text-base font-bold text-foreground">
              {{ overallCounts.pending }} 条待处理
            </div>
            <div class="text-xs text-muted-foreground font-mono">
              已完成 {{ reviewedCount }} / {{ reviewTotal }} 条
            </div>
          </div>

          <!-- Middle: Smooth Progress Track -->
          <div class="flex-1 max-w-md flex items-center gap-3">
            <Progress
              :model-value="reviewProgress"
              class="h-2 rounded-full bg-muted flex-1"
              :aria-label="`审核进度 ${reviewProgress}%`"
            />
            <span class="font-mono text-xs font-bold text-foreground shrink-0 min-w-[36px] text-right">
              {{ reviewProgress }}%
            </span>
          </div>

          <!-- Right: Status counters -->
          <div class="flex items-center gap-3 shrink-0">
            <div class="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              <span>已通过</span>
              <strong class="font-mono font-bold text-foreground">{{ overallCounts.accepted }}</strong>
            </div>
            <div class="flex items-center gap-2 rounded-xl border border-border/60 bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground font-medium">
              <span>已拒绝</span>
              <strong class="font-mono font-bold text-foreground">{{ overallCounts.rejected }}</strong>
            </div>
          </div>
        </section>

        <!-- Bulk Result Status Banner -->
        <div
          v-if="bulkResult"
          class="flex items-center gap-2 p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-xs text-foreground"
          role="status"
        >
          <IconCheck class="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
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

        <!-- Two Column Main Workspace Grid -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <!-- Left Column: Candidate List Workspace (8 Cols) -->
          <section
            v-smooth-corner
            class="lg:col-span-7 xl:col-span-8 flex flex-col rounded-2xl border border-border/80 bg-card p-5 shadow-xs space-y-4"
          >
            <!-- Command Toolbar -->
            <div class="space-y-3 border-b border-border/50 pb-4">
              <!-- Top Row: Title + Scope Selector -->
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 class="text-base font-bold tracking-tight text-foreground">
                    {{ status === 'pending' ? '逐条确认候选内容' : `${statuses.find((item) => item.value === status)?.label}记录` }}
                  </h2>
                  <p
                    v-if="status === 'pending'"
                    class="text-xs text-muted-foreground"
                  >
                    建议先处理高置信内容，详情中可核对原文证据。
                  </p>
                </div>

                <div class="flex items-center gap-2 shrink-0 text-xs">
                  <span class="text-muted-foreground font-medium">审核范围</span>
                  <Select
                    :key="`review-task-scope-${taskId ?? 'all'}-${tasks.length}-${overallCounts.pending}`"
                    :model-value="taskId ? String(taskId) : 'all'"
                    @update:model-value="handleTaskSelect"
                  >
                    <SelectTrigger
                      aria-label="选择审核任务范围"
                      class="h-8 text-xs rounded-lg min-w-[200px]"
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
              </div>

              <!-- Segmented Controls Row (Kind Tabs & Status Tabs) -->
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                <!-- Kind Tabs (Nodes vs Relations) -->
                <Tabs
                  :model-value="kind"
                  class="w-auto"
                  @update:model-value="handleKindTab"
                >
                  <TabsList
                    aria-label="候选类型"
                    class="h-8 p-0.5 rounded-lg bg-muted"
                  >
                    <TabsTrigger
                      value="nodes"
                      class="h-7 rounded-md text-xs px-3 font-semibold"
                    >
                      知识点
                    </TabsTrigger>
                    <TabsTrigger
                      value="relations"
                      class="h-7 rounded-md text-xs px-3 font-semibold"
                    >
                      关系
                    </TabsTrigger>
                  </TabsList>
                </Tabs>

                <!-- Status Tabs (Pending, Accepted, Rejected) -->
                <Tabs
                  :model-value="status"
                  class="w-auto"
                  @update:model-value="handleStatusTab"
                >
                  <TabsList
                    aria-label="审核状态"
                    class="h-8 p-0.5 rounded-lg bg-muted"
                  >
                    <TabsTrigger
                      v-for="item in statuses"
                      :key="item.value"
                      :value="item.value"
                      class="h-7 rounded-md text-xs px-2.5 font-medium"
                    >
                      {{ item.label }}（{{ counts[item.value] }}）
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            </div>

            <!-- Loading State -->
            <LoadingState
              v-if="loading"
              label="加载候选记录"
            />

            <!-- Empty State -->
            <EmptyState
              v-else-if="!rows.length"
              :title="`当前状态下暂无${kindLabel}`"
              description="从课程资源抽取或切换审核范围/状态后即可查看。"
            />

            <!-- Desktop Table & Mobile List -->
            <template v-else>
              <div class="hidden md:block rounded-xl border border-border/70 overflow-hidden">
                <Table>
                  <TableHeader class="bg-muted/40">
                    <TableRow class="hover:bg-transparent">
                      <TableHead class="text-xs font-bold text-foreground">
                        候选内容
                      </TableHead>
                      <TableHead class="text-xs font-bold text-foreground w-24">
                        类型
                      </TableHead>
                      <TableHead class="text-xs font-bold text-foreground w-32">
                        置信度
                      </TableHead>
                      <TableHead class="text-xs font-bold text-foreground w-32">
                        抽取来源
                      </TableHead>
                      <TableHead class="text-xs font-bold text-foreground text-right w-44">
                        操作
                      </TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    <TableRow
                      v-for="candidate in rows"
                      :key="candidate.id"
                      class="hover:bg-muted/30 transition-colors"
                      :data-status="status"
                    >
                      <!-- Candidate Name & Evidence -->
                      <TableCell class="py-3">
                        <div class="space-y-1">
                          <strong class="text-xs font-semibold text-foreground block">
                            {{ candidateName(candidate) }}
                          </strong>
                          <p class="text-[11px] text-muted-foreground line-clamp-1">
                            {{ candidateEvidence(candidate) }}
                          </p>
                          <p
                            v-if="!canReviewCandidate(candidate)"
                            class="text-[11px] text-destructive font-medium"
                          >
                            {{ candidateValidationMessage(candidate) }}
                          </p>
                        </div>
                      </TableCell>

                      <!-- Type -->
                      <TableCell class="py-3">
                        <StatusBadge
                          :value="candidateType(candidate)"
                          tone="info"
                        />
                      </TableCell>

                      <!-- Confidence -->
                      <TableCell class="py-3">
                        <div class="flex items-center gap-2">
                          <div
                            class="h-1.5 w-16 rounded-full bg-muted overflow-hidden"
                            aria-hidden="true"
                          >
                            <div
                              class="h-full bg-foreground rounded-full"
                              :style="{ width: `${confidencePercent(candidate)}%` }"
                            />
                          </div>
                          <span class="font-mono text-xs font-bold text-foreground">
                            {{ confidencePercent(candidate) }}%
                          </span>
                        </div>
                      </TableCell>

                      <!-- Source -->
                      <TableCell class="py-3 text-xs text-muted-foreground truncate max-w-[120px]">
                        {{ resourceMap.get(candidate.resource_id) || '课程资料' }}
                      </TableCell>

                      <!-- Actions -->
                      <TableCell class="py-3 text-right">
                        <div class="flex items-center justify-end gap-1.5">
                          <template v-if="status === 'pending'">
                            <Button
                              size="sm"
                              variant="outline"
                              class="h-7.5 text-xs text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 gap-1"
                              :disabled="busy === candidate.id || !canReviewCandidate(candidate)"
                              @click="decide(true, candidate)"
                            >
                              <IconCheck class="size-3.5" />
                              <span>通过</span>
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              class="h-7.5 text-xs text-destructive border-destructive/30 hover:bg-destructive/10 gap-1"
                              :disabled="busy === candidate.id"
                              @click="decide(false, candidate)"
                            >
                              <IconX class="size-3.5" />
                              <span>拒绝</span>
                            </Button>
                          </template>
                          <Button
                            size="sm"
                            variant="secondary"
                            class="h-7.5 text-xs gap-1 shadow-2xs"
                            :disabled="busy === candidate.id"
                            @click="handleDetail(candidate)"
                          >
                            <IconEye class="size-3.5" />
                            <span>详情</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>

              <!-- Mobile List -->
              <ReviewCandidateList
                :rows="rows"
                :status="status"
                :busy="busy"
                :resource-map="resourceMap"
                @decide="decide"
                @detail="handleDetail"
              />
            </template>

            <!-- Pagination Bar -->
            <footer class="flex items-center justify-between border-t border-border/50 pt-3 text-xs">
              <span class="text-muted-foreground font-medium">第 {{ page }} / {{ pageCount }} 页，共 {{ total }} 条</span>
              <div class="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  class="rounded-lg h-7.5 text-xs shadow-2xs gap-1"
                  :disabled="page <= 1"
                  @click="setPage(page - 1)"
                >
                  <IconArrowLeft class="size-3.5" />
                  <span>上一页</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  class="rounded-lg h-7.5 text-xs shadow-2xs gap-1"
                  :disabled="page >= pageCount"
                  @click="setPage(page + 1)"
                >
                  <span>下一页</span>
                  <IconArrowRight class="size-3.5" />
                </Button>
              </div>
            </footer>
          </section>

          <!-- Right Column: Detail Inspector (4 or 5 Cols) -->
          <aside
            v-if="!isMobileReview"
            v-smooth-corner
            class="lg:col-span-5 xl:col-span-4 rounded-2xl border border-border/80 bg-card p-5 shadow-xs sticky top-20"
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

        <!-- Mobile Detail Sheet -->
        <Sheet
          :open="detailOpen && isMobileReview"
          @update:open="(open) => !open && handleCloseDetail()"
        >
          <SheetContent
            side="right"
            class="w-full sm:max-w-md p-6"
          >
            <SheetHeader class="pb-4 border-b border-border/50">
              <SheetTitle>候选详情</SheetTitle>
              <SheetDescription>核对证据并修正字段，保存后写入知识图谱。</SheetDescription>
            </SheetHeader>
            <div class="mt-4">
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

        <!-- Bulk Confirm Sheet -->
        <Sheet
          :open="bulkConfirmOpen"
          @update:open="bulkConfirmOpen = $event"
        >
          <SheetContent
            side="right"
            class="w-full sm:max-w-md p-6"
          >
            <SheetHeader class="pb-4 border-b border-border/50">
              <SheetTitle>批量通过高置信候选</SheetTitle>
              <SheetDescription>{{ `置信度达到 ${Math.round(uiConfig.bulkAcceptMinConfidence * 100)}% 的候选将写入知识图谱` }}</SheetDescription>
            </SheetHeader>
            <div class="mt-6 space-y-5">
              <div class="flex items-center gap-3 p-4 rounded-xl border border-border/60 bg-muted/30">
                <div class="flex size-10 items-center justify-center rounded-xl bg-foreground text-background">
                  <IconSparkles class="size-5" />
                </div>
                <div class="min-w-0 flex-1">
                  <h4 class="text-xs font-bold text-foreground">
                    确认批量写入
                  </h4>
                  <p class="text-xs text-muted-foreground mt-0.5">
                    此操作会同时处理当前任务中的高置信知识点与关系。
                  </p>
                </div>
              </div>

              <dl class="rounded-xl border border-border/60 bg-card p-4 space-y-2 text-xs">
                <div class="flex justify-between">
                  <dt class="text-muted-foreground">
                    处理范围
                  </dt>
                  <dd class="font-medium text-foreground">
                    知识点与关系
                  </dd>
                </div>
                <div class="flex justify-between">
                  <dt class="text-muted-foreground">
                    最低置信度
                  </dt>
                  <dd class="font-mono font-bold text-foreground">
                    {{ Math.round(uiConfig.bulkAcceptMinConfidence * 100) }}%
                  </dd>
                </div>
                <div class="flex justify-between">
                  <dt class="text-muted-foreground">
                    当前待审核
                  </dt>
                  <dd class="font-mono font-bold text-foreground">
                    {{ overallCounts.pending }} 条候选
                  </dd>
                </div>
              </dl>

              <div class="flex items-center justify-end gap-2 pt-2">
                <Button
                  variant="secondary"
                  size="sm"
                  class="rounded-lg h-8 text-xs"
                  @click="bulkConfirmOpen = false"
                >
                  取消
                </Button>
                <Button
                  size="sm"
                  class="rounded-lg h-8 text-xs gap-1 shadow-2xs"
                  :disabled="bulkLoading"
                  @click="bulkAccept"
                >
                  <IconCheck class="size-3.5" />
                  <span>{{ bulkLoading ? '写入中...' : '确认通过高置信候选' }}</span>
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </main>
    </MotionPage>
  </AppLayout>
</template>

