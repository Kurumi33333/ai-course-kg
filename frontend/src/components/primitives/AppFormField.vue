<script setup lang="ts">
import { computed, useId } from 'vue'

type FormValue = string | number | null | undefined
type FormOption = string | number | { label: string; value: string | number }

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  modelValue?: FormValue
  label: string
  id?: string
  control?: 'input' | 'select' | 'textarea'
  type?: 'text' | 'email' | 'password' | 'number' | 'search' | 'url'
  placeholder?: string
  required?: boolean
  disabled?: boolean
  min?: number | string
  max?: number | string
  step?: number | string
  options?: FormOption[]
  class?: string
}>(), {
  modelValue: undefined,
  id: undefined,
  control: 'input',
  type: 'text',
  placeholder: '',
  required: false,
  disabled: false,
  min: undefined,
  max: undefined,
  step: undefined,
  options: () => [],
  class: undefined,
})

const emit = defineEmits<{ 'update:modelValue': [value: FormValue] }>()
const generatedId = `app-form-field-${useId()}`
const fieldId = computed(() => props.id || generatedId)

function optionValue(option: FormOption) {
  return typeof option === 'object' ? option.value : option
}

function optionLabel(option: FormOption) {
  return typeof option === 'object' ? option.label : String(option)
}

function updateValue(event: Event) {
  if (props.control === 'select') {
    const select = event.target as HTMLSelectElement
    const option = props.options[select.selectedIndex]
    emit('update:modelValue', option === undefined ? select.value : optionValue(option))
    return
  }

  const target = event.target as HTMLInputElement | HTMLTextAreaElement
  const value = target.value
  if (props.control === 'input' && props.type === 'number') {
    emit('update:modelValue', value === '' ? null : Number(value))
    return
  }
  emit('update:modelValue', value)
}
</script>

<template>
  <label
    :for="fieldId"
    :class="['app-form-field', props.class]"
  >
    <span>{{ label }}</span>
    <input
      v-if="control === 'input'"
      :id="fieldId"
      class="field"
      :value="modelValue ?? ''"
      :type="type"
      :placeholder="placeholder"
      :required="required"
      :disabled="disabled"
      :min="min"
      :max="max"
      :step="step"
      @input="updateValue"
    >
    <select
      v-else-if="control === 'select'"
      :id="fieldId"
      class="field"
      :value="modelValue ?? ''"
      :required="required"
      :disabled="disabled"
      @change="updateValue"
    >
      <option
        v-for="option in options"
        :key="String(optionValue(option))"
        :value="optionValue(option)"
      >
        {{ optionLabel(option) }}
      </option>
    </select>
    <textarea
      v-else
      :id="fieldId"
      class="field"
      :value="modelValue ?? ''"
      :placeholder="placeholder"
      :required="required"
      :disabled="disabled"
      @input="updateValue"
    />
  </label>
</template>
