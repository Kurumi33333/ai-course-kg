<script setup lang="ts">
import type { ListboxFilterProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { Search } from "@/components/icons/lucide-motion-adapter"
import { reactiveOmit } from "@vueuse/core"
import { ListboxFilter, useForwardProps } from "reka-ui"
import { watch } from "vue"
import { cn } from "@/lib/utils"
import { useCommand } from "./commandContext"
import { vSmoothCorner } from "@/directives/smoothCorner"

defineOptions({
  inheritAttrs: false,
})

const props = defineProps<ListboxFilterProps & {
  class?: HTMLAttributes["class"]
}>()
const model = defineModel<string>()

const delegatedProps = reactiveOmit(props, "class", "modelValue")

const forwardedProps = useForwardProps(delegatedProps)

const { filterState } = useCommand()

watch(model, (value) => {
  if (value !== undefined && filterState.search !== value) filterState.search = value
})

function updateSearch(value: string) {
  filterState.search = value
  model.value = value
}
</script>

<template>
  <div
    data-slot="command-input-wrapper"
    class="flex h-8 items-center gap-2 border-b px-3"
  >
    <Search class="size-4 shrink-0 opacity-50" />
    <ListboxFilter
      v-smooth-corner
      v-bind="{ ...forwardedProps, ...$attrs }"
      data-slot="command-input"
      auto-focus
      :model-value="model ?? filterState.search"
      :class="cn('placeholder:text-muted-foreground flex h-8 w-full rounded-(--kg-apple-radius-control) bg-transparent py-2 text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50', props.class)"
      @update:model-value="updateSearch"
    />
  </div>
</template>
