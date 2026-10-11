<script setup lang="ts">
import { computed } from 'vue'
import { IconCheck } from '@/components/icons/lucide-motion-adapter'
import { Button } from '../ui/button'
import { Field, FieldLabel } from '../ui/field'
import { Input } from '../ui/input'
import AppSelectControl from '../primitives/AppSelectControl.vue'
import { Textarea } from '../ui/textarea'
import type { CandidateNodeEditDraft } from '../../domain/reviewModel'

const props = defineProps<{
  candidateId: number
  nodeEdit: CandidateNodeEditDraft
  nodeEditError: string
  nodeFieldErrors: Record<string, string>
  busy: number | null
  nodeTypes: readonly string[]
}>()

const emit = defineEmits<{
  close: []
  save: []
  'update:node-edit': [value: Partial<CandidateNodeEditDraft>]
}>()

const nodeName = computed({
  get: () => props.nodeEdit.name,
  set: (value: string | number | null | undefined) => emit('update:node-edit', { name: String(value ?? '') }),
})
const nodeType = computed({
  get: () => props.nodeEdit.type,
  set: (value: string | number | null | undefined) => emit('update:node-edit', { type: String(value ?? '') }),
})
const nodeChapter = computed({
  get: () => props.nodeEdit.chapter ?? '',
  set: (value: string | number | null | undefined) => emit('update:node-edit', { chapter: value == null ? null : String(value) }),
})
const nodeKeywords = computed({
  get: () => props.nodeEdit.keywordsText,
  set: (value: string | number | null | undefined) => emit('update:node-edit', { keywordsText: String(value ?? '') }),
})
const nodeDescription = computed({
  get: () => props.nodeEdit.description ?? '',
  set: (value: string | number | null | undefined) => emit('update:node-edit', { description: value == null ? null : String(value) }),
})
const nodeEvidence = computed({
  get: () => props.nodeEdit.evidence_text ?? '',
  set: (value: string | number | null | undefined) => emit('update:node-edit', { evidence_text: value == null ? null : String(value) }),
})
</script>

<template>
  <form
    class="space-y-3.5"
    @submit.prevent="emit('save')"
  >
    <p
      v-if="props.nodeEditError"
      class="p-2.5 rounded-lg border border-destructive/20 bg-destructive/10 text-destructive text-xs font-medium"
      role="alert"
    >
      {{ props.nodeEditError }}
    </p>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <Field class="space-y-1.5">
        <FieldLabel
          for="review-node-name"
          class="text-xs font-semibold text-foreground flex items-center justify-between"
        >
          <span>名称 <span class="text-destructive">*</span></span>
          <span
            v-if="props.nodeFieldErrors.name"
            class="text-xs text-destructive font-normal"
          >{{ props.nodeFieldErrors.name }}</span>
        </FieldLabel>
        <Input
          id="review-node-name"
          v-model="nodeName"
          placeholder="输入知识点名称"
          required
        />
      </Field>

      <Field class="space-y-1.5">
        <FieldLabel
          for="review-node-type"
          class="text-xs font-semibold text-foreground flex items-center justify-between"
        >
          <span>类型 <span class="text-destructive">*</span></span>
          <span
            v-if="props.nodeFieldErrors.type"
            class="text-xs text-destructive font-normal"
          >{{ props.nodeFieldErrors.type }}</span>
        </FieldLabel>
        <AppSelectControl
          id="review-node-type"
          v-model="nodeType"
          aria-label="类型"
          :options="props.nodeTypes.map(value => ({ value, label: value }))"
        />
      </Field>

      <Field class="space-y-1.5">
        <FieldLabel
          for="review-node-chapter"
          class="text-xs font-semibold text-foreground"
        >
          章节
        </FieldLabel>
        <Input
          id="review-node-chapter"
          v-model="nodeChapter"
          placeholder="例如：第一章 绪论"
        />
      </Field>

      <Field class="space-y-1.5">
        <FieldLabel
          for="review-node-keywords"
          class="text-xs font-semibold text-foreground"
        >
          关键词
        </FieldLabel>
        <Input
          id="review-node-keywords"
          v-model="nodeKeywords"
          placeholder="逗号或空格分隔"
        />
      </Field>

      <Field class="sm:col-span-2 space-y-1.5">
        <FieldLabel
          for="review-node-description"
          class="text-xs font-semibold text-foreground"
        >
          描述
        </FieldLabel>
        <Textarea
          id="review-node-description"
          v-model="nodeDescription"
          rows="3"
          placeholder="输入对知识点的详细解释..."
        />
      </Field>

      <Field class="sm:col-span-2 space-y-1.5">
        <FieldLabel
          for="review-node-evidence"
          class="text-xs font-semibold text-foreground"
        >
          证据
        </FieldLabel>
        <Textarea
          id="review-node-evidence"
          v-model="nodeEvidence"
          rows="2"
          placeholder="提取自源文档的原文句子..."
        />
      </Field>
    </div>

    <div class="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        @click="emit('close')"
      >
        取消
      </Button>
      <Button
        type="submit"
        size="sm"
        :disabled="props.busy === props.candidateId"
      >
        <IconCheck class="size-3.5" />
        <span>保存并通过</span>
      </Button>
    </div>
  </form>
</template>
