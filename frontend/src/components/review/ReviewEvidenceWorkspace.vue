<script setup lang="ts">
import { computed } from 'vue'
import {
  IconArrowUpRight,
  IconCheck,
  IconEye,
  IconFileText,
  IconFileTypePdf,
  IconFileDescription,
  IconX,
} from '@tabler/icons-vue'
import type { Resource, ResourceSegment } from '../../types'
import {
  candidateValidationMessage,
  candidateName,
  candidateType,
  confidencePercent,
  isCandidateNode,
  type ReviewCandidate,
  type ReviewStatus,
} from '../../domain/reviewModel'
import { Button } from '../ui/button'
import StatusBadge from '../primitives/StatusBadge.vue'
import WorkspaceColumns from '../layout/WorkspaceColumns.vue'

const props = defineProps<{
  candidate: ReviewCandidate
  status: ReviewStatus
  busy: number | null
  resource: Resource | null
  sourceSegments: ResourceSegment[]
  loadingSource: boolean
  openingResource: boolean
}>()

const emit = defineEmits<{
  decide: [accepted: boolean, candidate: ReviewCandidate]
  detail: [candidate: ReviewCandidate]
  'open-resource': [resource: Resource]
}>()

const isNode = computed(() => isCandidateNode(props.candidate))
const confidence = computed(() => confidencePercent(props.candidate))
const validationMessage = computed(() => candidateValidationMessage(props.candidate))
const validCandidate = computed(() => !validationMessage.value)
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
const sourceText = computed(() => (
  sourceSegment.value?.content?.trim() || props.resource?.preview_text?.trim() || ''
))
const sourceContext = computed(() => {
  if (!sourceSegment.value) return []
  const index = props.sourceSegments.findIndex((segment) => segment.id === sourceSegment.value?.id)
  if (index < 0) return [sourceSegment.value]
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
        current: segment.id === sourceSegment.value?.id,
      }
    }

    return {
      id: segment.id,
      title: segment.title || segment.position_label || '原文片段',
      before: '',
      focus: '',
      after: `${documentText.slice(0, 1100)}${documentText.length > 1100 ? '…' : ''}`,
      current: segment.id === sourceSegment.value?.id,
    }
  })
})
const hasExactEvidenceMatch = computed(() => documentSections.value.some((section) => section.focus))
const fallbackText = computed(() => (
  !sourceContext.value.length ? props.resource?.preview_text?.trim() || sourceText.value : ''
))
const fallbackEvidence = computed(() => props.candidate.evidence_text?.trim() || '')

const resourceLabel = computed(() => props.resource?.original_filename || '来源文件不可用')
const chapterLabel = computed(() => sourceSegment.value?.position_label
  || sourceSegment.value?.title
  || (isNode.value && 'chapter' in props.candidate ? props.candidate.chapter : null)
  || '原文摘录')

function openResource() {
  if (props.resource) emit('open-resource', props.resource)
}
</script>

<template>
  <WorkspaceColumns
    class="review-evidence-workspace"
    main-class="review-evidence-document-column"
    context-class="review-evidence-inspector"
    context-label="候选内容与审核操作"
  >
    <article
      class="review-evidence-document"
      aria-label="候选原文依据"
    >
      <header class="review-document-toolbar">
        <span
          class="review-document-file-icon"
          aria-hidden="true"
        >
          <IconFileTypePdf v-if="resource?.file_type === 'pdf'" />
          <IconFileText v-else />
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
          <IconArrowUpRight
            class="size-3.5"
            aria-hidden="true"
          />
        </Button>
      </header>

      <div
        class="review-document-page"
        :class="{ 'is-unstructured': !documentSections.length }"
      >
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

    <template #context>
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
          <template v-if="status === 'pending'">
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
  </WorkspaceColumns>
</template>
