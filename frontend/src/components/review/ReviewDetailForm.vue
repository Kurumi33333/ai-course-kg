<script setup lang="ts">
import { computed } from 'vue'
import AppButton from '../primitives/AppButton.vue'
import AppFormField from '../primitives/AppFormField.vue'
import EmptyState from '../primitives/EmptyState.vue'
import type { CandidateNode, CandidateRelation, CandidateRelationEdit } from '../../types'
import type { CandidateNodeEdit } from '../../types'

type NodeEditDraft = CandidateNodeEdit & { keywordsText: string }

const props = withDefaults(defineProps<{
  detailOpen: boolean
  editingNode: CandidateNode | null
  editingRelation: CandidateRelation | null
  nodeEdit: NodeEditDraft
  nodeEditError: string
  nodeFieldErrors: Record<string, string>
  relationEdit: CandidateRelationEdit
  relationEditError: string
  relationFieldErrors: Record<string, string>
  busy: number | null
  nodeTypes: string[]
  relationTypes: string[]
  showHeader?: boolean
}>(), {
  showHeader: true,
})

const emit = defineEmits<{
  close: []
  saveNode: []
  saveRelation: []
  'update:nodeEdit': [value: Partial<NodeEditDraft>]
  'update:relationEdit': [value: Partial<CandidateRelationEdit>]
}>()

const nodeName = computed({
  get: () => props.nodeEdit.name,
  set: (value: string | number | null | undefined) => emit('update:nodeEdit', { name: String(value ?? '') }),
})
const nodeType = computed({
  get: () => props.nodeEdit.type,
  set: (value: string | number | null | undefined) => emit('update:nodeEdit', { type: String(value ?? '') }),
})
const nodeChapter = computed({
  get: () => props.nodeEdit.chapter,
  set: (value: string | number | null | undefined) => emit('update:nodeEdit', { chapter: value == null ? null : String(value) }),
})
const nodeKeywords = computed({
  get: () => props.nodeEdit.keywordsText,
  set: (value: string | number | null | undefined) => emit('update:nodeEdit', { keywordsText: String(value ?? '') }),
})
const nodeDescription = computed({
  get: () => props.nodeEdit.description,
  set: (value: string | number | null | undefined) => emit('update:nodeEdit', { description: value == null ? null : String(value) }),
})
const nodeEvidence = computed({
  get: () => props.nodeEdit.evidence_text,
  set: (value: string | number | null | undefined) => emit('update:nodeEdit', { evidence_text: value == null ? null : String(value) }),
})
const relationSource = computed({
  get: () => props.relationEdit.source_name,
  set: (value: string | number | null | undefined) => emit('update:relationEdit', { source_name: String(value ?? '') }),
})
const relationTarget = computed({
  get: () => props.relationEdit.target_name,
  set: (value: string | number | null | undefined) => emit('update:relationEdit', { target_name: String(value ?? '') }),
})
const relationType = computed({
  get: () => props.relationEdit.relation_type,
  set: (value: string | number | null | undefined) => emit('update:relationEdit', { relation_type: String(value ?? '') }),
})
const relationConfidence = computed({
  get: () => props.relationEdit.confidence,
  set: (value: string | number | null | undefined) => emit('update:relationEdit', { confidence: value == null || value === '' ? null : Number(value) }),
})
const relationEvidence = computed({
  get: () => props.relationEdit.evidence_text,
  set: (value: string | number | null | undefined) => emit('update:relationEdit', { evidence_text: value == null ? null : String(value) }),
})
</script>

<template>
  <div class="review-detail-form-shell">
    <header
      v-if="props.showHeader"
      class="review-detail-header"
    >
      <div>
        <h2>{{ props.editingNode ? '编辑候选知识点' : props.editingRelation ? '编辑候选关系' : '选择一条记录' }}</h2>
        <p>核对证据并修正字段，保存后才会写入正式知识图谱。</p>
      </div>
      <AppButton
        v-if="props.detailOpen"
        icon="x"
        size="icon"
        variant="ghost"
        label="关闭候选详情"
        @click="emit('close')"
      />
    </header>
    <div class="review-detail-content">
      <EmptyState
        v-if="!props.detailOpen"
        icon="file"
        title="选择候选记录"
        description="点击列表中的详情，右侧会显示原文证据与可编辑字段。"
      />
      <form
        v-if="props.editingNode"
        class="review-form"
        @submit.prevent="emit('saveNode')"
      >
        <p
          v-if="props.nodeEditError"
          class="review-form-summary"
          role="alert"
        >
          {{ props.nodeEditError }}
        </p>
        <AppFormField
          id="review-node-name"
          v-model="nodeName"
          label="名称"
          required
          :error="props.nodeFieldErrors.name"
        />
        <AppFormField
          id="review-node-type"
          v-model="nodeType"
          label="类型"
          control="select"
          :options="props.nodeTypes"
          required
          :error="props.nodeFieldErrors.type"
        />
        <AppFormField
          id="review-node-chapter"
          v-model="nodeChapter"
          label="章节"
        />
        <AppFormField
          id="review-node-keywords"
          v-model="nodeKeywords"
          label="关键词"
        />
        <AppFormField
          id="review-node-description"
          v-model="nodeDescription"
          class="span-2"
          label="描述"
          control="textarea"
        />
        <AppFormField
          id="review-node-evidence"
          v-model="nodeEvidence"
          class="span-2"
          label="证据"
          control="textarea"
        />
        <div class="span-2 review-form-actions">
          <AppButton
            type="button"
            variant="secondary"
            @click="emit('close')"
          >
            取消
          </AppButton>
          <AppButton
            type="submit"
            icon="check"
            :loading="props.busy === props.editingNode.id"
          >
            保存并确认
          </AppButton>
        </div>
      </form>
      <form
        v-if="props.editingRelation"
        class="review-form"
        @submit.prevent="emit('saveRelation')"
      >
        <p
          v-if="props.relationEditError"
          class="review-form-summary"
          role="alert"
        >
          {{ props.relationEditError }}
        </p>
        <AppFormField
          id="review-relation-source"
          v-model="relationSource"
          label="源节点"
          required
          :error="props.relationFieldErrors.source_name"
        />
        <AppFormField
          id="review-relation-target"
          v-model="relationTarget"
          label="目标节点"
          required
          :error="props.relationFieldErrors.target_name"
        />
        <AppFormField
          id="review-relation-type"
          v-model="relationType"
          label="关系类型"
          control="select"
          :options="props.relationTypes"
          required
          :error="props.relationFieldErrors.relation_type"
        />
        <AppFormField
          id="review-relation-confidence"
          v-model="relationConfidence"
          label="置信度"
          type="number"
          min="0"
          max="1"
          step="0.01"
          help-text="可选，范围为 0 到 1。"
          :error="props.relationFieldErrors.confidence"
        />
        <AppFormField
          id="review-relation-evidence"
          v-model="relationEvidence"
          class="span-2"
          label="证据"
          control="textarea"
        />
        <div class="span-2 review-form-actions">
          <AppButton
            type="button"
            variant="secondary"
            @click="emit('close')"
          >
            取消
          </AppButton>
          <AppButton
            type="submit"
            icon="check"
            :loading="props.busy === props.editingRelation.id"
          >
            保存并确认
          </AppButton>
        </div>
      </form>
    </div>
  </div>
</template>
