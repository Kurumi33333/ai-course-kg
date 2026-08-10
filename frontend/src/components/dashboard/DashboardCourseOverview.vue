<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  IconBook,
  IconChartDots3,
  IconFileDescription,
  IconRoute,
} from '@tabler/icons-vue'
import type { Course } from '../../types'

const props = defineProps<{
  course: Course
  resourceCount: number
  nodeCount: number
  relationCount: number
  pendingTaskCount: number
}>()

const lastUpdatedLabel = computed(() => {
  const updatedAt = props.course.updated_at
  if (!updatedAt) return '暂无记录'

  const date = new Date(updatedAt)
  if (Number.isNaN(date.getTime())) return '暂无记录'

  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
})

const extractionStatus = computed(() => props.pendingTaskCount > 0
  ? `${props.pendingTaskCount} 个任务待处理`
  : '当前无待处理任务')
</script>

<template>
  <Card class="gap-0 pt-0">
    <CardHeader class="flex items-center gap-2 space-y-0 border-b py-3 sm:flex-row">
      <div class="grid flex-1 gap-1">
        <CardTitle>当前课程概览</CardTitle>
        <CardDescription>
          {{ props.course.name }} · {{ props.course.code || '课程空间' }}
        </CardDescription>
      </div>
    </CardHeader>
    <CardContent class="px-4 py-4 sm:px-6">
      <div class="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1.85fr)] lg:items-start">
        <div class="grid gap-2">
          <div class="flex items-center gap-2 text-sm font-medium">
            <span class="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <IconBook class="size-4" />
            </span>
            课程知识工作区
          </div>
          <p class="text-sm leading-relaxed text-muted-foreground">
            {{ props.course.description || '集中管理课程资料、知识点和知识关系。' }}
          </p>
          <p class="text-sm font-medium">
            {{ props.resourceCount }} 个资源 · {{ props.nodeCount }} 个知识点 · {{ props.relationCount }} 个关系
          </p>
        </div>

        <div class="grid gap-3">
          <dl class="grid grid-cols-3 divide-x divide-border/60 rounded-lg border border-border/60 bg-muted/30 px-3 py-2.5">
            <div class="grid gap-0.5 px-3 first:pl-0 last:pr-0">
              <dt class="text-xs text-muted-foreground">
                待审核数量
              </dt>
              <dd class="text-sm font-semibold tabular-nums">
                {{ props.pendingTaskCount }} 个任务
              </dd>
            </div>
            <div class="grid gap-0.5 px-3 first:pl-0 last:pr-0">
              <dt class="text-xs text-muted-foreground">
                最近更新
              </dt>
              <dd class="text-sm font-semibold tabular-nums">
                {{ lastUpdatedLabel }}
              </dd>
            </div>
            <div class="grid gap-0.5 px-3 first:pl-0 last:pr-0">
              <dt class="text-xs text-muted-foreground">
                抽取状态
              </dt>
              <dd class="text-sm font-semibold">
                {{ extractionStatus }}
              </dd>
            </div>
          </dl>

          <div class="flex flex-wrap gap-2">
            <Button
              as-child
              size="sm"
            >
              <RouterLink :to="`/courses/${props.course.id}`">
                <IconBook data-icon="inline-start" />
                进入课程
              </RouterLink>
            </Button>
            <Button
              as-child
              variant="outline"
              size="sm"
            >
              <RouterLink :to="`/courses/${props.course.id}/graph`">
                <IconChartDots3 data-icon="inline-start" />
                知识图谱
              </RouterLink>
            </Button>
            <Button
              as-child
              variant="outline"
              size="sm"
            >
              <RouterLink :to="`/courses/${props.course.id}/extraction`">
                <IconFileDescription data-icon="inline-start" />
                资源与抽取
              </RouterLink>
            </Button>
            <Button
              as-child
              variant="outline"
              size="sm"
            >
              <RouterLink :to="`/courses/${props.course.id}/review`">
                审核中心
              </RouterLink>
            </Button>
            <Button
              as-child
              variant="outline"
              size="sm"
            >
              <RouterLink to="/learning-path">
                <IconRoute data-icon="inline-start" />
                学习路径
              </RouterLink>
            </Button>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
