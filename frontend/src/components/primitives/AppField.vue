<script setup lang="ts">
import { useId } from 'vue'
import AppIcon from './AppIcon.vue'

withDefaults(defineProps<{
  modelValue: string
  label: string
  type?: 'text' | 'email' | 'password'
  placeholder?: string
  autocomplete?: string
  icon: string
  required?: boolean
  disabled?: boolean
  minLength?: number
  maxLength?: number
}>(), {
  type: 'text',
  placeholder: '',
  autocomplete: undefined,
  required: false,
  disabled: false,
  minLength: undefined,
  maxLength: undefined,
})

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const inputId = `app-field-${useId()}`
</script>

<template>
  <label
    class="app-field"
    :for="inputId"
  >
    <span>{{ label }}</span>
    <span class="app-field-control">
      <AppIcon :name="icon" />
      <input
        :id="inputId"
        :value="modelValue"
        :type="type"
        :placeholder="placeholder"
        :autocomplete="autocomplete"
        :required="required"
        :disabled="disabled"
        :minlength="minLength"
        :maxlength="maxLength"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      >
    </span>
  </label>
</template>
