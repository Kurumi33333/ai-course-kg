<script setup lang="ts">
import ReviewCandidateActions from './ReviewCandidateActions.vue'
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

        <span
          class="review-candidate-rating"
          role="note"
          title="参考评分不代表正确率，请核对原文"
          :aria-label="`抽取参考评分 ${confidencePercent(candidate)}%。参考评分不代表正确率，请核对原文。`"
        >
          <span>抽取参考评分</span>
          <strong>{{ confidencePercent(candidate) }}%</strong>
        </span>

        <p
          v-if="!canReviewCandidate(candidate)"
          class="review-candidate-validation"
          role="note"
        >
          {{ candidateValidationMessage(candidate) }}
        </p>
      </div>

      <div class="review-candidate-proof">
        <span class="review-candidate-proof-label">原文依据</span>
        <blockquote
          v-if="candidate.evidence_text?.trim()"
          class="review-candidate-evidence"
        >
          {{ candidateEvidence(candidate) }}
        </blockquote>
        <p
          v-else
          class="review-candidate-evidence-missing"
          role="note"
        >
          当前未提供原文依据，请打开详情核对候选内容后再决定。
        </p>
        <p class="review-candidate-source">
          <span class="review-candidate-meta-label">来源文件</span>
          <span class="review-candidate-source-name">{{ props.resourceMap.get(candidate.resource_id) || '来源文件名暂不可用' }}</span>
        </p>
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
