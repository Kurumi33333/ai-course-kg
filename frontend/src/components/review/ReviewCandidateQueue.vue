<script setup lang="ts">
import { Button } from '../ui/button'
import AnimatedList from '../motion/AnimatedList.vue'
import {
  candidateName,
  candidateType,
  confidencePercent,
  isCandidateNode,
  type ReviewCandidate,
} from '../../domain/reviewModel'

const props = defineProps<{
  rows: ReviewCandidate[]
  busy: number | null
  resourceMap: Map<number, string>
  selectedIndex?: number
  positionOffset: number
  totalCount: number
}>()

const emit = defineEmits<{
  select: [index: number]
}>()

const candidateKey = (candidate: ReviewCandidate) => (
  `${isCandidateNode(candidate) ? 'node' : 'relation'}-${candidate.id}`
)
</script>

<template>
  <aside
    v-if="props.rows.length"
    class="review-candidate-queue"
    aria-label="候选审核队列"
  >
    <header class="review-candidate-queue-heading">
      <h2>候选队列</h2>
      <span>{{ props.positionOffset + (props.selectedIndex ?? 0) + 1 }} / {{ props.totalCount }}</span>
    </header>
    <AnimatedList
      :items="props.rows"
      :get-key="candidateKey"
      as="ol"
      class="review-candidate-list"
    >
      <template #default="{ item: candidate, index }">
        <li>
          <Button
            variant="ghost"
            class="review-queue-item"
            :aria-current="index === (props.selectedIndex ?? 0) ? 'true' : undefined"
            :aria-label="`第 ${props.positionOffset + index + 1} 条：${candidateName(candidate)}`"
            :aria-busy="props.busy === candidate.id"
            @click="emit('select', index)"
          >
            <span
              class="review-queue-item-number"
              aria-hidden="true"
            >{{ props.positionOffset + index + 1 }}</span>
            <span class="review-queue-item-copy">
              <strong :title="candidateName(candidate)">{{ candidateName(candidate) }}</strong>
              <span class="review-queue-item-meta">
                <span>{{ candidateType(candidate) }}</span>
                <span>{{ confidencePercent(candidate.confidence) }}%</span>
              </span>
              <span
                class="review-queue-item-source"
                :title="props.resourceMap.get(candidate.resource_id)"
              >{{ props.resourceMap.get(candidate.resource_id) || '来源文件不可用' }}</span>
            </span>
          </Button>
        </li>
      </template>
    </AnimatedList>
  </aside>
</template>

<style scoped src="./ReviewCandidateQueue.css" />
