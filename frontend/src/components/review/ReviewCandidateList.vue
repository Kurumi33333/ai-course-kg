<script setup lang="ts">
import ReviewCandidateActions from './ReviewCandidateActions.vue'
import { Progress } from '../ui/progress'
import StatusBadge from '../primitives/StatusBadge.vue'
import {
  candidateEvidence,
  candidateName,
  candidateType,
  canReviewCandidate,
  candidateValidationMessage,
  confidencePercent,
  type ReviewCandidate,
  type ReviewStatus,
} from '../../domain/reviewModel'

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
  <ul
    class="review-candidate-list"
    aria-label="候选审核列表"
  >
    <li
      v-for="(candidate, index) in props.rows"
      :key="candidate.id"
      :aria-current="props.selectedIndex === index ? 'true' : undefined"
      :data-keyboard-selected="props.selectedIndex === index ? 'true' : undefined"
      class="review-candidate-card"
    >
      <div class="review-candidate-card-main">
        <header class="review-candidate-card-heading">
          <strong class="review-candidate-card-title">{{ candidateName(candidate) }}</strong>
          <StatusBadge
            :value="candidateType(candidate)"
            tone="muted"
          />
        </header>

        <p class="review-candidate-evidence">
          {{ candidateEvidence(candidate) }}
        </p>

        <p
          v-if="!canReviewCandidate(candidate)"
          class="review-candidate-validation"
          role="note"
        >
          {{ candidateValidationMessage(candidate) }}
        </p>

        <div class="review-candidate-card-meta">
          <span
            class="review-candidate-source"
            :title="props.resourceMap.get(candidate.resource_id) || '课程资料'"
          >
            <span class="review-candidate-meta-label">来源</span>
            <span class="review-candidate-source-name">{{ props.resourceMap.get(candidate.resource_id) || '课程资料' }}</span>
          </span>

          <div class="review-candidate-confidence">
            <span class="review-candidate-meta-label">置信度</span>
            <Progress
              :model-value="confidencePercent(candidate)"
              class="review-candidate-confidence-meter"
              :aria-label="'置信度 ' + confidencePercent(candidate) + '%'"
            />
            <strong class="review-candidate-confidence-value">{{ confidencePercent(candidate) }}%</strong>
          </div>
        </div>
      </div>

      <ReviewCandidateActions
        :candidate="candidate"
        :status="props.status"
        :busy="props.busy"
        @decide="emit('decide', $event, candidate)"
        @detail="emit('detail', $event)"
      />
    </li>
  </ul>
</template>
