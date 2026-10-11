import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { userApi } from '../api'
import { errorText } from '../lib/apiError'
import { appConfig } from '../config'
import { createLatestRequestScope, withMinDelay } from '../lib/async'
import { useAuthStore } from '../stores/auth.store'
import { userRolePresentation, userStatusActionLabel } from '../domain/userModel'
import type { User } from '../types'

export function useUsersWorkspace() {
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
  const pageSize = appConfig.defaultPageSize
  const requestScope = createLatestRequestScope()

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
  const adminCount = computed(() => filteredUsers.value.filter((user) => user.role === 'admin').length)
  const activeCount = computed(() => filteredUsers.value.filter((user) => user.is_active).length)
  const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
  const currentUserId = computed(() => auth.user?.id)
  const nextRole = computed(() => pendingUser.value?.role === 'admin' ? 'user' : 'admin')
  const nextRoleLabel = computed(() => userRolePresentation(nextRole.value).label)
  const nextStatusLabel = computed(() => userStatusActionLabel(Boolean(pendingUser.value?.is_active)))
  const confirmationTitle = computed(() => pendingAction.value === 'role' ? '确认角色变更' : '确认账号状态变更')
  const confirmationDescription = computed(() => {
    if (!pendingUser.value) return undefined
    return pendingAction.value === 'role'
      ? `将 ${pendingUser.value.username} 调整为${nextRoleLabel.value}`
      : `将 ${pendingUser.value.username} 账号${nextStatusLabel.value}`
  })

  async function load() {
    const request = requestScope.begin()
    if (!request) return
    loading.value = true
    error.value = ''
    try {
      const response = await withMinDelay(userApi.list(page.value, pageSize), 350)
      if (!request.isCurrent()) return
      users.value = response.items
      total.value = response.total
    } catch (cause) {
      if (request.isCurrent()) error.value = errorText(cause)
    } finally {
      if (request.isCurrent()) loading.value = false
      request.release()
    }
  }

  function requestChange(user: User, action: 'role' | 'status') {
    if (user.id === auth.user?.id) return
    pendingAction.value = action
    pendingUser.value = user
  }

  function closePendingAction() {
    pendingUser.value = null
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
    } catch (cause) {
      error.value = errorText(cause)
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
  onBeforeUnmount(requestScope.dispose)

  return {
    activeCount,
    adminCount,
    busy,
    changePage,
    closePendingAction,
    confirmPendingAction,
    confirmationDescription,
    confirmationTitle,
    currentUserId,
    error,
    filterQuery,
    filterRole,
    filteredUsers,
    load,
    loading,
    nextRoleLabel,
    nextStatusLabel,
    page,
    pageCount,
    pendingAction,
    pendingUser,
    requestRoleChange: (user: User) => requestChange(user, 'role'),
    requestStatusChange: (user: User) => requestChange(user, 'status'),
    total,
  }
}
