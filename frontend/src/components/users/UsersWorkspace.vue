<script setup lang="ts">
import {
  IconArrowLeft,
  IconArrowRight,
  IconSearch,
} from '@tabler/icons-vue'
import type { User } from '../../types'
import { vSmoothCorner } from '../../directives/smoothCorner'
import UsersDesktopTable from './UsersDesktopTable.vue'
import UserList from './UserList.vue'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../ui/select'

defineProps<{
  users: User[]
  currentUserId?: number
  busy: number | null
  filterQuery: string
  filterRole: string
  page: number
  pageCount: number
  total: number
}>()

const emit = defineEmits<{
  'update:filter-query': [value: string]
  'update:filter-role': [value: string]
  role: [user: User]
  status: [user: User]
  'change-page': [page: number]
}>()

function updateFilterQuery(value: string | number) {
  emit('update:filter-query', String(value))
}

function updateFilterRole(value: unknown) {
  if (typeof value === 'string') emit('update:filter-role', value)
}
</script>

<template>
  <section
    v-smooth-corner
    class="workspace-section w-full overflow-hidden space-y-0"
  >
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 p-4 border-b border-border/60 bg-card">
      <div class="space-y-0.5">
        <h2 class="text-base font-bold tracking-tight text-foreground">
          系统用户列表
        </h2>
        <p class="text-xs text-muted-foreground">
          筛选账号并调整其角色或使用状态。
        </p>
      </div>

      <div class="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
        <div class="relative flex items-center min-w-[200px] sm:w-64">
          <IconSearch class="absolute left-3 size-4 text-muted-foreground pointer-events-none" />
          <Input
            :model-value="filterQuery"
            aria-label="搜索用户"
            placeholder="搜索用户名或邮箱..."
            class="w-full h-8 pl-9 pr-3 text-xs bg-muted/40 rounded-[var(--kg-apple-radius-control)] border border-border/70 outline-none text-foreground placeholder:text-muted-foreground/60 focus:bg-background focus:border-foreground/30 transition-all"
            @update:model-value="updateFilterQuery"
          />
        </div>

        <Select
          :model-value="filterRole"
          @update:model-value="updateFilterRole"
        >
          <SelectTrigger aria-label="筛选用户角色">
            <SelectValue placeholder="全部角色" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">
                全部角色
              </SelectItem>
              <SelectItem value="user">
                学习者
              </SelectItem>
              <SelectItem value="admin">
                管理员
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
    </div>

    <UsersDesktopTable
      :users="users"
      :current-user-id="currentUserId"
      @role="emit('role', $event)"
      @status="emit('status', $event)"
    />

    <UserList
      :users="users"
      :current-user-id="currentUserId"
      :busy="busy"
      @role="emit('role', $event)"
      @status="emit('status', $event)"
    />

    <div class="flex items-center justify-between p-4 border-t border-border/60 bg-muted/10 text-xs">
      <span class="text-muted-foreground font-medium">第 {{ page }} / {{ pageCount }} 页，共 {{ total }} 个账号</span>
      <div class="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          :disabled="page <= 1"
          @click="emit('change-page', page - 1)"
        >
          <IconArrowLeft class="size-3.5" />
          <span>上一页</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          :disabled="page >= pageCount"
          @click="emit('change-page', page + 1)"
        >
          <span>下一页</span>
          <IconArrowRight class="size-3.5" />
        </Button>
      </div>
    </div>
  </section>
</template>
