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
}>()
</script>

<template>
  <div
    v-if="props.rows.length"
    class="review-candidate-queue"
  >
    <ReviewCandidateStack
      :rows="props.rows"
      :status="props.status"
      :busy="props.busy"
      :resource-map="props.resourceMap"
      :selected-index="props.selectedIndex"
      @decide="(accepted, candidate) => emit('decide', accepted, candidate)"
      @detail="emit('detail', $event)"
    />
  </div>
</template>
