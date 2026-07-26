<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { courseApi, resourceApi, reviewApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import AppSheet from '../components/primitives/AppSheet.vue'
import AppTab from '../components/primitives/AppTab.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { uiConfig } from '../design/tokens'
import type { CandidateNode, CandidateNodeEdit, CandidateRelation, CandidateRelationEdit, Course, Resource } from '../types'

type ReviewStatus = 'pending' | 'accepted' | 'rejected'
type ReviewKind = 'nodes' | 'relations'
type NodeEditDraft = CandidateNodeEdit & { keywordsText: string }

const route = useRoute()
const courseId = Number(route.params.courseId)
const taskId = Number(route.params.taskId)
const pageSize = uiConfig.reviewPageSize
const statuses: Array<{ value: ReviewStatus; label: string; tone: 'warning' | 'success' | 'danger' }> = [
  { value: 'pending', label: '待审核', tone: 'warning' },
  { value: 'accepted', label: '已通过', tone: 'success' },
  { value: 'rejected', label: '已拒绝', tone: 'danger' },
]
const nodeTypes = ['概念', '算法', '模型', '应用', '章节']
const relationTypes = ['包含关系', '前置关系', '相关关系', '应用关系']

const course = ref<Course | null>(null)
const resources = ref<Resource[]>([])
const nodes = ref<CandidateNode[]>([])
const relations = ref<CandidateRelation[]>([])
const counts = ref<Record<ReviewStatus, number>>({ pending: 0, accepted: 0, rejected: 0 })
const status = ref<ReviewStatus>('pending')
const kind = ref<ReviewKind>('nodes')
const page = ref(1)
const total = ref(0)
const loading = ref(true)
const busy = ref<number | null>(null)
const bulkLoading = ref(false)
const bulkConfirmOpen = ref(false)
const error = ref('')
const editingNode = ref<CandidateNode | null>(null)
const editingRelation = ref<CandidateRelation | null>(null)
const nodeEdit = ref<NodeEditDraft>({ name: '', type: '概念', keywordsText: '' })
const relationEdit = ref<CandidateRelationEdit>({ source_name: '', target_name: '', relation_type: '相关关系' })

const rows = computed(() => kind.value === 'nodes' ? nodes.value : relations.value)
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
const resourceMap = computed(() => new Map(resources.value.map((item) => [item.id, item.original_filename])))
const kindLabel = computed(() => kind.value === 'nodes' ? '知识点候选' : '关系候选')
const detailOpen = computed(() => Boolean(editingNode.value || editingRelation.value))

async function refreshCounts() {
  const result = await Promise.all(statuses.map(async (item) => {
    const data = kind.value === 'nodes'
      ? await reviewApi.nodes(taskId, { status: item.value, pageSize: 1 })
      : await reviewApi.relations(taskId, { status: item.value, pageSize: 1 })
    return [item.value, data.total] as const
  }))
  counts.value = Object.fromEntries(result) as Record<ReviewStatus, number>
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const data = kind.value === 'nodes'
      ? await reviewApi.nodes(taskId, { status: status.value, page: page.value, pageSize })
      : await reviewApi.relations(taskId, { status: status.value, page: page.value, pageSize })
    if (kind.value === 'nodes') nodes.value = data.items as CandidateNode[]
    else relations.value = data.items as CandidateRelation[]
    total.value = data.total
    await refreshCounts()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

async function loadContext() {
  try {
    [course.value, resources.value] = await Promise.all([
      courseApi.detail(courseId),
      resourceApi.list(courseId).then((data) => data.items),
    ])
  } catch (err) {
    error.value = errorText(err)
  }
}

async function decide(accepted: boolean, candidate: CandidateNode | CandidateRelation) {
  if (status.value !== 'pending') return
  busy.value = candidate.id
  error.value = ''
  try {
    if (kind.value === 'nodes') await reviewApi[accepted ? 'acceptNode' : 'rejectNode'](candidate.id)
    else await reviewApi[accepted ? 'acceptRelation' : 'rejectRelation'](candidate.id)
    await load()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    busy.value = null
  }
}

function openDetail(candidate: CandidateNode | CandidateRelation) {
  if (kind.value === 'nodes') {
    const item = candidate as CandidateNode
    editingNode.value = item
    editingRelation.value = null
    nodeEdit.value = {
      name: item.name,
      type: item.type,
      chapter: item.chapter,
      description: item.description,
      keywords: item.keywords,
      keywordsText: (item.keywords || []).join('，'),
      evidence_text: item.evidence_text,
      review_note: '',
    }
  } else {
    const item = candidate as CandidateRelation
    editingRelation.value = item
    editingNode.value = null
    relationEdit.value = {
      source_name: item.source_name,
      target_name: item.target_name,
      relation_type: item.relation_type,
      confidence: Number(item.confidence),
      evidence_text: item.evidence_text,
      review_note: '',
    }
  }
}

function closeDetail() {
  editingNode.value = null
  editingRelation.value = null
}

async function saveNode() {
  if (!editingNode.value) return
  busy.value = editingNode.value.id
  error.value = ''
  try {
    const { keywordsText, ...payload } = nodeEdit.value
    await reviewApi.acceptNodeEdit(editingNode.value.id, {
      ...payload,
      keywords: keywordsText.split(/[，,]/).map((item) => item.trim()).filter(Boolean),
    })
    closeDetail()
    await load()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    busy.value = null
  }
}

async function saveRelation() {
  if (!editingRelation.value) return
  busy.value = editingRelation.value.id
  error.value = ''
  try {
    await reviewApi.acceptRelationEdit(editingRelation.value.id, relationEdit.value)
    closeDetail()
    await load()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    busy.value = null
  }
}

async function bulkAccept() {
  bulkLoading.value = true
  error.value = ''
  try {
    await reviewApi.bulkAccept(taskId, uiConfig.bulkAcceptMinConfidence)
    bulkConfirmOpen.value = false
    await load()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    bulkLoading.value = false
  }
}

function selectKind(nextKind: ReviewKind) {
  if (kind.value === nextKind) return
  kind.value = nextKind
}

function selectStatus(nextStatus: ReviewStatus) {
  if (status.value === nextStatus) return
  status.value = nextStatus
}

function setPage(next: number) {
  page.value = Math.min(pageCount.value, Math.max(1, next))
}

function candidateName(candidate: CandidateNode | CandidateRelation) {
  return kind.value === 'nodes'
    ? (candidate as CandidateNode).name
    : `${(candidate as CandidateRelation).source_name} → ${(candidate as CandidateRelation).target_name}`
}

function candidateType(candidate: CandidateNode | CandidateRelation) {
  return kind.value === 'nodes'
    ? (candidate as CandidateNode).type
    : (candidate as CandidateRelation).relation_type
}

function confidencePercent(candidate: CandidateNode | CandidateRelation) {
  return Math.round(Number(candidate.confidence) * 100)
}

watch([status, kind], () => {
  closeDetail()
  if (page.value !== 1) page.value = 1
  else load()
})
watch(page, load)
onMounted(async () => {
  await Promise.all([loadContext(), load()])
})
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="review-page-container">
        <header class="review-page-hero">
          <div class="review-page-heading">
            <span class="review-eyebrow"><AppIcon name="userCheck" :size="15" />质量审核</span>
            <h1>候选内容审核</h1>
            <p>{{ course?.name || `课程 #${courseId}` }} · 抽取任务 #{{ taskId }}，核对候选内容后写入正式知识图谱。</p>
          </div>
          <AppButton
            icon="sparkles"
            variant="primary-outline"
            :disabled="counts.pending === 0"
            @click="bulkConfirmOpen = true"
          >
            批量通过
          </AppButton>
        </header>

        <section class="review-stat-grid" aria-label="审核状态概览">
          <article v-for="item in statuses" :key="item.value" class="review-stat-card" :data-tone="item.tone">
            <span><AppIcon :name="item.value === 'pending' ? 'clock' : item.value === 'accepted' ? 'check' : 'close'" /></span>
            <div><strong>{{ counts[item.value] }}</strong><small>{{ item.label }}{{ kindLabel }}</small></div>
          </article>
        </section>

        <ErrorState v-if="error" class="mb-4" :message="error" />
        <section class="review-workspace">
          <div class="review-command-bar">
            <div>
              <span class="section-eyebrow">审核队列</span>
              <h2>{{ kindLabel }}</h2>
            </div>
            <nav class="review-kind-tabs" aria-label="候选类型">
              <AppTab :active="kind === 'nodes'" @click="selectKind('nodes')">知识点</AppTab>
              <AppTab :active="kind === 'relations'" @click="selectKind('relations')">关系</AppTab>
            </nav>
          </div>

          <nav class="review-status-tabs" aria-label="审核状态">
            <AppTab
              v-for="item in statuses"
              :key="item.value"
              :active="status === item.value"
              @click="selectStatus(item.value)"
            >
              {{ item.label }}（{{ counts[item.value] }}）
            </AppTab>
          </nav>

          <LoadingState v-if="loading" label="加载候选记录" />
          <p v-else-if="!rows.length" class="review-empty">当前状态下暂无{{ kindLabel }}。</p>
          <template v-else>
            <div class="review-list-head" aria-hidden="true">
              <span>候选内容</span><span>类型</span><span>置信度</span><span>抽取来源</span><span>操作</span>
            </div>
            <div class="review-list">
              <article v-for="candidate in rows" :key="candidate.id" class="review-row">
                <div class="review-candidate">
                  <strong>{{ candidateName(candidate) }}</strong>
                  <small>{{ course?.name || `课程 #${candidate.course_id}` }}</small>
                </div>
                <StatusBadge class="review-type" :value="candidateType(candidate)" tone="info" />
                <div class="review-confidence">
                  <span><i :style="{ width: `${confidencePercent(candidate)}%` }" /></span>
                  <strong>{{ confidencePercent(candidate) }}%</strong>
                </div>
                <span class="review-source">{{ resourceMap.get(candidate.resource_id) || '课程资料' }}</span>
                <div class="review-actions">
                  <template v-if="status === 'pending'">
                    <AppButton icon="check" size="sm" variant="success-outline" :loading="busy === candidate.id" @click="decide(true, candidate)">通过</AppButton>
                    <AppButton icon="close" size="sm" variant="danger-outline" :disabled="busy === candidate.id" @click="decide(false, candidate)">拒绝</AppButton>
                  </template>
                  <AppButton icon="file" size="sm" variant="secondary" :disabled="busy === candidate.id" @click="openDetail(candidate)">详情</AppButton>
                </div>
              </article>
            </div>
          </template>

          <footer class="review-pagination">
            <span>第 {{ page }} / {{ pageCount }} 页，共 {{ total }} 条</span>
            <div class="review-page-buttons">
              <AppButton size="sm" variant="secondary" :disabled="page === 1" icon="back" @click="setPage(page - 1)">上一页</AppButton>
              <AppButton size="sm" variant="secondary" :disabled="page === pageCount" icon="next" @click="setPage(page + 1)">下一页</AppButton>
            </div>
          </footer>
        </section>

        <AppSheet
          :open="detailOpen"
          :title="editingNode ? '编辑候选知识点' : '编辑候选关系'"
          description="核对证据并修正字段，保存后将直接写入正式知识图谱。"
          @close="closeDetail"
        >
          <div v-if="editingNode" class="review-form">
            <label>名称<input v-model="nodeEdit.name" class="field" /></label>
            <label>类型<select v-model="nodeEdit.type" class="field"><option v-for="item in nodeTypes" :key="item">{{ item }}</option></select></label>
            <label>章节<input v-model="nodeEdit.chapter" class="field" /></label>
            <label>关键词<input v-model="nodeEdit.keywordsText" class="field" /></label>
            <label class="span-2">描述<textarea v-model="nodeEdit.description" class="field" /></label>
            <label class="span-2">证据<textarea v-model="nodeEdit.evidence_text" class="field" /></label>
            <div class="span-2 review-form-actions">
              <AppButton variant="secondary" @click="closeDetail">取消</AppButton>
              <AppButton icon="check" :loading="busy === editingNode.id" @click="saveNode">保存并确认</AppButton>
            </div>
          </div>
          <div v-if="editingRelation" class="review-form">
            <label>源节点<input v-model="relationEdit.source_name" class="field" /></label>
            <label>目标节点<input v-model="relationEdit.target_name" class="field" /></label>
            <label>关系类型<select v-model="relationEdit.relation_type" class="field"><option v-for="item in relationTypes" :key="item">{{ item }}</option></select></label>
            <label>置信度<input v-model.number="relationEdit.confidence" class="field" type="number" min="0" max="1" step="0.01" /></label>
            <label class="span-2">证据<textarea v-model="relationEdit.evidence_text" class="field" /></label>
            <div class="span-2 review-form-actions">
              <AppButton variant="secondary" @click="closeDetail">取消</AppButton>
              <AppButton icon="check" :loading="busy === editingRelation.id" @click="saveRelation">保存并确认</AppButton>
            </div>
          </div>
        </AppSheet>

        <AppSheet
          :open="bulkConfirmOpen"
          title="批量通过高置信候选"
          :description="`置信度达到 ${Math.round(uiConfig.bulkAcceptMinConfidence * 100)}% 的候选将写入正式知识图谱`"
          @close="bulkConfirmOpen = false"
        >
          <div class="review-bulk-confirm">
            <span><AppIcon name="sparkles" :size="24" /></span>
            <h3>确认批量写入</h3>
            <p>此操作会同时处理当前任务中的高置信知识点与关系。请先确认抽取质量符合课程要求。</p>
            <dl>
              <div><dt>处理范围</dt><dd>知识点与关系</dd></div>
              <div><dt>最低置信度</dt><dd>{{ Math.round(uiConfig.bulkAcceptMinConfidence * 100) }}%</dd></div>
              <div><dt>当前待审核</dt><dd>{{ counts.pending }} 条{{ kindLabel }}</dd></div>
            </dl>
            <div class="review-form-actions">
              <AppButton variant="secondary" @click="bulkConfirmOpen = false">取消</AppButton>
              <AppButton icon="check" :loading="bulkLoading" @click="bulkAccept">确认批量通过</AppButton>
            </div>
          </div>
        </AppSheet>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
