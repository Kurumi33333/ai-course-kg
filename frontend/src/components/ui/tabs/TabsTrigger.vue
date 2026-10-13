<script setup lang="ts">
import type { TabsTriggerProps } from "reka-ui"
import type { HTMLAttributes, VNode } from "vue"
import { reactiveOmit } from "@vueuse/core"
import { computed, inject, onMounted, onUnmounted, useSlots, watch } from "vue"
import { TabsTrigger, useForwardProps } from "reka-ui"
import { cn } from "@/lib/utils"
import { tabsLabelRegistryKey, tabsValueKey } from "./tabs-label-registry"

const props = defineProps<TabsTriggerProps & {
  class?: HTMLAttributes["class"]
  style?: HTMLAttributes["style"]
}>()

const delegatedProps = reactiveOmit(props, "class")
const dataTabsValue = computed(() => String(props.value))
const dataTabsValueType = computed(() => typeof props.value)
const triggerClass = computed(() => cn("workspace-tabs-trigger", props.class))
const forwardedProps = useForwardProps(delegatedProps)
const slots = useSlots()
const registry = inject(tabsLabelRegistryKey, null)
const registrationId = Symbol("tabs-trigger")

function renderLabel(): VNode[] {
  return slots.default?.() ?? []
}

function labelEntry() {
  return {
    id: registrationId,
    valueKey: tabsValueKey(props.value as string | number),
    className: triggerClass.value,
    style: props.style,
    renderLabel,
  }
}

onMounted(() => registry?.register(labelEntry()))
onUnmounted(() => registry?.unregister(registrationId))

watch(
  () => [props.value, props.class, props.style, props.disabled] as const,
  () => registry?.update(labelEntry()),
  { flush: "post" },
)
</script>

<template>
  <TabsTrigger
    data-slot="tabs-trigger"
    :data-tabs-value="dataTabsValue"
    :data-tabs-value-type="dataTabsValueType"
    :class="triggerClass"
    v-bind="forwardedProps"
  >
    <slot />
  </TabsTrigger>
</template>
