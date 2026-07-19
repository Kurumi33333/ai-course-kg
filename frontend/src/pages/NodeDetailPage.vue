<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppTab from '../components/primitives/AppTab.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import SmoothCard from '../components/primitives/SmoothCard.vue'
import SolarIcon from '../components/primitives/SolarIcon.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import type { KnowledgeNode } from '../types'

type NodeDetail = KnowledgeNode & {
  prerequisites?: KnowledgeNode[]
  successors?: KnowledgeNode[]
  applications?: KnowledgeNode[]
  related?: KnowledgeNode[]
  contains?: KnowledgeNode[]
  contained_by?: KnowledgeNode[]
}

const route = useRoute()
const loading = ref(true)
const error = ref('')
const node = ref<NodeDetail | null>(null)
const activeTab = ref('概览')
const relationGroups = computed(() => {
  if (!node.value) return []
  return [
    ['前置知识', node.value.prerequisites || [], 'info'],
    ['后续知识', node.value.successors || [], 'success'],
    ['相关知识', node.value.related || [], 'muted'],
    ['应用方向', node.value.applications || [], 'success'],
    ['包含知识', node.value.contains || [], 'info'],
    ['所属章节', node.value.contained_by || [], 'muted'],
  ] as const
})
const hasRelations = computed(() => relationGroups.value.some((group) => group[1].length))

async function load() {
  loading.value = true
  error.value = ''
  node.value = null
  const nodeId = Number(route.params.nodeId)
  if (!Number.isFinite(nodeId) || nodeId <= 0) {
    loading.value = false
    return
  }
  try {
    node.value = await graphApi.node(nodeId)
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

watch(() => route.params.nodeId, load)
onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer>
        <div class="mb-8 text-sm text-[var(--kg-muted-foreground)]">知识图谱 〉 知识点详情</div>
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <LoadingState v-if="loading" label="加载知识点" />
        <EmptyState v-else-if="!node" title="知识点不存在" description="当前节点不存在，或还没有进入正式知识图谱。" />
        <template v-else>
          <header class="mb-8 flex flex-wrap items-center justify-between gap-6">
            <div class="flex items-center gap-5">
              <div class="grid h-20 w-20 place-items-center rounded-full bg-emerald-50 text-emerald-500"><SolarIcon name="relation" :size="38" /></div>
              <div>
                <div class="flex items-center gap-3">
                  <h1 class="text-[28px] font-extrabold">{{ node.name }}</h1>
                  <StatusBadge :value="node.type" tone="info" />
                </div>
                <p class="mt-3 max-w-[900px] text-sm leading-6 text-[var(--kg-muted-foreground)]">{{ node.description || '暂无描述' }}</p>
              </div>
            </div>
            <div class="flex gap-4">
              <RouterLink :to="`/learning-path/${node.id}`"><AppButton icon="add">加入学习路径</AppButton></RouterLink>
              <RouterLink :to="`/courses/${node.course_id}/graph`"><AppButton icon="graph" variant="secondary">查看图谱</AppButton></RouterLink>
            </div>
          </header>

          <div class="mb-6 flex gap-10 border-b border-[var(--kg-border)]">
            <AppTab v-for="tab in ['概览', '关系', '证据']" :key="tab" :active="activeTab === tab" @click="activeTab = tab">{{ tab }}</AppTab>
          </div>

          <section v-if="activeTab === '概览'" class="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
            <div class="space-y-6">
              <SmoothCard>
                <h2 class="mb-5 text-lg font-extrabold">基本信息</h2>
                <dl class="grid grid-cols-[120px_1fr] gap-y-4 text-sm">
                  <dt class="text-[var(--kg-muted-foreground)]">类型</dt><dd>{{ node.type }}</dd>
                  <dt class="text-[var(--kg-muted-foreground)]">章节</dt><dd>{{ node.chapter || '未标注章节' }}</dd>
                  <dt class="text-[var(--kg-muted-foreground)]">课程 ID</dt><dd>{{ node.course_id }}</dd>
                  <dt class="text-[var(--kg-muted-foreground)]">来源</dt><dd>{{ node.created_by_ai ? 'AI 候选确认' : '人工创建' }}</dd>
                </dl>
              </SmoothCard>
              <SmoothCard>
                <h2 class="mb-4 text-lg font-extrabold">知识点描述</h2>
                <p class="text-sm leading-7 text-slate-600">{{ node.description || '暂无描述' }}</p>
              </SmoothCard>
            </div>

            <SmoothCard>
              <h2 class="mb-5 text-lg font-extrabold">关键词</h2>
              <div v-if="node.keywords?.length" class="flex flex-wrap gap-2">
                <StatusBadge v-for="keyword in node.keywords" :key="keyword" :value="keyword" tone="muted" />
              </div>
              <EmptyState v-else title="暂无关键词" />
            </SmoothCard>
          </section>

          <section v-else-if="activeTab === '关系'" class="section-card p-6">
            <EmptyState v-if="!hasRelations" title="暂无关系" description="补充正式关系后，前置、后续、相关知识会显示在这里。" />
            <div v-else class="grid gap-6 md:grid-cols-2">
              <div v-for="[label, items, tone] in relationGroups" :key="label" class="rounded-[var(--kg-radius-lg)] border border-[var(--kg-border)] bg-white p-5">
                <p class="mb-3 font-bold">{{ label }}（{{ items.length }}）</p>
                <div v-if="items.length" class="flex flex-wrap gap-2">
                  <RouterLink v-for="item in items" :key="item.id" :to="`/nodes/${item.id}`">
                    <StatusBadge :value="item.name" :tone="tone" />
                  </RouterLink>
                </div>
                <p v-else class="text-sm text-[var(--kg-muted-foreground)]">暂无</p>
              </div>
            </div>
          </section>

          <section v-else class="section-card p-6">
            <h2 class="mb-4 text-lg font-extrabold">证据文本</h2>
            <p class="text-sm leading-7 text-slate-600">{{ node.evidence_text || '暂无证据文本' }}</p>
          </section>
        </template>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
