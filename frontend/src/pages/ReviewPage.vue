<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { reviewApi } from '../api'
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
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { uiConfig } from '../design/tokens'
import type { CandidateNode, CandidateNodeEdit, CandidateRelation, CandidateRelationEdit } from '../types'

type NodeEditDraft = CandidateNodeEdit & { keywordsText: string }

const nodeTypes = ['概念', '算法', '模型', '应用', '章节'] as const
const relationTypes = ['包含关系', '前置关系', '相关关系', '应用关系'] as const

const route = useRoute()
const courseId = Number(route.params.courseId)
const taskId = Number(route.params.taskId)
const nodes = ref<CandidateNode[]>([])
const relations = ref<CandidateRelation[]>([])
const tab = ref<'nodes' | 'relations'>('nodes')
const loading = ref(true)
const busy = ref<number | null>(null)
const bulkLoading = ref(false)
const error = ref('')
const editingNode = ref<CandidateNode | null>(null)
const editingRelation = ref<CandidateRelation | null>(null)
const nodeEdit = ref<NodeEditDraft>({ name: '', type: '概念', keywordsText: '' })
const relationEdit = ref<CandidateRelationEdit>({ source_name: '', target_name: '', relation_type: '相关关系' })
const empty = computed(() => (tab.value === 'nodes' ? nodes.value.length === 0 : relations.value.length === 0))
const pendingCount = computed(() => nodes.value.length + relations.value.length)

