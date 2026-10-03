<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  IconBan,
  IconCheck,
  IconChevronRight,
  IconUserCheck,
} from '@tabler/icons-vue'
import type { User } from '../../types'
import StatusBadge from '../primitives/StatusBadge.vue'
import AppButton from '../primitives/AppButton.vue'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table'

const props = defineProps<{
  users: User[]
  currentUserId?: number
}>()

const emit = defineEmits<{
  role: [user: User]
  status: [user: User]
}>()

type UserRole = 'admin' | 'user'
const collapsedGroups = ref<UserRole[]>([])
const groups = computed(() => [
  { role: 'admin' as const, label: '管理员', users: props.users.filter((user) => user.role === 'admin') },
  { role: 'user' as const, label: '学习者', users: props.users.filter((user) => user.role === 'user') },
].filter((group) => group.users.length > 0))

function toggleGroup(role: UserRole) {
  collapsedGroups.value = collapsedGroups.value.includes(role)
    ? collapsedGroups.value.filter((item) => item !== role)
    : [...collapsedGroups.value, role]
}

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
        <template
          v-for="group in groups"
          :key="group.role"
        >
          <TableRow class="users-role-group-row hover:bg-transparent">
            <TableCell colspan="5">
              <button
                type="button"
                class="users-role-group-toggle"
                :aria-expanded="!collapsedGroups.includes(group.role)"
                @click="toggleGroup(group.role)"
              >
                <IconChevronRight
                  class="size-4 transition-transform"
                  :class="!collapsedGroups.includes(group.role) ? 'rotate-90' : ''"
                  aria-hidden="true"
                />
                <span>{{ group.label }}</span>
                <span class="users-role-group-count">· {{ group.users.length }}</span>
              </button>
            </TableCell>
          </TableRow>
          <template v-if="!collapsedGroups.includes(group.role)">
            <TableRow
              v-for="user in group.users"
              :key="user.id"
              class="border-b border-border/40 hover:bg-muted/30 transition-colors"
            >
              <TableCell class="py-2 px-3">
                <div class="flex items-center gap-3">
                  <div class="flex size-8 items-center justify-center rounded-(--kg-apple-radius-control) bg-muted border border-border/60 font-bold text-xs text-foreground shrink-0">
                    {{ initials(user.username) }}
                  </div>
                  <div class="min-w-0 space-y-0.5">
                    <div class="flex items-center gap-2">
                      <strong class="font-semibold text-sm text-foreground truncate">{{ user.username }}</strong>
                      <StatusBadge
                        v-if="user.id === currentUserId"
                        value="当前账号"
                        tone="info"
                      />
                    </div>
                    <small class="text-muted-foreground block truncate">{{ user.email }}</small>
                  </div>
                </div>
              </TableCell>

              <TableCell class="py-2 px-3 font-serif text-muted-foreground">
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
                    <AppButton
                      variant="secondary-outline"
                      size="sm"
                      :disabled="user.id === currentUserId"
                      :aria-label="user.id === currentUserId ? '当前账号' : '变更角色'"
                      @click="emit('role', user)"
                    >
                      <IconUserCheck class="size-3.5 text-muted-foreground" />
                      <span>{{ user.id === currentUserId ? '当前账号' : '变更角色' }}</span>
                    </AppButton>
                  </div>

                  <div class="users-status-action inline-flex">
                    <AppButton
                      size="sm"
                      :variant="user.is_active ? 'danger-outline' : 'success-outline'"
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
                    </AppButton>
                  </div>
                </div>
              </TableCell>
            </TableRow>
          </template>
        </template>

        <TableRow v-if="!groups.length">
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
