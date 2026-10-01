<script setup lang="ts">
import { IconFileDescription } from '@tabler/icons-vue'
import type { CandidateNode, CandidateNodeEdit, CandidateRelation, CandidateRelationEdit } from '../../types'
import type { ReviewKind } from '../../domain/reviewModel'
import ReviewDetailForm from './ReviewDetailForm.vue'
import { Dialog, DialogDescription, DialogHeader, DialogScrollContent, DialogTitle } from '../ui/dialog'

type NodeEditDraft = CandidateNodeEdit & { keywordsText: string }

defineProps<{
  open: boolean
  kind: ReviewKind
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
}>()

const emit = defineEmits<{
  close: []
  'save-node': []
  'save-relation': []
  'update:node-edit': [value: Partial<NodeEditDraft>]
  'update:relation-edit': [value: Partial<CandidateRelationEdit>]
}>()
</script>

<template>
  <Dialog
    :open="open"
    @update:open="(value) => !value && emit('close')"
  >
    <DialogScrollContent
      class="w-[95vw] sm:max-w-2xl lg:max-w-3xl p-4"
      :show-close-button="false"
    >
      <DialogHeader class="pb-3 border-b border-border/50">
        <DialogTitle class="text-base font-bold flex items-center gap-2">
          <IconFileDescription class="size-5 text-primary" />
          <span>候选{{ kind === 'nodes' ? '知识点' : '关系' }}详情</span>
        </DialogTitle>
        <DialogDescription class="text-xs text-muted-foreground">
          核对提取证据并编辑修正字段，保存后写入知识图谱。
        </DialogDescription>
      </DialogHeader>
      <div
        class="mt-4"
        aria-label="候选证据与编辑"
      >
        <ReviewDetailForm
          :detail-open="open"
          :editing-node="editingNode"
          :editing-relation="editingRelation"
          :node-edit="nodeEdit"
          :node-edit-error="nodeEditError"
          :node-field-errors="nodeFieldErrors"
          :relation-edit="relationEdit"
          :relation-edit-error="relationEditError"
          :relation-field-errors="relationFieldErrors"
          :busy="busy"
          :node-types="nodeTypes"
          :relation-types="relationTypes"
          :show-header="false"
          @close="emit('close')"
          @save-node="emit('save-node')"
          @save-relation="emit('save-relation')"
          @update:node-edit="emit('update:node-edit', $event)"
          @update:relation-edit="emit('update:relation-edit', $event)"
        />
      </div>
    </DialogScrollContent>
  </Dialog>
</template>
