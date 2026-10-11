<script setup lang="ts">
import { computed } from 'vue'
import {
  IconArrowUpRight,
  IconCheck,
  IconEye,
  IconFileDescription,
  IconFileText,
  IconX,
} from '@/components/icons/lucide-motion-adapter'
import type { Resource } from '../../types'
import { candidateStatusValues } from '../../types/review'
import {
  candidateName,
  candidateType,
  candidateValidationMessage,
  confidencePercent,
  isCandidateNode,
  type ReviewCandidate,
  type ReviewStatus,
} from '../../domain/reviewModel'
import StatusBadge from '../primitives/StatusBadge.vue'
import { Button } from '../ui/button'

const props = defineProps<{
  candidate: ReviewCandidate
  status: ReviewStatus
  busy: number | null
  resource: Resource | null
  resourceLabel: string
  chapterLabel: string
  openingResource: boolean
}>()

const emit = defineEmits<{
  decide: [accepted: boolean, candidate: ReviewCandidate]
  detail: [candidate: ReviewCandidate]
  'open-resource': [resource: Resource]
}>()

const isNode = computed(() => isCandidateNode(props.candidate))
const confidence = computed(() => confidencePercent(props.candidate.confidence))
const validationMessage = computed(() => candidateValidationMessage(props.candidate))
const validCandidate = computed(() => !validationMessage.value)
const isPending = computed(() => props.status === candidateStatusValues.pending)

function openResource() {
  if (props.resource) emit('open-resource', props.resource)
}
</script>

<template>
  <header class="review-inspector-toolbar">
    <span
      class="review-inspector-avatar"
      aria-hidden="true"
    >
      <IconFileDescription />
    </span>
    <div class="review-inspector-agent">
      <h2>候选内容</h2>
      <span>核对后人工审核</span>
    </div>
    <Button
      variant="ghost"
      size="sm"
      class="review-inspector-detail"
      :aria-label="`查看并编辑 ${candidateName(candidate)} 详情`"
      @click="emit('detail', candidate)"
    >
      <IconEye
        class="size-3.5"
        aria-hidden="true"
      />
      <span>详情</span>
    </Button>
  </header>

  <div class="review-inspector-body">
    <div class="review-inspector-title-row">
      <div class="review-inspector-title-copy">
        <h2 :title="candidateName(candidate)">
          {{ candidateName(candidate) }}
        </h2>
        <StatusBadge
          :value="candidateType(candidate)"
          tone="muted"
        />
      </div>
      <div class="review-inspector-confidence">
        <span>抽取置信度</span>
        <strong>{{ confidence }}%</strong>
        <span
          class="review-inspector-confidence-track"
          aria-hidden="true"
        >
          <span :style="{ width: `${confidence}%` }" />
        </span>
      </div>
      <p class="review-inspector-confidence-note">
        模型评分仅供参考，需结合原文核对。
      </p>
    </div>

    <p
      v-if="!validCandidate"
      class="review-inspector-validation"
      role="note"
    >
      {{ validationMessage }} 请打开详情修正后再通过。
    </p>

    <section class="review-inspector-section">
      <h3>{{ isNode ? '候选说明' : '建议关系' }}</h3>
      <template v-if="isNode">
        <p
          v-if="'description' in candidate && candidate.description"
          class="review-inspector-description"
        >
          {{ candidate.description }}
        </p>
        <p
          v-else
          class="review-inspector-description is-muted"
        >
          尚未补充定义，可在详情中完善。
        </p>
        <dl class="review-inspector-fields">
          <div v-if="'chapter' in candidate && candidate.chapter">
            <dt>所属章节</dt>
            <dd>{{ candidate.chapter }}</dd>
          </div>
          <div v-if="'keywords' in candidate && candidate.keywords?.length">
            <dt>关键词</dt>
            <dd>{{ candidate.keywords.join(' · ') }}</dd>
          </div>
        </dl>
      </template>
      <dl
        v-else
        class="review-inspector-fields review-inspector-relation"
      >
        <div>
          <dt>主体</dt>
          <dd>{{ 'source_name' in candidate ? candidate.source_name : '' }}</dd>
        </div>
        <div>
          <dt>关系</dt>
          <dd>{{ 'relation_type' in candidate ? candidate.relation_type : '' }}</dd>
        </div>
        <div>
          <dt>客体</dt>
          <dd>{{ 'target_name' in candidate ? candidate.target_name : '' }}</dd>
        </div>
      </dl>
    </section>

    <section
      v-if="resource"
      class="review-inspector-section"
    >
      <h3>来源位置</h3>
      <div class="review-inspector-source">
        <span
          class="review-inspector-source-icon"
          aria-hidden="true"
        >
          <IconFileText />
        </span>
        <span class="review-inspector-source-copy">
          <strong :title="resourceLabel">{{ resourceLabel }}</strong>
          <span>{{ chapterLabel }}</span>
        </span>
        <Button
          variant="ghost"
          size="sm"
          class="review-inspector-source-open"
          :disabled="openingResource"
          aria-label="打开来源原文"
          @click="openResource"
        >
          <span>{{ openingResource ? '打开中' : '查看' }}</span>
          <IconArrowUpRight
            class="size-3.5"
            aria-hidden="true"
          />
        </Button>
      </div>
    </section>
  </div>

  <footer class="review-inspector-footer">
    <h3>审核操作</h3>
    <div class="review-inspector-actions">
      <template v-if="isPending">
        <Button
          variant="outline"
          class="review-inspector-reject"
          :disabled="busy === candidate.id"
          :aria-label="`拒绝 ${candidateName(candidate)}`"
          @click="emit('decide', false, candidate)"
        >
          <IconX
            class="size-4"
            aria-hidden="true"
          />
          <span>拒绝</span>
          <kbd>R</kbd>
        </Button>
        <Button
          variant="default"
          class="review-inspector-accept"
          :disabled="busy === candidate.id || !validCandidate"
          :aria-label="`通过 ${candidateName(candidate)}`"
          @click="emit('decide', true, candidate)"
        >
          <IconCheck
            class="size-4"
            aria-hidden="true"
          />
          <span>{{ busy === candidate.id ? '处理中' : '通过' }}</span>
          <kbd>A</kbd>
        </Button>
      </template>
      <Button
        v-else
        variant="outline"
        class="review-inspector-view-detail"
        @click="emit('detail', candidate)"
      >
        <IconEye
          class="size-4"
          aria-hidden="true"
        />
        <span>查看详情</span>
      </Button>
    </div>
  </footer>
</template>

<style scoped src="./ReviewCandidateInspector.css" />
