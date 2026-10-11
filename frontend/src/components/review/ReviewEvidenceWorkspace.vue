<script setup lang="ts">
import { computed } from 'vue'
import type { Resource, ResourceSegment } from '../../types'
import {
  isCandidateNode,
  type ReviewCandidate,
  type ReviewStatus,
} from '../../domain/reviewModel'
import WorkspaceColumns from '../layout/WorkspaceColumns.vue'
import ReviewCandidateInspector from './ReviewCandidateInspector.vue'
import ReviewSourceDocument from './ReviewSourceDocument.vue'

const props = defineProps<{
  candidate: ReviewCandidate
  status: ReviewStatus
  busy: number | null
  resource: Resource | null
  sourceSegments: ResourceSegment[]
  loadingSource: boolean
  sourceError: string
  resourceOpenError: string
  openingResource: boolean
}>()

const emit = defineEmits<{
  decide: [accepted: boolean, candidate: ReviewCandidate]
  detail: [candidate: ReviewCandidate]
  'open-resource': [resource: Resource]
  'retry-source': []
}>()

const sourceSegment = computed(() => {
  const sourceSegmentId = 'source_segment_id' in props.candidate
    ? props.candidate.source_segment_id
    : null
  if (sourceSegmentId) {
    const linkedSegment = props.sourceSegments.find((segment) => segment.id === sourceSegmentId)
    if (linkedSegment) return linkedSegment
  }

  const evidence = props.candidate.evidence_text?.trim().replace(/\s+/gu, ' ').toLocaleLowerCase()
  if (!evidence) return null
  return props.sourceSegments.find((segment) => (
    segment.content.replace(/\s+/gu, ' ').toLocaleLowerCase().includes(evidence)
  )) ?? null
})

const resourceLabel = computed(() => props.resource?.original_filename || '来源文件不可用')
const chapterLabel = computed(() => sourceSegment.value?.position_label
  || sourceSegment.value?.title
  || (isCandidateNode(props.candidate) ? props.candidate.chapter : null)
  || '原文摘录')
</script>

<template>
  <WorkspaceColumns
    class="review-evidence-workspace"
    main-class="review-evidence-document-column"
    context-class="review-evidence-inspector"
    context-label="候选内容与审核操作"
  >
    <ReviewSourceDocument
      :candidate="candidate"
      :resource="resource"
      :source-segments="sourceSegments"
      :source-segment="sourceSegment"
      :resource-label="resourceLabel"
      :chapter-label="chapterLabel"
      :loading-source="loadingSource"
      :source-error="sourceError"
      :resource-open-error="resourceOpenError"
      :opening-resource="openingResource"
      @open-resource="emit('open-resource', $event)"
      @retry-source="emit('retry-source')"
    />

    <template #context>
      <ReviewCandidateInspector
        :candidate="candidate"
        :status="status"
        :busy="busy"
        :resource="resource"
        :resource-label="resourceLabel"
        :chapter-label="chapterLabel"
        :opening-resource="openingResource"
        @decide="(accepted, reviewedCandidate) => emit('decide', accepted, reviewedCandidate)"
        @detail="emit('detail', $event)"
        @open-resource="emit('open-resource', $event)"
      />
    </template>
  </WorkspaceColumns>
</template>
