<script setup lang="ts">
import { computed, nextTick, ref, useAttrs, type HTMLAttributes } from 'vue'
import { IconSearch, IconX } from '@/components/icons/lucide-motion-adapter'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group'
import { cn } from '@/lib/utils'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  modelValue?: string
  placeholder?: string
  ariaLabel?: string
  inputId?: string
  inputMarker?: string
  inputClass?: HTMLAttributes['class']
  disabled?: boolean
  clearable?: boolean
  embedded?: boolean
  size?: 'default' | 'compact'
}>(), {
  modelValue: '',
  placeholder: '搜索知识点…',
  ariaLabel: '搜索内容',
  inputId: undefined,
  inputMarker: undefined,
  inputClass: undefined,
  disabled: false,
  clearable: true,
  embedded: false,
  size: 'default',
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  clear: []
}>()

const attrs = useAttrs()
const inputRef = ref<{ $el?: HTMLInputElement } | null>(null)

const fieldAttrs = computed(() => {
  const next = { ...attrs }
  delete next.class
  return next
})

const fieldClass = computed(() => cn(
  props.embedded
    ? 'search-field-group h-full min-h-0 rounded-none border-0 bg-transparent shadow-none focus-within:ring-0 has-[[data-slot=input-group-control]:focus-visible]:border-transparent has-[[data-slot=input-group-control]:focus-visible]:ring-0'
    : props.size === 'compact'
      ? 'search-field-group h-(--workspace-control-height-compact) rounded-(--workspace-control-radius) border-border bg-card'
      : 'search-field-group h-(--workspace-control-height) rounded-(--workspace-control-radius) border-border bg-card',
  attrs.class as HTMLAttributes['class'],
))

const inputMarkerAttrs = computed(() => (
  props.inputMarker ? { [props.inputMarker]: '' } : {}
))

const inputSizeClass = computed(() => props.size === 'compact'
  ? 'text-sm leading-5'
  : 'text-sm leading-5')

const searchIconClass = computed(() => cn(
  'shrink-0 text-muted-foreground',
  props.size === 'compact' ? 'size-3.5' : 'size-4',
))

function updateValue(value: string | number) {
  emit('update:modelValue', String(value))
}

function focus() {
  inputRef.value?.$el?.focus()
}

function clear() {
  emit('update:modelValue', '')
  emit('clear')
  void nextTick(focus)
}

defineExpose({ focus })
</script>

<template>
  <InputGroup
    v-bind="fieldAttrs"
    :class="fieldClass"
  >
    <InputGroupInput
      :id="props.inputId"
      ref="inputRef"
      data-search-field-input
      :model-value="props.modelValue"
      :disabled="props.disabled"
      :placeholder="props.placeholder"
      :aria-label="props.ariaLabel"
      v-bind="inputMarkerAttrs"
      type="search"
      autocomplete="off"
      :class="cn(
        'search-field-input h-full min-w-0 appearance-none border-0 bg-transparent px-0 py-0 shadow-none focus-visible:outline-none focus-visible:ring-0',
        inputSizeClass,
        props.inputClass,
      )"
      @update:model-value="updateValue"
    />
    <InputGroupAddon>
      <IconSearch
        :class="searchIconClass"
        aria-hidden="true"
      />
    </InputGroupAddon>
    <InputGroupAddon
      v-if="props.clearable && props.modelValue.length > 0"
      align="inline-end"
      class="pr-2"
    >
      <InputGroupButton
        type="button"
        size="icon-xs"
        :disabled="props.disabled"
        aria-label="清除搜索内容"
        title="清除搜索内容"
        @click="clear"
      >
        <IconX
          class="size-3.5"
          aria-hidden="true"
        />
      </InputGroupButton>
    </InputGroupAddon>
  </InputGroup>
</template>

<style scoped>
.search-field-input::-webkit-search-cancel-button {
  display: none;
  -webkit-appearance: none;
}
</style>
