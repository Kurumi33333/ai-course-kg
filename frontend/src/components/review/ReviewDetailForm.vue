<script setup lang="ts">
import { computed } from 'vue'
import { IconCheck, IconFileDescription, IconX } from '@tabler/icons-vue'
import { Button } from '../ui/button'
import { Field, FieldLabel } from '../ui/field'
import { Input } from '../ui/input'
import { Textarea } from '../ui/textarea'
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
  <div class="flex flex-col h-full">
    <!-- Empty placeholder state (No double header, no nested card) -->
    <div
      v-if="!props.detailOpen"
      class="flex flex-col items-center justify-center py-20 px-4 text-center my-auto space-y-3"
    >
      <div class="flex size-12 items-center justify-center rounded-2xl border border-border/60 bg-muted/40 text-muted-foreground shadow-2xs">
        <IconFileDescription class="size-6" />
      </div>
      <div class="space-y-1">
        <h3 class="text-sm font-bold text-foreground">
          选择候选记录
        </h3>
        <p class="text-xs text-muted-foreground max-w-[240px] leading-relaxed">
          点击左侧列表中的「详情」，在此处核对原文证据并编辑修正字段。
        </p>
      </div>
    </div>

    <!-- Active Form View (When editing a node or relation) -->
    <div
      v-else
      class="space-y-4"
    >
      <!-- Header -->
      <header
        v-if="props.showHeader"
        class="flex items-center justify-between border-b border-border/50 pb-3"
      >
        <div class="space-y-0.5 min-w-0 flex-1">
          <h2 class="text-base font-bold tracking-tight text-foreground truncate">
            {{ props.editingNode ? '编辑候选知识点' : '编辑候选关系' }}
          </h2>
          <p class="text-xs text-muted-foreground truncate">
            核对证据并修正字段，保存后写入知识图谱。
          </p>
        </div>

        <Button
          variant="ghost"
          size="icon"
          class="size-8 rounded-lg text-muted-foreground hover:text-foreground shrink-0"
          aria-label="关闭候选详情"
          @click="emit('close')"
        >
          <IconX class="size-4" />
        </Button>
      </header>

      <!-- Edit Node Form -->
      <form
        v-if="props.editingNode"
        class="space-y-3.5"
        @submit.prevent="emit('saveNode')"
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
                class="text-[11px] text-destructive font-normal"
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
                class="text-[11px] text-destructive font-normal"
              >{{ props.nodeFieldErrors.type }}</span>
            </FieldLabel>
            <select
              id="review-node-type"
              v-model="nodeType"
              class="w-full h-9 rounded-xl border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors duration-150 outline-none focus:border-ring focus:ring-2 focus:ring-ring/40 text-foreground"
            >
              <option
                v-for="opt in props.nodeTypes"
                :key="opt"
                :value="opt"
              >
                {{ opt }}
              </option>
            </select>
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
            class="rounded-lg h-8 text-xs"
            @click="emit('close')"
          >
            取消
          </Button>
          <Button
            type="submit"
            size="sm"
            class="rounded-lg h-8 text-xs gap-1 shadow-2xs"
            :disabled="props.busy === props.editingNode.id"
          >
            <IconCheck class="size-3.5" />
            <span>保存并确认</span>
          </Button>
        </div>
      </form>

      <!-- Edit Relation Form -->
      <form
        v-if="props.editingRelation"
        class="space-y-3.5"
        @submit.prevent="emit('saveRelation')"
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
                class="text-[11px] text-destructive font-normal"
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
                class="text-[11px] text-destructive font-normal"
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
                class="text-[11px] text-destructive font-normal"
              >{{ props.relationFieldErrors.relation_type }}</span>
            </FieldLabel>
            <select
              id="review-relation-type"
              v-model="relationType"
              class="w-full h-9 rounded-xl border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors duration-150 outline-none focus:border-ring focus:ring-2 focus:ring-ring/40 text-foreground"
            >
              <option
                v-for="opt in props.relationTypes"
                :key="opt"
                :value="opt"
              >
                {{ opt }}
              </option>
            </select>
          </Field>

          <Field class="space-y-1.5">
            <FieldLabel
              for="review-relation-confidence"
              class="text-xs font-semibold text-foreground flex items-center justify-between"
            >
              <span>置信度 (0 ~ 1)</span>
              <span
                v-if="props.relationFieldErrors.confidence"
                class="text-[11px] text-destructive font-normal"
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
            class="rounded-lg h-8 text-xs"
            @click="emit('close')"
          >
            取消
          </Button>
          <Button
            type="submit"
            size="sm"
            class="rounded-lg h-8 text-xs gap-1 shadow-2xs"
            :disabled="props.busy === props.editingRelation.id"
          >
            <IconCheck class="size-3.5" />
            <span>保存并确认</span>
          </Button>
        </div>
      </form>
    </div>
  </div>
</template>

