<script setup lang="ts">
import { computed } from 'vue'
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut } from '@/components/ui/command'

const props = defineProps<{
  open: boolean
  courseId?: number
}>()

const emit = defineEmits<{
  'update:open': [open: boolean]
  navigate: [path: string]
}>()

const coursePrefix = computed(() => props.courseId ? `/courses/${props.courseId}` : '/courses')

function navigate(path: string) {
  emit('update:open', false)
  emit('navigate', path)
}
</script>

<template>
  <CommandDialog
    :open="props.open"
    title="全局搜索"
    description="搜索页面、课程、知识图谱和工作区操作"
    @update:open="emit('update:open', $event)"
  >
    <CommandInput placeholder="搜索页面、课程、知识点或操作..." />
    <CommandList>
      <CommandEmpty>没有匹配的结果。</CommandEmpty>
      <CommandGroup heading="导航">
        <CommandItem
          value="概览 dashboard"
          @select="navigate('/dashboard')"
        >
          <span>概览</span>
          <CommandShortcut>G D</CommandShortcut>
        </CommandItem>
        <CommandItem
          value="课程管理 courses"
          @select="navigate('/courses')"
        >
          <span>课程管理</span>
          <CommandShortcut>G C</CommandShortcut>
        </CommandItem>
        <CommandItem
          value="智能搜索 search"
          @select="navigate('/search')"
        >
          <span>智能搜索</span>
          <CommandShortcut>G S</CommandShortcut>
        </CommandItem>
      </CommandGroup>
      <CommandSeparator />
      <CommandGroup heading="当前课程">
        <CommandItem
          value="知识图谱 graph"
          @select="navigate(`${coursePrefix}/graph`)"
        >
          知识图谱
        </CommandItem>
        <CommandItem
          value="资源与抽取 resources extraction"
          @select="navigate(`${coursePrefix}/resources`)"
        >
          资源与抽取
        </CommandItem>
        <CommandItem
          value="审核中心 review"
          @select="navigate(`${coursePrefix}/review`)"
        >
          审核中心
        </CommandItem>
        <CommandItem
          value="学习路径 learning path"
          @select="navigate('/learning-path')"
        >
          学习路径
        </CommandItem>
      </CommandGroup>
    </CommandList>
  </CommandDialog>
</template>
