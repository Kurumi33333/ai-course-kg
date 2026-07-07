<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { reviewApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import PageHeader from '../components/layout/PageHeader.vue'
import CandidateNodeCard from '../components/review/CandidateNodeCard.vue'
import CandidateRelationCard from '../components/review/CandidateRelationCard.vue'
import MotionList from '../components/motion/MotionList.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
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
        <PageHeader title="Review" description="候选数据确认后才进入正式图谱">
          <RouterLink :to="`/courses/${courseId}/graph`"><AppButton icon="graph" variant="secondary">图谱</AppButton></RouterLink>
          <AppButton icon="check" :loading="bulkLoading" @click="bulkAccept">批量确认高置信度</AppButton>
        </PageHeader>
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <div class="mb-5 inline-flex rounded-[var(--kg-radius-lg)] bg-white p-1 shadow-[var(--kg-shadow-card)]">
          <AppButton :variant="tab === 'nodes' ? 'primary' : 'ghost'" size="sm" @click="tab = 'nodes'">节点 {{ nodes.length }}</AppButton>
          <AppButton :variant="tab === 'relations' ? 'primary' : 'ghost'" size="sm" @click="tab = 'relations'">关系 {{ relations.length }}</AppButton>
        </div>
        <LoadingState v-if="loading" label="加载候选" />
        <EmptyState v-else-if="empty" title="暂无待审核候选" />
        <MotionList v-else>
          <CandidateNodeCard
            v-for="candidate in tab === 'nodes' ? nodes : []"
            :key="candidate.id"
            :candidate="candidate"
            :busy="busy === candidate.id"
            @accept="action('acceptNode', $event)"
            @reject="action('rejectNode', $event)"
          />
          <CandidateRelationCard
            v-for="candidate in tab === 'relations' ? relations : []"
            :key="candidate.id"
            :candidate="candidate"
            :busy="busy === candidate.id"
            @accept="action('acceptRelation', $event)"
            @reject="action('rejectRelation', $event)"
          />
        </MotionList>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
