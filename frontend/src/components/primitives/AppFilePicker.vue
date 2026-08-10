<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import AppButton from './AppButton.vue'

const props = withDefaults(defineProps<{
  accept: string
  label?: string
  selectedFileName?: string
  error?: string
  loading?: boolean
  disabled?: boolean
}>(), {
  label: '选择文件',
  selectedFileName: undefined,
  error: undefined,
  loading: false,
  disabled: false,
})

const emit = defineEmits<{
  select: [file: File]
}>()

const input = ref<HTMLInputElement | null>(null)
const inputId = `app-file-picker-${useId()}`
const describedBy = computed(() => props.error ? `${inputId}-error` : undefined)

function openPicker() {
  input.value?.click()
}

function onChange(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) emit('select', file)
  target.value = ''
}
</script>

<template>
  <span class="app-file-picker">
    <input
      :id="inputId"
      ref="input"
      type="file"
      :accept="accept"
      :disabled="disabled || loading"
      :aria-label="label"
      :aria-describedby="describedBy"
      :aria-invalid="error ? 'true' : undefined"
      @change="onChange"
    >
    <AppButton
      icon="upload"
      :loading="loading"
      :disabled="disabled"
      :label="label"
      @click="openPicker"
    >{{ selectedFileName ? '重新选择文件' : label }}</AppButton>
    <span
      v-if="selectedFileName"
      class="app-file-picker-name"
      role="status"
    >{{ selectedFileName }}</span>
    <small
      v-if="error"
      :id="`${inputId}-error`"
      class="app-file-picker-error"
      role="alert"
    >{{ error }}</small>
  </span>
</template>
