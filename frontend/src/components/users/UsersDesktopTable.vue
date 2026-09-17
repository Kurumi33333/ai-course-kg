<script setup lang="ts">
import {
  IconBan,
  IconCheck,
  IconUserCheck,
} from '@tabler/icons-vue'
import type { User } from '../../types'
import StatusBadge from '../primitives/StatusBadge.vue'
import { Button } from '../ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table'

defineProps<{
  users: User[]
  currentUserId?: number
}>()

const emit = defineEmits<{
  role: [user: User]
  status: [user: User]
}>()

function formatDate(value: string) {
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value))
}

function initials(username: string) {
  return username.slice(0, 2).toUpperCase()
}
</script>

<template>
  <div class="users-table-scroll overflow-x-auto">
    <Table class="users-data-table w-full text-xs">
      <TableHeader>
        <TableRow class="border-b border-border/60 hover:bg-transparent bg-muted/20">
          <TableHead class="py-3 px-4 font-semibold text-muted-foreground text-left">
            用户
          </TableHead>
          <TableHead class="py-3 px-4 font-semibold text-muted-foreground text-left">
            加入时间
          </TableHead>
          <TableHead class="py-3 px-4 font-semibold text-muted-foreground text-left">
            状态
          </TableHead>
          <TableHead class="py-3 px-4 font-semibold text-muted-foreground text-left">
            权限
          </TableHead>
          <TableHead class="py-3 px-4 font-semibold text-muted-foreground text-right">
            操作
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow
          v-for="user in users"
          :key="user.id"
          class="border-b border-border/40 hover:bg-muted/30 transition-colors"
        >
          <TableCell class="py-2 px-3">
            <div class="flex items-center gap-3">
              <div class="flex size-8 items-center justify-center rounded-[var(--kg-apple-radius-control)] bg-muted border border-border/60 font-bold text-xs text-foreground font-mono shrink-0">
                {{ initials(user.username) }}
              </div>
              <div class="min-w-0 space-y-0.5">
                <div class="flex items-center gap-2">
                  <strong class="font-semibold text-sm text-foreground truncate">{{ user.username }}</strong>
                  <span
                    v-if="user.id === currentUserId"
                    class="inline-flex items-center rounded-md border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-2xs font-medium text-primary"
                  >
                    当前账号
                  </span>
                </div>
                <small class="text-muted-foreground font-mono block truncate">{{ user.email }}</small>
              </div>
            </div>
          </TableCell>

          <TableCell class="py-2 px-3 font-mono text-muted-foreground">
            <time :datetime="user.created_at">{{ formatDate(user.created_at) }}</time>
          </TableCell>

          <TableCell class="py-2 px-3">
            <StatusBadge
              :value="user.is_active ? '启用' : '停用'"
              :tone="user.is_active ? 'success' : 'danger'"
            />
          </TableCell>

          <TableCell class="py-2 px-3">
            <StatusBadge
              :value="user.role === 'admin' ? '管理员' : '学习者'"
              :tone="user.role === 'admin' ? 'info' : 'muted'"
            />
          </TableCell>

          <TableCell class="py-2 px-3 text-right">
            <div class="flex items-center justify-end gap-1.5">
              <div class="users-role-action inline-flex">
                <Button
                  variant="outline"
                  size="xs"
                  :disabled="user.id === currentUserId"
                  :aria-label="user.id === currentUserId ? '当前账号' : '变更角色'"
                  @click="emit('role', user)"
                >
                  <IconUserCheck class="size-3.5 text-muted-foreground" />
                  <span>{{ user.id === currentUserId ? '当前账号' : '变更角色' }}</span>
                </Button>
              </div>

              <div class="users-status-action inline-flex">
                <Button
                  variant="outline"
                  size="xs"
                  :class="user.is_active ? 'text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/30' : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 border-emerald-500/30'"
                  :disabled="user.id === currentUserId"
                  :aria-label="user.id === currentUserId ? '不可操作' : user.is_active ? '停用' : '启用'"
                  @click="emit('status', user)"
                >
                  <IconBan
                    v-if="user.is_active"
                    class="size-3.5"
                  />
                  <IconCheck
                    v-else
                    class="size-3.5"
                  />
                  <span>{{ user.id === currentUserId ? '不可操作' : user.is_active ? '停用' : '启用' }}</span>
                </Button>
              </div>
            </div>
          </TableCell>
        </TableRow>

        <TableRow v-if="!users.length">
          <TableCell
            colspan="5"
            class="py-12 text-center text-muted-foreground text-xs"
          >
            当前筛选条件下没有匹配的用户。
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
</template>
