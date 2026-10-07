<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  IconArrowLeft,
  IconArrowRight,
} from '@tabler/icons-vue'
import type { User } from '../../types'
import { vSmoothCorner } from '../../directives/smoothCorner'
import UsersDesktopTable from './UsersDesktopTable.vue'
import UserList from './UserList.vue'
import { Button } from '../ui/button'
import SearchField from '../search/SearchField.vue'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import DisclosureChevron from '../primitives/DisclosureChevron.vue'

const props = defineProps<{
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

type UserRole = 'admin' | 'user'
const collapsedGroups = ref<UserRole[]>([])
const mobileGroups = computed(() => [
  { role: 'admin' as const, label: '管理员', users: props.users.filter((user) => user.role === 'admin') },
  { role: 'user' as const, label: '学习者', users: props.users.filter((user) => user.role === 'user') },
].filter((group) => group.users.length > 0))

function toggleGroup(role: UserRole) {
  collapsedGroups.value = collapsedGroups.value.includes(role)
    ? collapsedGroups.value.filter((item) => item !== role)
    : [...collapsedGroups.value, role]
}
</script>

<template>
  <section
    v-smooth-corner
    class="users-directory-surface workspace-section w-full overflow-hidden space-y-0"
  >
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 px-4 py-3 border-b border-border/60 bg-card">
      <div class="space-y-0.5">
        <h2 class="users-directory-title font-semibold tracking-tight text-foreground">
          系统用户列表
        </h2>
        <p class="users-directory-description text-muted-foreground">
          筛选账号并调整其角色或使用状态。
        </p>
      </div>

      <div class="users-directory-filters flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
        <SearchField
          :model-value="filterQuery"
          aria-label="搜索用户"
          placeholder="搜索用户名或邮箱..."
          size="compact"
          :clearable="false"
          class="users-search-control"
          @update:model-value="updateFilterQuery"
        />

        <Select
          :model-value="filterRole"
          @update:model-value="updateFilterRole"
        >
          <SelectTrigger
            aria-label="筛选用户角色"
            class="users-role-filter-control"
          >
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

    <div class="users-mobile-groups">
      <section
        v-for="group in mobileGroups"
        :key="group.role"
        class="users-mobile-group"
      >
        <button
          type="button"
          class="users-role-group-toggle"
          :aria-expanded="!collapsedGroups.includes(group.role)"
          @click="toggleGroup(group.role)"
        >
          <DisclosureChevron
            class="size-4"
            :expanded="!collapsedGroups.includes(group.role)"
          />
          <span>{{ group.label }}</span>
          <span class="users-role-group-count">· {{ group.users.length }}</span>
        </button>
        <UserList
          v-if="!collapsedGroups.includes(group.role)"
          :users="group.users"
          :current-user-id="currentUserId"
          :busy="busy"
          @role="emit('role', $event)"
          @status="emit('status', $event)"
        />
      </section>
      <p
        v-if="!mobileGroups.length"
        class="users-mobile-empty text-muted-foreground"
      >
        当前筛选条件下没有匹配的用户。
      </p>
    </div>

    <div class="flex items-center justify-between px-4 py-3 border-t border-border/60 bg-muted/10 text-xs">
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
