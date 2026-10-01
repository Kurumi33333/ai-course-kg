<script setup lang="ts">
import ReviewCandidateStack from './ReviewCandidateStack.vue'
import type { ReviewCandidate, ReviewStatus } from '../../domain/reviewModel'

const props = defineProps<{
  rows: ReviewCandidate[]
  status: ReviewStatus
  busy: number | null
  resourceMap: Map<number, string>
  selectedIndex?: number
}>()

const emit = defineEmits<{
  decide: [accepted: boolean, candidate: ReviewCandidate]
  detail: [candidate: ReviewCandidate]
  select: [index: number]
}>()
</script>

<template>
  <div
    class="review-candidate-list-container"
    aria-label="候选审核队列"
  >
    <ReviewCandidateStack
      :rows="props.rows"
      :status="props.status"
      :busy="props.busy"
      :resource-map="props.resourceMap"
      :selected-index="props.selectedIndex"
      @decide="(accepted, candidate) => emit('decide', accepted, candidate)"
      @detail="emit('detail', $event)"
      @select="emit('select', $event)"
    />
  </div>
</template>
