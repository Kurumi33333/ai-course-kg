<script setup lang="ts">
import AppButton from '../primitives/AppButton.vue'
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
}>()

const emit = defineEmits<{
  decide: [accepted: boolean, candidate: ReviewCandidate]
  detail: [candidate: ReviewCandidate]
}>()
</script>

<template>
  <ul
    class="review-mobile-list"
    aria-label="候选审核列表"
  >
    <li
      v-for="candidate in props.rows"
      :key="candidate.id"
      class="review-mobile-item"
    >
      <div class="review-mobile-item-heading">
        <div class="review-mobile-item-copy">
          <strong>{{ candidateName(candidate) }}</strong>
          <small>{{ props.resourceMap.get(candidate.resource_id) || '课程资料' }}</small>
        </div>
        <StatusBadge
          :value="candidateType(candidate)"
          tone="info"
        />
      </div>
      <div class="review-mobile-confidence">
        <span>置信度</span>
        <div aria-hidden="true">
          <i :style="{ width: `${confidencePercent(candidate)}%` }" />
        </div>
        <strong>{{ confidencePercent(candidate) }}%</strong>
      </div>
      <details class="review-mobile-evidence">
        <summary>查看原文证据</summary>
        <p>{{ candidateEvidence(candidate) }}</p>
      </details>
      <p
        v-if="!canReviewCandidate(candidate)"
        class="review-validation-error"
      >
        {{ candidateValidationMessage(candidate) }}
      </p>
      <div class="review-mobile-actions">
        <template v-if="props.status === 'pending'">
          <AppButton
            icon="check"
            size="sm"
            variant="success-outline"
            :loading="props.busy === candidate.id"
            :disabled="props.busy === candidate.id || !canReviewCandidate(candidate)"
            @click="emit('decide', true, candidate)"
          >
            通过
          </AppButton>
          <AppButton
            icon="close"
            size="sm"
            variant="danger-outline"
            :disabled="props.busy === candidate.id"
            @click="emit('decide', false, candidate)"
          >
            拒绝
          </AppButton>
        </template>
        <AppButton
          icon="file"
          size="sm"
          variant="secondary"
          :disabled="props.busy === candidate.id"
          @click="emit('detail', candidate)"
        >
          详情
        </AppButton>
      </div>
    </li>
  </ul>
</template>
