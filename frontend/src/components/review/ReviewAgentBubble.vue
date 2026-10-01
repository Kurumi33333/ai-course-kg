<script setup lang="ts">
import { computed } from 'vue'
import {
  IconFileText,
  IconQuote,
  IconRobot,
} from '@tabler/icons-vue'
import ReviewCandidateActions from './ReviewCandidateActions.vue'
import StatusBadge from '../primitives/StatusBadge.vue'
import {
  candidateEvidence,
  candidateName,
  candidateType,
  canReviewCandidate,
  candidateValidationMessage,
  confidencePercent,
  isCandidateNode,
  type ReviewCandidate,
  type ReviewStatus,
} from '../../domain/reviewModel'

const props = defineProps<{
  candidate: ReviewCandidate
  status: ReviewStatus
  busy: number | null
  resourceName?: string
  isSelected?: boolean
  dismissDirection?: 'accept' | 'reject' | null
  isPeek?: boolean
}>()

const emit = defineEmits<{
  decide: [accepted: boolean, candidate: ReviewCandidate]
  detail: [candidate: ReviewCandidate]
}>()

const isNode = computed(() => isCandidateNode(props.candidate))
const confidence = computed(() => confidencePercent(props.candidate))
</script>

<template>
  <div
    class="review-agent-chat-item"
    :data-keyboard-selected="props.isSelected ? 'true' : undefined"
    :aria-current="props.isSelected ? 'true' : undefined"
    :class="{
      'review-bubble-dismiss-accept': props.dismissDirection === 'accept',
      'review-bubble-dismiss-reject': props.dismissDirection === 'reject',
      'review-card-is-peek': props.isPeek,
    }"
  >
    <!-- Left: Agent Avatar Column -->
    <div
      class="review-agent-avatar-col"
      aria-hidden="true"
    >
      <div class="review-agent-avatar">
        <IconRobot class="size-5 text-primary" />
        <span
          class="review-agent-live-dot"
          title="AI Agent 在线抽取"
        />
      </div>
    </div>

    <!-- Right: Capsule Chat Bubble (no arrow tail; avatar corner has 0 radius, other 3 corners are capsule radius) -->
    <article class="review-agent-chat-bubble">
      <!-- Bubble Header: Agent Name, Role Tag, Source File -->
      <header class="review-bubble-header">
        <div class="review-bubble-meta-left">
          <span class="review-bubble-agent-name">AI 知识抽取助手</span>
          <span class="review-bubble-role-pill">{{ isNode ? '知识点建议' : '关联关系建议' }}</span>
        </div>

        <div
          v-if="props.resourceName"
          class="review-bubble-source-tag"
          :title="props.resourceName"
        >
          <IconFileText class="size-3.5 shrink-0 text-muted-foreground" />
          <span class="truncate max-w-[200px]">{{ props.resourceName }}</span>
        </div>
      </header>

      <!-- Bubble Core: Entity Title, Type Badge, Confidence Bar -->
      <div class="review-bubble-hero-row">
        <div class="review-bubble-title-group">
          <strong class="review-candidate-card-title">{{ candidateName(props.candidate) }}</strong>
          <StatusBadge
            :value="candidateType(props.candidate)"
            tone="muted"
          />
        </div>

        <span
          class="review-candidate-rating"
          role="note"
          title="参考评分不代表正确率，请核对原文"
          :aria-label="`抽取参考评分 ${confidence}%。参考评分不代表正确率，请核对原文。`"
        >
          <span class="review-candidate-rating-label">抽取置信度</span>
          <strong class="review-candidate-rating-value">{{ confidence }}%</strong>
          <span
            class="review-candidate-rating-meter"
            aria-hidden="true"
          >
            <span
              class="review-candidate-rating-bar"
              :style="{ width: `${confidence}%` }"
            />
          </span>
        </span>
      </div>

      <!-- Validation Error Notice (if unsupported) -->
      <p
        v-if="!canReviewCandidate(props.candidate)"
        class="review-candidate-validation"
        role="note"
      >
        {{ candidateValidationMessage(props.candidate) }}
      </p>

      <!-- Evidence Quotation (原文依据) -->
      <div class="review-candidate-proof">
        <div class="review-candidate-proof-header">
          <IconQuote class="size-3.5 text-primary shrink-0" />
          <span class="review-candidate-proof-label">原文依据</span>
        </div>

        <blockquote
          v-if="props.candidate.evidence_text?.trim()"
          class="review-candidate-evidence"
        >
          {{ candidateEvidence(props.candidate) }}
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
          <span class="review-candidate-source-name">{{ props.resourceName || '来源文件名暂不可用' }}</span>
        </p>
      </div>

      <!-- Bubble Footer: Exactly the 3 Actions -->
      <footer
        class="review-bubble-footer"
      >
        <ReviewCandidateActions
          :candidate="props.candidate"
          :status="props.status"
          :busy="props.busy"
          @decide="emit('decide', $event, props.candidate)"
          @detail="emit('detail', $event)"
        />
      </footer>
    </article>
  </div>
</template>
