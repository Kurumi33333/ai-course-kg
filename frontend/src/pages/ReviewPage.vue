<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { courseApi, resourceApi, reviewApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import PageHeader from '../components/layout/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppTab from '../components/primitives/AppTab.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import { uiConfig } from '../design/tokens'
import type { CandidateNode, CandidateNodeEdit, CandidateRelation, CandidateRelationEdit, Course, Resource } from '../types'

type ReviewStatus = 'pending' | 'accepted' | 'rejected'
type ReviewKind = 'nodes' | 'relations'
type NodeEditDraft = CandidateNodeEdit & { keywordsText: string }

const route = useRoute()
const courseId = Number(route.params.courseId)
const taskId = Number(route.params.taskId)
const pageSize = 10
const statuses: Array<{ value: ReviewStatus; label: string }> = [
  { value: 'pending', label: '待审核' },
  { value: 'accepted', label: '已通过' },
  { value: 'rejected', label: '已拒绝' },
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
const showBatchMenu = ref(false)
const error = ref('')
const editingNode = ref<CandidateNode | null>(null)
const editingRelation = ref<CandidateRelation | null>(null)
const nodeEdit = ref<NodeEditDraft>({ name: '', type: '概念', keywordsText: '' })
const relationEdit = ref<CandidateRelationEdit>({ source_name: '', target_name: '', relation_type: '相关关系' })

const rows = computed(() => kind.value === 'nodes' ? nodes.value : relations.value)
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
const resourceMap = computed(() => new Map(resources.value.map((item) => [item.id, item.original_filename])))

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
  } catch (err) { error.value = errorText(err) } finally { loading.value = false }
}

async function loadContext() {
  try {
    [course.value, resources.value] = await Promise.all([courseApi.detail(courseId), resourceApi.list(courseId).then((data) => data.items)])
  } catch (err) { error.value = errorText(err) }
}

async function decide(accepted: boolean, candidate: CandidateNode | CandidateRelation) {
  if (status.value !== 'pending') return
  busy.value = candidate.id
  try {
    if (kind.value === 'nodes') await reviewApi[accepted ? 'acceptNode' : 'rejectNode'](candidate.id)
    else await reviewApi[accepted ? 'acceptRelation' : 'rejectRelation'](candidate.id)
    await load()
  } catch (err) { error.value = errorText(err) } finally { busy.value = null }
}

function openDetail(candidate: CandidateNode | CandidateRelation) {
  if (kind.value === 'nodes') {
    const item = candidate as CandidateNode
    editingNode.value = item
    editingRelation.value = null
    nodeEdit.value = { name: item.name, type: item.type, chapter: item.chapter, description: item.description, keywords: item.keywords, keywordsText: (item.keywords || []).join('，'), evidence_text: item.evidence_text, review_note: '' }
  } else {
    const item = candidate as CandidateRelation
    editingRelation.value = item
    editingNode.value = null
    relationEdit.value = { source_name: item.source_name, target_name: item.target_name, relation_type: item.relation_type, confidence: Number(item.confidence), evidence_text: item.evidence_text, review_note: '' }
  }
}

function closeDetail() { editingNode.value = null; editingRelation.value = null }

async function saveNode() {
  if (!editingNode.value) return
  busy.value = editingNode.value.id
  try {
    const { keywordsText, ...payload } = nodeEdit.value
    await reviewApi.acceptNodeEdit(editingNode.value.id, { ...payload, keywords: keywordsText.split(/[，,]/).map((item) => item.trim()).filter(Boolean) })
    closeDetail(); await load()
  } catch (err) { error.value = errorText(err) } finally { busy.value = null }
}

async function saveRelation() {
  if (!editingRelation.value) return
  busy.value = editingRelation.value.id
  try { await reviewApi.acceptRelationEdit(editingRelation.value.id, relationEdit.value); closeDetail(); await load() }
  catch (err) { error.value = errorText(err) } finally { busy.value = null }
}

async function bulkAccept() {
  bulkLoading.value = true
  try { await reviewApi.bulkAccept(taskId, uiConfig.bulkAcceptMinConfidence); await load() }
  catch (err) { error.value = errorText(err) } finally { bulkLoading.value = false }
}

function setPage(next: number) { page.value = Math.min(pageCount.value, Math.max(1, next)) }

