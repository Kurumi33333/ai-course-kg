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
import type { CandidateNode, CandidateRelation } from '../types'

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
            <AppTab :active="tab === 'nodes'" @click="tab = 'nodes'">待审核（{{ pendingCount }}）</AppTab>
            <AppTab @click="tab = 'nodes'">已通过（156）</AppTab>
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
                  <td class="px-4 py-4">人工智能基础</td>
                  <td class="px-4 py-4">{{ Number(candidate.confidence).toFixed(2) }}</td>
                  <td class="px-4 py-4 text-[var(--kg-muted-foreground)]">{{ candidate.evidence_text?.slice(0, 18) || '资源片段' }}</td>
                  <td class="px-4 py-4">
                    <div class="flex justify-end gap-2">
                      <AppButton size="sm" variant="secondary" :loading="busy === candidate.id" @click="action('acceptNode', candidate.id)">通过</AppButton>
                      <AppButton size="sm" variant="danger" :disabled="busy === candidate.id" @click="action('rejectNode', candidate.id)">拒绝</AppButton>
                      <AppButton size="sm" variant="secondary" :disabled="busy === candidate.id">查看</AppButton>
                    </div>
                  </td>
                </tr>
                <tr v-for="candidate in tab === 'relations' ? relations : []" :key="candidate.id" class="border-t border-[var(--kg-border)] bg-white">
                  <td class="px-4 py-4 font-semibold">{{ candidate.source_name }} → {{ candidate.target_name }}</td>
                  <td class="px-4 py-4"><StatusBadge :value="candidate.relation_type" tone="info" /></td>
                  <td class="px-4 py-4">人工智能基础</td>
                  <td class="px-4 py-4">{{ Number(candidate.confidence).toFixed(2) }}</td>
                  <td class="px-4 py-4 text-[var(--kg-muted-foreground)]">{{ candidate.evidence_text?.slice(0, 18) || '资源片段' }}</td>
                  <td class="px-4 py-4">
                    <div class="flex justify-end gap-2">
                      <AppButton size="sm" variant="secondary" :loading="busy === candidate.id" @click="action('acceptRelation', candidate.id)">通过</AppButton>
                      <AppButton size="sm" variant="danger" :disabled="busy === candidate.id" @click="action('rejectRelation', candidate.id)">拒绝</AppButton>
                      <AppButton size="sm" variant="secondary" :disabled="busy === candidate.id">查看</AppButton>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="mt-4 flex items-center gap-5 text-sm text-[var(--kg-muted-foreground)]">
            <span>共 {{ pendingCount }} 条</span>
            <span class="rounded-xl border border-[var(--kg-border)] px-4 py-2">10条/页</span>
            <span class="ml-auto rounded-xl bg-[var(--kg-primary)] px-4 py-2 font-bold text-white">1</span>
            <span>2</span>
            <span>3</span>
          </div>
        </section>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
