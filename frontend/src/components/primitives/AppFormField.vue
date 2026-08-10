<script setup lang="ts">
import { computed, useId } from 'vue'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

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
  autocomplete?: string
  required?: boolean
  disabled?: boolean
  error?: string
  helpText?: string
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
  autocomplete: undefined,
  required: false,
  disabled: false,
  error: undefined,
  helpText: undefined,
  min: undefined,
  max: undefined,
  step: undefined,
  options: () => [],
  class: undefined,
})

const emit = defineEmits<{ 'update:modelValue': [value: FormValue] }>()
const generatedId = `app-form-field-${useId()}`
const fieldId = computed(() => props.id || generatedId)
const selectValue = computed(() => props.modelValue === null || props.modelValue === undefined ? '' : String(props.modelValue))

function optionValue(option: FormOption) {
  return typeof option === 'object' ? option.value : option
}

function optionLabel(option: FormOption) {
  return typeof option === 'object' ? option.label : String(option)
}

function updateText(value: string | number) {
  if (props.control === 'input' && props.type === 'number') {
    emit('update:modelValue', value === '' ? null : Number(value))
    return
  }
  emit('update:modelValue', value)
}

function updateSelect(value: unknown) {
  if (value === null || value === undefined) {
    emit('update:modelValue', null)
    return
  }
  const stringValue = String(value)
  const option = props.options.find((item) => String(optionValue(item)) === stringValue)
  emit('update:modelValue', option ? optionValue(option) : stringValue)
}
</script>

<template>
  <Field
    :class="['app-form-field', props.class]"
    :data-invalid="Boolean(error) || undefined"
    :data-disabled="disabled || undefined"
  >
    <FieldLabel :for="fieldId">
      {{ label }}<b
        v-if="required"
        aria-hidden="true"
      > *</b>
    </FieldLabel>

    <Input
      v-if="control === 'input'"
      :id="fieldId"
      :model-value="modelValue ?? ''"
      :type="type"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      :required="required"
      :disabled="disabled"
      :aria-required="required || undefined"
      :aria-invalid="error ? 'true' : undefined"
      :min="min"
      :max="max"
      :step="step"
      @update:model-value="updateText"
    />

    <Select
      v-else-if="control === 'select'"
      :model-value="selectValue"
      :disabled="disabled"
      @update:model-value="updateSelect"
    >
      <SelectTrigger
        :id="fieldId"
        class="w-full"
        :aria-required="required || undefined"
        :aria-invalid="error ? 'true' : undefined"
      >
        <SelectValue :placeholder="placeholder" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectItem
            v-for="option in options"
            :key="String(optionValue(option))"
            :value="String(optionValue(option))"
          >
            {{ optionLabel(option) }}
          </SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>

    <Textarea
      v-else
      :id="fieldId"
      :model-value="modelValue ?? ''"
      :placeholder="placeholder"
      :required="required"
      :disabled="disabled"
      :aria-required="required || undefined"
      :aria-invalid="error ? 'true' : undefined"
      @update:model-value="updateText"
    />

    <FieldDescription
      v-if="helpText"
      :id="`${fieldId}-help`"
    >
      {{ helpText }}
    </FieldDescription>
    <FieldError v-if="error">
      {{ error }}
    </FieldError>
  </Field>
</template>
