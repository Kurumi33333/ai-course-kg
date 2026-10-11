<script setup lang="ts">
import { IconGripVertical } from "@/components/icons/lucide-motion-adapter"
import { useSortableContext } from "dnd-kit-vue"
import { Button } from "@/components/ui/button"

const { handleRef } = useSortableContext()
</script>

<template>
  <Button
    :ref="handleRef"
    variant="ghost"
    size="icon"
    class="text-muted-foreground size-7 hover:bg-transparent"
  >
    <IconGripVertical class="text-muted-foreground size-3" />
    <span class="sr-only">Drag to reorder</span>
  </Button>
</template>