watch([status, kind], () => { page.value = 1; closeDetail(); load() })
watch(page, load)
onMounted(async () => { await Promise.all([loadContext(), load()]) })
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="review-page-container">
        <PageHeader title="候选知识点 Review" description="对抽取的候选知识点进行审核，确保知识图谱的质量与准确性">
          <div class="review-batch-wrap">
            <AppButton icon="arrowUpRight" variant="primary-outline" :loading="bulkLoading" @click="showBatchMenu = !showBatchMenu">批量操作</AppButton>
            <div v-if="showBatchMenu" class="review-batch-menu">
              <AppButton size="sm" variant="ghost" @click="bulkAccept">批量通过高置信候选</AppButton>
              <AppButton size="sm" :variant="kind === 'nodes' ? 'primary' : 'ghost'" @click="kind = 'nodes'; showBatchMenu = false">知识点候选</AppButton>
              <AppButton size="sm" :variant="kind === 'relations' ? 'primary' : 'ghost'" @click="kind = 'relations'; showBatchMenu = false">关系候选</AppButton>
            </div>
          </div>
        </PageHeader>
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <section class="section-card review-shell">
          <div class="review-tabs-row">
            <div class="review-tabs">
              <AppTab v-for="item in statuses" :key="item.value" :active="status === item.value" @click="status = item.value">
                {{ item.label }}（{{ counts[item.value] }}）
              </AppTab>
            </div>
          </div>

          <LoadingState v-if="loading" label="加载候选" />
          <EmptyState v-else-if="!rows.length" title="暂无候选记录" description="切换状态或候选类型查看其他记录。" />
          <div v-else class="review-table-wrap">
            <table class="review-table">
              <thead><tr><th>{{ kind === 'nodes' ? '候选名称' : '候选关系' }}</th><th>类型</th><th>所属课程</th><th>置信度</th><th>抽取来源</th><th>操作</th></tr></thead>
              <tbody>
                <tr v-for="candidate in rows" :key="candidate.id">
                  <td class="review-name">{{ kind === 'nodes' ? (candidate as CandidateNode).name : `${(candidate as CandidateRelation).source_name} → ${(candidate as CandidateRelation).target_name}` }}</td>
                  <td>{{ kind === 'nodes' ? (candidate as CandidateNode).type : (candidate as CandidateRelation).relation_type }}</td>
                  <td>{{ course?.name || `课程 #${candidate.course_id}` }}</td>
                  <td>{{ Number(candidate.confidence).toFixed(2) }}</td>
                  <td>{{ resourceMap.get(candidate.resource_id) || '课程资料' }}</td>
                  <td><div class="review-actions">
                    <template v-if="status === 'pending'">
                      <AppButton size="sm" variant="success-outline" :loading="busy === candidate.id" @click="decide(true, candidate)">通过</AppButton>
                      <AppButton size="sm" variant="danger-outline" :disabled="busy === candidate.id" @click="decide(false, candidate)">拒绝</AppButton>
                    </template>
                    <AppButton size="sm" variant="primary-outline" :disabled="busy === candidate.id" @click="openDetail(candidate)">查看</AppButton>
                  </div></td>
                </tr>
              </tbody>
            </table>
          </div>

          <footer class="review-pagination">
            <span>共 {{ total }} 条</span><span class="review-page-size">{{ pageSize }}条/页</span>
            <div class="review-page-buttons">
              <AppButton size="icon" variant="ghost" label="上一页" :disabled="page === 1" icon="back" @click="setPage(page - 1)" />
              <AppButton v-for="item in pageCount" :key="item" size="sm" :variant="page === item ? 'primary' : 'ghost'" @click="setPage(item)">{{ item }}</AppButton>
              <AppButton size="icon" variant="ghost" label="下一页" :disabled="page === pageCount" icon="next" @click="setPage(page + 1)" />
            </div>
            <span>前往 {{ page }} 页</span>
          </footer>
        </section>

        <aside v-if="editingNode || editingRelation" class="review-detail-drawer" aria-label="候选详情">
          <div class="review-detail-head"><div><h2>候选详情</h2><p>核对证据，编辑后可直接确认。</p></div><AppButton size="icon" variant="ghost" icon="x" label="关闭" @click="closeDetail" /></div>
          <div v-if="editingNode" class="review-form">
            <label>名称<input v-model="nodeEdit.name" class="field" /></label><label>类型<select v-model="nodeEdit.type" class="field"><option v-for="item in nodeTypes" :key="item">{{ item }}</option></select></label>
            <label>章节<input v-model="nodeEdit.chapter" class="field" /></label><label>关键词<input v-model="nodeEdit.keywordsText" class="field" /></label>
            <label class="span-2">描述<textarea v-model="nodeEdit.description" class="field" /></label><label class="span-2">证据<textarea v-model="nodeEdit.evidence_text" class="field" /></label>
            <div class="span-2 review-form-actions"><AppButton variant="ghost" @click="closeDetail">取消</AppButton><AppButton icon="check" :loading="busy === editingNode.id" @click="saveNode">保存并确认</AppButton></div>
          </div>
          <div v-if="editingRelation" class="review-form">
            <label>源节点<input v-model="relationEdit.source_name" class="field" /></label><label>目标节点<input v-model="relationEdit.target_name" class="field" /></label>
            <label>关系类型<select v-model="relationEdit.relation_type" class="field"><option v-for="item in relationTypes" :key="item">{{ item }}</option></select></label><label>置信度<input v-model.number="relationEdit.confidence" class="field" type="number" min="0" max="1" step="0.01" /></label>
            <label class="span-2">证据<textarea v-model="relationEdit.evidence_text" class="field" /></label><div class="span-2 review-form-actions"><AppButton variant="ghost" @click="closeDetail">取消</AppButton><AppButton icon="check" :loading="busy === editingRelation.id" @click="saveRelation">保存并确认</AppButton></div>
          </div>
        </aside>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
