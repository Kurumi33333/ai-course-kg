<script setup lang="ts">
import { computed } from 'vue'
import {
  ArrowUpRight,
  FileText,
} from '@/components/icons/lucide-motion-adapter'
import type { Resource, ResourceSegment } from '../../types'
import type { ReviewCandidate } from '../../domain/reviewModel'
import ErrorState from '../primitives/ErrorState.vue'
import { Button } from '../ui/button'

const props = defineProps<{
  candidate: ReviewCandidate
  resource: Resource | null
  sourceSegments: ResourceSegment[]
  sourceSegment: ResourceSegment | null
  resourceLabel: string
  chapterLabel: string
  loadingSource: boolean
  sourceError: string
  resourceOpenError: string
  openingResource: boolean
}>()

const emit = defineEmits<{
  'open-resource': [resource: Resource]
  'retry-source': []
}>()

const sourceText = computed(() => (
  props.sourceSegment?.content?.trim() || props.resource?.preview_text?.trim() || ''
))
const sourceContext = computed(() => {
  if (!props.sourceSegment) return []
  const index = props.sourceSegments.findIndex((segment) => segment.id === props.sourceSegment?.id)
  if (index < 0) return [props.sourceSegment]
  return props.sourceSegments.slice(Math.max(0, index - 1), Math.min(props.sourceSegments.length, index + 2))
})
const documentSections = computed(() => {
  const rawEvidence = props.candidate.evidence_text?.trim() || ''
  const evidence = rawEvidence
    .replace(/^(?:待审核证据|原文依据|证据)\s*[:：]\s*/u, '')
    .replace(/\s+/gu, ' ')

  return sourceContext.value.map((segment) => {
    const documentText = segment.content.replace(/\s+/gu, ' ').trim()
    const matchAt = evidence ? documentText.indexOf(evidence) : -1
    if (matchAt >= 0) {
      const start = Math.max(0, matchAt - 220)
      const end = Math.min(documentText.length, matchAt + evidence.length + 260)
      return {
        id: segment.id,
        title: segment.title || segment.position_label || '原文片段',
        before: `${start > 0 ? '…' : ''}${documentText.slice(start, matchAt)}`,
        focus: evidence,
        after: `${documentText.slice(matchAt + evidence.length, end)}${end < documentText.length ? '…' : ''}`,
        current: segment.id === props.sourceSegment?.id,
      }
    }

    return {
      id: segment.id,
      title: segment.title || segment.position_label || '原文片段',
      before: '',
      focus: '',
      after: `${documentText.slice(0, 1100)}${documentText.length > 1100 ? '…' : ''}`,
      current: segment.id === props.sourceSegment?.id,
    }
  })
})
const hasExactEvidenceMatch = computed(() => documentSections.value.some((section) => section.focus))
const fallbackText = computed(() => (
  !sourceContext.value.length ? props.resource?.preview_text?.trim() || sourceText.value : ''
))
const fallbackEvidence = computed(() => props.candidate.evidence_text?.trim() || '')

function openResource() {
  if (props.resource) emit('open-resource', props.resource)
}
</script>

<template>
  <article
    class="review-evidence-document"
    aria-label="候选原文依据"
  >
    <header class="review-document-toolbar">
      <span
        class="review-document-file-icon"
        aria-hidden="true"
      >
        <FileText v-if="resource?.file_type === 'pdf'" />
        <FileText v-else />
      </span>
      <div class="review-document-file-copy">
        <h2>内容证据</h2>
        <span :title="`${resourceLabel} · ${chapterLabel}`">{{ resourceLabel }} · {{ chapterLabel }}</span>
      </div>
      <Button
        variant="ghost"
        size="sm"
        class="review-document-open"
        :disabled="!resource || openingResource"
        @click="openResource"
      >
        <span>{{ openingResource ? '正在打开' : '打开原文' }}</span>
        <ArrowUpRight
          class="size-3.5"
          aria-hidden="true"
        />
      </Button>
    </header>

    <div
      class="review-document-page"
      :class="{
        'is-unstructured': !documentSections.length,
        'has-single-section': documentSections.length === 1,
      }"
    >
      <ErrorState
        v-if="resourceOpenError"
        class="mb-3"
        title="原文打开失败"
        :message="resourceOpenError"
      />
      <ErrorState
        v-if="sourceError"
        class="mb-3"
        title="原文片段加载失败"
        :message="sourceError"
        show-retry
        retry-label="重试加载"
        @retry="emit('retry-source')"
      />
      <div
        v-if="documentSections.length"
        class="review-document-sections"
      >
        <section
          v-for="section in documentSections"
          :key="section.id"
          class="review-document-section"
          :class="{ 'is-current': section.current }"
        >
          <h2>{{ section.title }}</h2>
          <p class="review-document-copy">
            <span>{{ section.before }}</span><mark v-if="section.focus">{{ section.focus }}</mark><span>{{ section.after }}</span>
          </p>
        </section>
      </div>
      <p
        v-else-if="loadingSource && !fallbackText"
        class="review-document-loading"
      >
        正在载入解析文本…
      </p>
      <p
        v-else-if="fallbackText || fallbackEvidence"
        class="review-document-copy"
      >
        <mark v-if="!fallbackText">{{ fallbackEvidence }}</mark>
        <span v-else>{{ fallbackText }}</span>
      </p>
      <p
        v-else
        class="review-document-empty"
      >
        这份资源还没有可预览的正文摘录。可以打开原文核对候选内容，再决定是否通过。
      </p>
      <p
        v-if="fallbackText && fallbackEvidence || sourceContext.length && fallbackEvidence && !hasExactEvidenceMatch"
        class="review-document-evidence-note"
      >
        <span>{{ sourceSegment ? '未与当前定位片段匹配的候选依据' : '尚未定位到解析片段的候选依据' }}</span>
        <mark>{{ fallbackEvidence }}</mark>
      </p>
      <p
        v-if="fallbackEvidence && !hasExactEvidenceMatch"
        class="review-document-note"
      >
        {{ sourceSegment ? '请打开原文核对这条候选依据。' : '请打开原文定位并核对这条候选依据。' }}
      </p>
    </div>
  </article>
</template>

<style scoped src="./ReviewSourceDocument.css" />