async function load() {
  loading.value = true
  error.value = ''
  try {
    nodes.value = (await reviewApi.nodes(taskId)).items
    relations.value = (await reviewApi.relations(taskId)).items
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

async function action(kind: 'acceptNode' | 'rejectNode' | 'acceptRelation' | 'rejectRelation', id: number) {
  busy.value = id
  error.value = ''
  try {
    await reviewApi[kind](id)
    nodes.value = nodes.value.filter((item) => item.id !== id)
    relations.value = relations.value.filter((item) => item.id !== id)
  } catch (err) {
    error.value = errorText(err)
  } finally {
    busy.value = null
  }
}

function openNodeEdit(candidate: CandidateNode) {
  editingRelation.value = null
  editingNode.value = candidate
  nodeEdit.value = {
    name: candidate.name,
    type: candidate.type,
    chapter: candidate.chapter,
    description: candidate.description,
    keywords: candidate.keywords,
    keywordsText: (candidate.keywords || []).join('，'),
    evidence_text: candidate.evidence_text,
    review_note: '',
  }
}

function openRelationEdit(candidate: CandidateRelation) {
  editingNode.value = null
  editingRelation.value = candidate
  relationEdit.value = {
    source_name: candidate.source_name,
    target_name: candidate.target_name,
    relation_type: candidate.relation_type,
    confidence: Number(candidate.confidence),
    evidence_text: candidate.evidence_text,
    review_note: '',
  }
}

function closeEdit() {
  editingNode.value = null
  editingRelation.value = null
}

async function submitNodeEdit() {
  if (!editingNode.value) return
  busy.value = editingNode.value.id
  error.value = ''
  try {
    const payload: CandidateNodeEdit = {
      ...nodeEdit.value,
      keywords: nodeEdit.value.keywordsText.split(/[，,]/).map((item) => item.trim()).filter(Boolean),
    }
    delete (payload as Partial<NodeEditDraft>).keywordsText
    await reviewApi.acceptNodeEdit(editingNode.value.id, payload)
    nodes.value = nodes.value.filter((item) => item.id !== editingNode.value?.id)
    closeEdit()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    busy.value = null
  }
}

async function submitRelationEdit() {
  if (!editingRelation.value) return
  busy.value = editingRelation.value.id
  error.value = ''
  try {
    await reviewApi.acceptRelationEdit(editingRelation.value.id, relationEdit.value)
    relations.value = relations.value.filter((item) => item.id !== editingRelation.value?.id)
    closeEdit()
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
    await load()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    bulkLoading.value = false
  }
}

onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer>
        <PageHeader title="候选知识点 Review" description="对抽取的候选知识点进行审核，确保知识图谱的质量与准确性">
          <RouterLink :to="`/courses/${courseId}/graph`"><AppButton icon="graph" variant="secondary">图谱</AppButton></RouterLink>
          <AppButton icon="check" :loading="bulkLoading" @click="bulkAccept">批量操作</AppButton>
        </PageHeader>
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <LoadingState v-if="loading" label="加载候选" />
        <section v-else class="section-card overflow-hidden p-5">
          <div class="mb-4 flex gap-10 border-b border-[var(--kg-border)]">
            <AppTab :active="tab === 'nodes'" @click="tab = 'nodes'">知识点候选（{{ nodes.length }}）</AppTab>
            <AppTab :active="tab === 'relations'" @click="tab = 'relations'">关系候选（{{ relations.length }}）</AppTab>
          </div>
          <EmptyState v-if="empty" title="暂无待审核候选" />
          <div v-else class="overflow-x-auto rounded-[var(--kg-radius-lg)] border border-[var(--kg-border)]">
            <table class="w-full border-collapse text-left text-sm">
              <thead class="bg-slate-50 text-[var(--kg-muted-foreground)]">
                <tr>
                  <th class="px-4 py-4 font-bold">{{ tab === 'nodes' ? '候选名称' : '候选关系' }}</th>
                  <th class="px-4 py-4 font-bold">类型</th>
                  <th class="px-4 py-4 font-bold">所属课程</th>
                  <th class="px-4 py-4 font-bold">置信度</th>
                  <th class="px-4 py-4 font-bold">抽取来源</th>
                  <th class="px-4 py-4 text-right font-bold">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="candidate in tab === 'nodes' ? nodes : []" :key="candidate.id" class="border-t border-[var(--kg-border)] bg-white">
                  <td class="px-4 py-4 font-semibold">{{ candidate.name }}</td>
                  <td class="px-4 py-4"><StatusBadge :value="candidate.type" tone="muted" /></td>
                  <td class="px-4 py-4">课程 #{{ candidate.course_id }}</td>
                  <td class="px-4 py-4">{{ Number(candidate.confidence).toFixed(2) }}</td>
                  <td class="max-w-sm px-4 py-4 text-[var(--kg-muted-foreground)]">{{ candidate.evidence_text || '暂无证据' }}</td>
                  <td class="px-4 py-4">
                    <div class="flex justify-end gap-2">
                      <AppButton size="sm" variant="secondary" :loading="busy === candidate.id" @click="action('acceptNode', candidate.id)">通过</AppButton>
                      <AppButton size="sm" variant="danger" :disabled="busy === candidate.id" @click="action('rejectNode', candidate.id)">拒绝</AppButton>
                      <AppButton size="sm" variant="secondary" :disabled="busy === candidate.id" @click="openNodeEdit(candidate)">编辑确认</AppButton>
                    </div>
                  </td>
                </tr>
                <tr v-for="candidate in tab === 'relations' ? relations : []" :key="candidate.id" class="border-t border-[var(--kg-border)] bg-white">
                  <td class="px-4 py-4 font-semibold">{{ candidate.source_name }} → {{ candidate.target_name }}</td>
                  <td class="px-4 py-4"><StatusBadge :value="candidate.relation_type" tone="info" /></td>
                  <td class="px-4 py-4">课程 #{{ candidate.course_id }}</td>
                  <td class="px-4 py-4">{{ Number(candidate.confidence).toFixed(2) }}</td>
                  <td class="max-w-sm px-4 py-4 text-[var(--kg-muted-foreground)]">{{ candidate.evidence_text || '暂无证据' }}</td>
                  <td class="px-4 py-4">
                    <div class="flex justify-end gap-2">
                      <AppButton size="sm" variant="secondary" :loading="busy === candidate.id" @click="action('acceptRelation', candidate.id)">通过</AppButton>
                      <AppButton size="sm" variant="danger" :disabled="busy === candidate.id" @click="action('rejectRelation', candidate.id)">拒绝</AppButton>
                      <AppButton size="sm" variant="secondary" :disabled="busy === candidate.id" @click="openRelationEdit(candidate)">编辑确认</AppButton>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="mt-4 flex items-center gap-5 text-sm text-[var(--kg-muted-foreground)]">
            <span>待审核共 {{ pendingCount }} 条</span>
            <span>当前加载 {{ tab === 'nodes' ? nodes.length : relations.length }} 条</span>
          </div>
        </section>

        <section v-if="editingNode" class="section-card mt-5 p-5">
          <div class="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 class="text-lg font-black">编辑后确认知识点</h2>
              <p class="mt-1 text-sm text-[var(--kg-muted-foreground)]">原始候选保留，正式节点使用编辑内容。</p>
            </div>
            <AppButton variant="ghost" size="sm" @click="closeEdit">关闭</AppButton>
          </div>
          <div class="grid gap-4 md:grid-cols-2">
            <label class="grid gap-2 text-sm font-semibold">名称<input v-model="nodeEdit.name" class="field" /></label>
            <label class="grid gap-2 text-sm font-semibold">类型<select v-model="nodeEdit.type" class="field"><option v-for="item in nodeTypes" :key="item">{{ item }}</option></select></label>
            <label class="grid gap-2 text-sm font-semibold">章节<input v-model="nodeEdit.chapter" class="field" /></label>
            <label class="grid gap-2 text-sm font-semibold">关键词<input v-model="nodeEdit.keywordsText" class="field" placeholder="逗号分隔" /></label>
            <label class="grid gap-2 text-sm font-semibold md:col-span-2">描述<textarea v-model="nodeEdit.description" class="field min-h-24" /></label>
            <label class="grid gap-2 text-sm font-semibold md:col-span-2">证据<textarea v-model="nodeEdit.evidence_text" class="field min-h-24" /></label>
            <label class="grid gap-2 text-sm font-semibold md:col-span-2">审核备注<input v-model="nodeEdit.review_note" class="field" /></label>
          </div>
          <div class="mt-4 flex justify-end gap-3">
            <AppButton variant="secondary" @click="closeEdit">取消</AppButton>
            <AppButton icon="check" :loading="busy === editingNode.id" @click="submitNodeEdit">保存并确认</AppButton>
          </div>
        </section>

        <section v-if="editingRelation" class="section-card mt-5 p-5">
          <div class="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 class="text-lg font-black">编辑后确认关系</h2>
              <p class="mt-1 text-sm text-[var(--kg-muted-foreground)]">若端点不存在，后端会创建最小节点。</p>
            </div>
            <AppButton variant="ghost" size="sm" @click="closeEdit">关闭</AppButton>
          </div>
          <div class="grid gap-4 md:grid-cols-2">
            <label class="grid gap-2 text-sm font-semibold">源节点<input v-model="relationEdit.source_name" class="field" /></label>
            <label class="grid gap-2 text-sm font-semibold">目标节点<input v-model="relationEdit.target_name" class="field" /></label>
            <label class="grid gap-2 text-sm font-semibold">关系类型<select v-model="relationEdit.relation_type" class="field"><option v-for="item in relationTypes" :key="item">{{ item }}</option></select></label>
            <label class="grid gap-2 text-sm font-semibold">置信度<input v-model.number="relationEdit.confidence" class="field" type="number" :min="uiConfig.confidenceMin" :max="uiConfig.confidenceMax" :step="uiConfig.confidenceStep" /></label>
            <label class="grid gap-2 text-sm font-semibold md:col-span-2">证据<textarea v-model="relationEdit.evidence_text" class="field min-h-24" /></label>
            <label class="grid gap-2 text-sm font-semibold md:col-span-2">审核备注<input v-model="relationEdit.review_note" class="field" /></label>
          </div>
          <div class="mt-4 flex justify-end gap-3">
            <AppButton variant="secondary" @click="closeEdit">取消</AppButton>
            <AppButton icon="check" :loading="busy === editingRelation.id" @click="submitRelationEdit">保存并确认</AppButton>
          </div>
        </section>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
