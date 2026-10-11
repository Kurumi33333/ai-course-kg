<script setup lang="ts">
import { computed } from 'vue'
import { IconCheck } from '@/components/icons/lucide-motion-adapter'
import { Button } from '../ui/button'
import { Field, FieldLabel } from '../ui/field'
import { Input } from '../ui/input'
import AppSelectControl from '../primitives/AppSelectControl.vue'
import { Textarea } from '../ui/textarea'
import type { CandidateRelationEdit } from '../../types'

const props = defineProps<{
  candidateId: number
  relationEdit: CandidateRelationEdit
  relationEditError: string
  relationFieldErrors: Record<string, string>
  busy: number | null
  relationTypes: readonly string[]
}>()

const emit = defineEmits<{
  close: []
  save: []
  'update:relation-edit': [value: Partial<CandidateRelationEdit>]
}>()

const relationSource = computed({
  get: () => props.relationEdit.source_name,
  set: (value: string | number | null | undefined) => emit('update:relation-edit', { source_name: String(value ?? '') }),
})
const relationTarget = computed({
  get: () => props.relationEdit.target_name,
  set: (value: string | number | null | undefined) => emit('update:relation-edit', { target_name: String(value ?? '') }),
})
const relationType = computed({
  get: () => props.relationEdit.relation_type,
  set: (value: string | number | null | undefined) => emit('update:relation-edit', { relation_type: String(value ?? '') }),
})
const relationConfidence = computed({
  get: () => props.relationEdit.confidence ?? '',
  set: (value: string | number | null | undefined) => emit('update:relation-edit', { confidence: value == null || value === '' ? null : Number(value) }),
})
const relationEvidence = computed({
  get: () => props.relationEdit.evidence_text ?? '',
  set: (value: string | number | null | undefined) => emit('update:relation-edit', { evidence_text: value == null ? null : String(value) }),
})
</script>

<template>
  <form
    class="space-y-3.5"
    @submit.prevent="emit('save')"
  >
    <p
      v-if="props.relationEditError"
      class="p-2.5 rounded-lg border border-destructive/20 bg-destructive/10 text-destructive text-xs font-medium"
      role="alert"
    >
      {{ props.relationEditError }}
    </p>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <Field class="space-y-1.5">
        <FieldLabel
          for="review-relation-source"
          class="text-xs font-semibold text-foreground flex items-center justify-between"
        >
          <span>源节点 <span class="text-destructive">*</span></span>
          <span
            v-if="props.relationFieldErrors.source_name"
            class="text-xs text-destructive font-normal"
          >{{ props.relationFieldErrors.source_name }}</span>
        </FieldLabel>
        <Input
          id="review-relation-source"
          v-model="relationSource"
          placeholder="起始知识点"
          required
        />
      </Field>

      <Field class="space-y-1.5">
        <FieldLabel
          for="review-relation-target"
          class="text-xs font-semibold text-foreground flex items-center justify-between"
        >
          <span>目标节点 <span class="text-destructive">*</span></span>
          <span
            v-if="props.relationFieldErrors.target_name"
            class="text-xs text-destructive font-normal"
          >{{ props.relationFieldErrors.target_name }}</span>
        </FieldLabel>
        <Input
          id="review-relation-target"
          v-model="relationTarget"
          placeholder="指向知识点"
          required
        />
      </Field>

      <Field class="space-y-1.5">
        <FieldLabel
          for="review-relation-type"
          class="text-xs font-semibold text-foreground flex items-center justify-between"
        >
          <span>关系类型 <span class="text-destructive">*</span></span>
          <span
            v-if="props.relationFieldErrors.relation_type"
            class="text-xs text-destructive font-normal"
          >{{ props.relationFieldErrors.relation_type }}</span>
        </FieldLabel>
        <AppSelectControl
          id="review-relation-type"
          v-model="relationType"
          aria-label="关系类型"
          :options="props.relationTypes.map(value => ({ value, label: value }))"
        />
      </Field>

      <Field class="space-y-1.5">
        <FieldLabel
          for="review-relation-confidence"
          class="text-xs font-semibold text-foreground flex items-center justify-between"
        >
          <span>置信度 (0 ~ 1)</span>
          <span
            v-if="props.relationFieldErrors.confidence"
            class="text-xs text-destructive font-normal"
          >{{ props.relationFieldErrors.confidence }}</span>
        </FieldLabel>
        <Input
          id="review-relation-confidence"
          v-model="relationConfidence"
          type="number"
          min="0"
          max="1"
          step="0.01"
          placeholder="0.95"
        />
      </Field>

      <Field class="sm:col-span-2 space-y-1.5">
        <FieldLabel
          for="review-relation-evidence"
          class="text-xs font-semibold text-foreground"
        >
          证据
        </FieldLabel>
        <Textarea
          id="review-relation-evidence"
          v-model="relationEvidence"
          rows="2"
          placeholder="提取自源文档的关系证据..."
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
