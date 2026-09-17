<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { userApi } from '../api'
import { errorText } from '../api/client'
import PageHeader from '../components/app/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import UserTableSkeleton from '../components/users/UserTableSkeleton.vue'
import UsersConfirmationSheet from '../components/users/UsersConfirmationSheet.vue'
import UsersSummaryStrip from '../components/users/UsersSummaryStrip.vue'
import UsersWorkspace from '../components/users/UsersWorkspace.vue'
import { uiConfig } from '../design/tokens'
import { withMinDelay } from '../lib/utils'
import { useAuthStore } from '../stores/auth.store'
import type { User } from '../types'

const auth = useAuthStore()
const users = ref<User[]>([])
const loading = ref(true)
const busy = ref<number | null>(null)
const error = ref('')
const page = ref(1)
const total = ref(0)
const filterQuery = ref('')
const filterRole = ref('all')
const pendingUser = ref<User | null>(null)
const pendingAction = ref<'role' | 'status'>('role')
const pageSize = uiConfig.defaultPageSize

const filteredUsers = computed(() => {
  const keyword = filterQuery.value.trim().toLowerCase()
  return users.value.filter((user) => {
    const matchesKeyword = !keyword
      || user.username.toLowerCase().includes(keyword)
      || user.email.toLowerCase().includes(keyword)
    const matchesRole = filterRole.value === 'all' || user.role === filterRole.value
    return matchesKeyword && matchesRole
  })
})
const adminCount = computed(() => users.value.filter((user) => user.role === 'admin').length)
const activeCount = computed(() => users.value.filter((user) => user.is_active).length)
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
const nextRole = computed(() => pendingUser.value?.role === 'admin' ? 'user' : 'admin')
const nextRoleLabel = computed(() => nextRole.value === 'admin' ? '管理员' : '学习者')
const nextStatusLabel = computed(() => pendingUser.value?.is_active ? '停用' : '启用')
const confirmationTitle = computed(() => pendingAction.value === 'role' ? '确认角色变更' : '确认账号状态变更')
const confirmationDescription = computed(() => {
  if (!pendingUser.value) return undefined
  return pendingAction.value === 'role'
    ? `将 ${pendingUser.value.username} 调整为${nextRoleLabel.value}`
    : `将 ${pendingUser.value.username} 账号${nextStatusLabel.value}`
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const response = await withMinDelay(userApi.list(page.value, pageSize), 350)
    users.value = response.items
    total.value = response.total
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

function requestRoleChange(user: User) {
  if (user.id === auth.user?.id) return
  pendingAction.value = 'role'
  pendingUser.value = user
}

function requestStatusChange(user: User) {
  if (user.id === auth.user?.id) return
  pendingAction.value = 'status'
  pendingUser.value = user
}

async function confirmPendingAction() {
  const user = pendingUser.value
  if (!user || user.id === auth.user?.id) return
  busy.value = user.id
  error.value = ''
  try {
    if (pendingAction.value === 'role') await userApi.role(user.id, nextRole.value)
    else await userApi.status(user.id, !user.is_active)
    pendingUser.value = null
    await load()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    busy.value = null
  }
}

async function changePage(nextPage: number) {
  if (nextPage < 1 || nextPage > pageCount.value || nextPage === page.value) return
  page.value = nextPage
  await load()
}

onMounted(load)
</script>

<template>
  <MotionPage>
    <main class="workspace-page">
      <PageHeader
        eyebrow="系统治理"
        title="用户管理"
        description="查看系统账号状态，并谨慎分配学习者与管理员权限。"
      >
        <template #actions>
          <StatusBadge
            value="仅管理员可访问"
            tone="info"
          />
        </template>
      </PageHeader>

      <UserTableSkeleton v-if="loading" />

      <template v-else>
        <UsersSummaryStrip
          :total="total"
          :admin-count="adminCount"
          :active-count="activeCount"
        />

        <ErrorState
          v-if="error"
          :message="error"
        />

        <UsersWorkspace
          :users="filteredUsers"
          :current-user-id="auth.user?.id"
          :busy="busy"
          :filter-query="filterQuery"
          :filter-role="filterRole"
          :page="page"
          :page-count="pageCount"
          :total="total"
          @update:filter-query="filterQuery = $event"
          @update:filter-role="filterRole = $event"
          @role="requestRoleChange"
          @status="requestStatusChange"
          @change-page="changePage"
        />
      </template>

      <UsersConfirmationSheet
        :open="Boolean(pendingUser)"
        :pending-user="pendingUser"
        :pending-action="pendingAction"
        :next-role-label="nextRoleLabel"
        :next-status-label="nextStatusLabel"
        :confirmation-title="confirmationTitle"
        :confirmation-description="confirmationDescription"
        :busy="busy"
        @update:open="pendingUser = $event ? pendingUser : null"
        @close="pendingUser = null"
        @confirm="confirmPendingAction"
      />
    </main>
  </MotionPage>
</template>
