<script setup lang="ts">
import { ref } from 'vue'
import AppButton from './AppButton.vue'

defineProps<{
  accept: string
  loading?: boolean
  disabled?: boolean
}>()

const emit = defineEmits<{
  select: [file: File]
}>()

const input = ref<HTMLInputElement | null>(null)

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
      ref="input"
      type="file"
      :accept="accept"
      :disabled="disabled || loading"
      @change="onChange"
    >
    <AppButton
      icon="upload"
      :loading="loading"
      :disabled="disabled"
      @click="openPicker"
    >上传资源</AppButton>
  </span>
</template>
