<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, toRef } from 'vue'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/ui/command'
import { useWorkbenchCommands } from '@/composables/useWorkbenchCommands'

const props = withDefaults(defineProps<{
  open?: boolean
  currentCourseId?: number
}>(), {
  open: false,
  currentCourseId: undefined,
})

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const { commands } = useWorkbenchCommands(toRef(props, 'currentCourseId'))
const groups = computed(() => {
  const grouped = new Map<string, typeof commands.value>()
  for (const command of commands.value) {
    const group = grouped.get(command.group) || []
    group.push(command)
    grouped.set(command.group, group)
  }
  return [...grouped.entries()]
})

function setOpen(value: boolean) {
  emit('update:open', value)
}

function onGlobalKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.open) setOpen(false)
}

function run(command: (typeof commands.value)[number]) {
  command.run()
  setOpen(false)
}

onMounted(() => window.addEventListener('keydown', onGlobalKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKeydown))
</script>

<template>
  <Teleport
    to="body"
    :disabled="true"
  >
    <div
      v-if="props.open"
      class="workbench-command-palette"
      role="search"
      aria-label="工作台命令"
    >
      <Command>
        <CommandInput placeholder="输入命令或搜索页面…" />
        <CommandList class="max-h-[min(420px,60vh)] p-1">
          <CommandEmpty>没有匹配的命令。</CommandEmpty>
          <CommandGroup
            v-for="[group, groupCommands] in groups"
            :key="group"
            :heading="group"
          >
            <CommandItem
              v-for="command in groupCommands"
              :key="command.id"
              :value="`${command.label} ${command.keywords}`"
              class="min-h-8"
              @select="run(command)"
            >
              <span>{{ command.label }}</span>
              <CommandShortcut v-if="command.shortcut">
                {{ command.shortcut }}
              </CommandShortcut>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </div>
  </Teleport>
</template>
