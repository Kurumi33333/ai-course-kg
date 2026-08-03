<script setup lang="ts">
import CourseWorkflowNav from '../components/course/CourseWorkflowNav.vue'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppFormField from '../components/primitives/AppFormField.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import AppSheet from '../components/primitives/AppSheet.vue'
import AppTab from '../components/primitives/AppTab.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { useReviewQueue } from '../composables/useReviewQueue'
import {
  candidateNodeTypes as nodeTypes,
  candidateRelationTypes as relationTypes,
  reviewStatuses as statuses,
} from '../domain/reviewModel'
import { uiConfig } from '../design/tokens'

const {
  bulkConfirmOpen,
  bulkLoading,
  bulkAccept,
  busy,
  candidateEvidence,
  candidateName,
  candidateType,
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
  kind,
  kindLabel,
  loading,
  nodeEdit,
  openDetail,
  page,
  pageCount,
  relationEdit,
  resourceMap,
  resources,
  reviewedCount,
  reviewProgress,
  reviewTotal,
  rows,
  saveNode,
  saveRelation,
  selectKind,
  selectStatus,
  setPage,
  status,
  taskId,
  total,
} = useReviewQueue()
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="review-page-container">
        <header class="review-page-hero">
          <div class="review-page-heading">
            <span class="review-eyebrow"><AppIcon
              name="userCheck"
              :size="15"
            />{{ course?.name || `课程 #${courseId}` }} · 任务 #{{ taskId }}</span>
            <h1>审核候选知识</h1>
            <p>先核对待审核内容；通过后写入知识图谱，拒绝内容仍可在历史状态中查看。</p>
          </div>
          <AppButton
            icon="sparkles"
            variant="primary-outline"
            :disabled="counts.pending === 0"
            @click="bulkConfirmOpen = true"
          >
            通过高置信候选
          </AppButton>
        </header>

        <CourseWorkflowNav
          :course-id="courseId"
          active="extraction"
          :resource-count="course?.resource_count || resources.length"
          :node-count="course?.node_count || 0"
        />

        <section
          class="review-progress-panel"
          aria-label="当前审核进度"
        >
          <div class="review-progress-copy">
            <span class="section-eyebrow">{{ kindLabel }}</span>
            <strong>{{ counts.pending }} 条待处理</strong>
            <small>已完成 {{ reviewedCount }} / {{ reviewTotal }} 条</small>
          </div>
          <div
            class="review-progress-track"
            :aria-label="`审核进度 ${reviewProgress}%`"
          >
            <span><i :style="{ width: `${reviewProgress}%` }" /></span>
            <strong>{{ reviewProgress }}%</strong>
          </div>
          <dl class="review-progress-counts">
            <div><dt>已通过</dt><dd>{{ counts.accepted }}</dd></div>
            <div><dt>已拒绝</dt><dd>{{ counts.rejected }}</dd></div>
          </dl>
        </section>

        <ErrorState
          v-if="error"
          class="mb-4"
          :message="error"
        />
        <section class="review-workspace">
          <div class="review-command-bar">
            <div>
              <span class="section-eyebrow">当前队列</span>
              <h2>{{ status === 'pending' ? '逐条确认候选内容' : `${statuses.find((item) => item.value === status)?.label}记录` }}</h2>
              <small v-if="status === 'pending'">建议先处理高置信内容，详情中可核对原文证据。</small>
            </div>
            <nav
              class="review-kind-tabs"
              role="tablist"
              aria-label="候选类型"
            >
              <AppTab
                :active="kind === 'nodes'"
                @click="selectKind('nodes')"
              >
                知识点
              </AppTab>
              <AppTab
                :active="kind === 'relations'"
                @click="selectKind('relations')"
              >
                关系
              </AppTab>
            </nav>
          </div>

          <nav
            class="review-status-tabs"
            role="tablist"
            aria-label="审核状态"
          >
            <AppTab
              v-for="item in statuses"
              :key="item.value"
              :active="status === item.value"
              @click="selectStatus(item.value)"
            >
              {{ item.label }}（{{ counts[item.value] }}）
            </AppTab>
          </nav>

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
            <div
              class="review-list-head"
              aria-hidden="true"
            >
              <span>候选内容</span><span>类型</span><span>置信度</span><span>抽取来源</span><span>操作</span>
            </div>
            <div class="review-list">
              <article
                v-for="candidate in rows"
                :key="candidate.id"
                class="review-row"
              >
                <div class="review-candidate">
                  <strong>{{ candidateName(candidate) }}</strong>
                  <small>{{ candidateEvidence(candidate) }}</small>
                </div>
                <StatusBadge
                  class="review-type"
                  :value="candidateType(candidate)"
                  tone="info"
                />
                <div class="review-confidence">
                  <span><i :style="{ width: `${confidencePercent(candidate)}%` }" /></span>
                  <strong>{{ confidencePercent(candidate) }}%</strong>
                </div>
                <span class="review-source">{{ resourceMap.get(candidate.resource_id) || '课程资料' }}</span>
                <div class="review-actions">
                  <template v-if="status === 'pending'">
                    <AppButton
                      icon="check"
                      size="sm"
                      variant="success-outline"
                      :loading="busy === candidate.id"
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
                    @click="openDetail(candidate)"
                  >
                    详情
                  </AppButton>
                </div>
              </article>
            </div>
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

        <AppSheet
          :open="detailOpen"
          :title="editingNode ? '编辑候选知识点' : '编辑候选关系'"
          description="核对证据并修正字段，保存后将直接写入正式知识图谱。"
          @close="closeDetail"
        >
          <form
            v-if="editingNode"
            class="review-form"
            @submit.prevent="saveNode"
          >
            <AppFormField
              id="review-node-name"
              v-model="nodeEdit.name"
              label="名称"
            />
            <AppFormField
              id="review-node-type"
              v-model="nodeEdit.type"
              label="类型"
              control="select"
              :options="nodeTypes"
            />
            <AppFormField
              id="review-node-chapter"
              v-model="nodeEdit.chapter"
              label="章节"
            />
            <AppFormField
              id="review-node-keywords"
              v-model="nodeEdit.keywordsText"
              label="关键词"
            />
            <AppFormField
              id="review-node-description"
              v-model="nodeEdit.description"
              class="span-2"
              label="描述"
              control="textarea"
            />
            <AppFormField
              id="review-node-evidence"
              v-model="nodeEdit.evidence_text"
              class="span-2"
              label="证据"
              control="textarea"
            />
            <div class="span-2 review-form-actions">
              <AppButton
                type="button"
                variant="secondary"
                @click="closeDetail"
              >
                取消
              </AppButton>
              <AppButton
                type="submit"
                icon="check"
                :loading="busy === editingNode.id"
              >
                保存并确认
              </AppButton>
            </div>
          </form>
          <form
            v-if="editingRelation"
            class="review-form"
            @submit.prevent="saveRelation"
          >
            <AppFormField
              id="review-relation-source"
              v-model="relationEdit.source_name"
              label="源节点"
            />
            <AppFormField
              id="review-relation-target"
              v-model="relationEdit.target_name"
              label="目标节点"
            />
            <AppFormField
              id="review-relation-type"
              v-model="relationEdit.relation_type"
              label="关系类型"
              control="select"
              :options="relationTypes"
            />
            <AppFormField
              id="review-relation-confidence"
              v-model="relationEdit.confidence"
              label="置信度"
              type="number"
              min="0"
              max="1"
              step="0.01"
            />
            <AppFormField
              id="review-relation-evidence"
              v-model="relationEdit.evidence_text"
              class="span-2"
              label="证据"
              control="textarea"
            />
            <div class="span-2 review-form-actions">
              <AppButton
                type="button"
                variant="secondary"
                @click="closeDetail"
              >
                取消
              </AppButton>
              <AppButton
                type="submit"
                icon="check"
                :loading="busy === editingRelation.id"
              >
                保存并确认
              </AppButton>
            </div>
          </form>
        </AppSheet>

        <AppSheet
          :open="bulkConfirmOpen"
          title="批量通过高置信候选"
          :description="`置信度达到 ${Math.round(uiConfig.bulkAcceptMinConfidence * 100)}% 的候选将写入正式知识图谱`"
          @close="bulkConfirmOpen = false"
        >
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
              <div><dt>当前待审核</dt><dd>{{ counts.pending }} 条{{ kindLabel }}</dd></div>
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
        </AppSheet>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
