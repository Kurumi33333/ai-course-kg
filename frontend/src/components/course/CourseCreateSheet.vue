<script setup lang="ts">
import { computed } from 'vue'
import { Plus } from '@/components/icons/lucide-motion-adapter'
import ErrorState from '../primitives/ErrorState.vue'
import { Button } from '../ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '../ui/field'
import { Input } from '../ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../ui/sheet'
import { Textarea } from '../ui/textarea'

const props = defineProps<{
  open: boolean
  mode?: 'create' | 'edit'
  saving: boolean
  name: string
  code: string
  description: string
  nameError: string
  createError: string
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  'update:name': [value: string]
  'update:code': [value: string]
  'update:description': [value: string]
  submit: []
  close: []
}>()

const isEdit = computed(() => props.mode === 'edit')

function updateText(event: string | number, field: 'name' | 'code' | 'description') {
  const value = String(event)
  if (field === 'name') emit('update:name', value)
  if (field === 'code') emit('update:code', value)
  if (field === 'description') emit('update:description', value)
}

function updateName(event: string | number) {
  updateText(event, 'name')
}

function updateCode(event: string | number) {
  updateText(event, 'code')
}

function updateDescription(event: string | number) {
  updateText(event, 'description')
}
</script>

<template>
  <Sheet
    :open="open"
    @update:open="$emit('update:open', $event)"
  >
    <SheetContent
      side="right"
      class="w-full sm:max-w-[var(--kg-sheet-width)] border-l border-border bg-[var(--kg-sheet-surface)] p-[var(--kg-sheet-padding)]"
    >
      <SheetHeader class="space-y-1 text-left">
        <SheetTitle class="text-lg font-bold text-foreground">
          {{ isEdit ? '编辑课程' : '创建课程空间' }}
        </SheetTitle>
        <SheetDescription class="text-xs text-muted-foreground">
          {{ isEdit ? '修改课程名称、代码与描述，不影响已有资源和知识图谱。' : '添加课程基础信息，后续可继续上传资源并自动构建领域知识图谱。' }}
        </SheetDescription>
      </SheetHeader>
      <div class="mt-6">
        <form
          class="space-y-4"
          @submit.prevent="$emit('submit')"
        >
          <ErrorState
            v-if="createError"
            :message="createError"
          />
          <FieldGroup class="space-y-4">
            <Field class="space-y-1.5">
              <FieldLabel
                for="course-name"
                class="text-xs font-semibold text-foreground"
              >
                课程名称
              </FieldLabel>
              <Input
                id="course-name"
                :model-value="name"
                class="border-border text-xs"
                placeholder="例如：人工智能基础"
                required
                :aria-invalid="Boolean(nameError)"
                :aria-describedby="nameError ? 'course-name-error' : undefined"
                @update:model-value="updateName"
              />
              <FieldError
                id="course-name-error"
                :errors="[nameError]"
              />
            </Field>
            <Field class="space-y-1.5">
              <FieldLabel
                for="course-code"
                class="text-xs font-semibold text-foreground"
              >
                课程代码
              </FieldLabel>
              <Input
                id="course-code"
                :model-value="code"
                class="border-border text-xs"
                placeholder="例如：AI-101"
                @update:model-value="updateCode"
              />
            </Field>
            <Field class="space-y-1.5">
              <FieldLabel
                for="course-description"
                class="text-xs font-semibold text-foreground"
              >
                课程描述
              </FieldLabel>
              <Textarea
                id="course-description"
                :model-value="description"
                class="border-border text-xs min-h-24 resize-none leading-relaxed"
                placeholder="简要说明课程目标、主要内容与涉及的学科领域..."
                @update:model-value="updateDescription"
              />
            </Field>
          </FieldGroup>
          <div class="flex items-center justify-end gap-2 pt-4 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              :disabled="saving"
              @click="$emit('close')"
            >
              取消
            </Button>
            <Button
              type="submit"
              :disabled="saving"
            >
              <Plus
                v-if="!isEdit"
                class="size-3.5"
              />
              <span>{{ isEdit ? (saving ? '保存中...' : '保存修改') : (saving ? '创建中...' : '创建课程') }}</span>
            </Button>
          </div>
        </form>
      </div>
    </SheetContent>
  </Sheet>
</template>
