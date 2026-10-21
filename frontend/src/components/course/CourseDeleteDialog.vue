<script setup lang="ts">
import type { Course } from '../../types'
import ErrorState from '../primitives/ErrorState.vue'
import { Button } from '../ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog'

defineProps<{
  course: Course | null
  deleting: boolean
  error: string
}>()

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()

function onOpenChange(open: boolean) {
  if (!open) emit('cancel')
}
</script>

<template>
  <Dialog
    :open="course !== null"
    @update:open="onOpenChange"
  >
    <DialogContent :show-close-button="false">
      <DialogHeader>
        <DialogTitle>删除课程「{{ course?.name }}」？</DialogTitle>
        <DialogDescription>
          将同时删除该课程下的 {{ course?.resource_count ?? 0 }} 份资源、{{ course?.node_count ?? 0 }} 个知识点、{{ course?.relation_count ?? 0 }} 条关系以及全部抽取任务与待审核候选。此操作无法撤销。
        </DialogDescription>
      </DialogHeader>
      <ErrorState
        v-if="error"
        :message="error"
      />
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          :disabled="deleting"
          @click="emit('cancel')"
        >
          取消
        </Button>
        <Button
          type="button"
          variant="destructive"
          :disabled="deleting"
          @click="emit('confirm')"
        >
          {{ deleting ? '删除中...' : '确认删除' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
