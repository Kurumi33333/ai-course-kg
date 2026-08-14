<script setup lang="ts">
import AppButton from '../primitives/AppButton.vue'
import StatusBadge from '../primitives/StatusBadge.vue'
import type { User } from '../../types'

const props = defineProps<{
  users: User[]
  currentUserId?: number
  busy: number | null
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
  <ul
    class="users-mobile-list"
    aria-label="系统用户列表"
  >
    <li
      v-for="user in props.users"
      :key="user.id"
      class="users-mobile-item"
    >
      <div class="users-mobile-identity">
        <span
          class="users-avatar"
          aria-hidden="true"
        >{{ initials(user.username) }}</span>
        <div>
          <strong>{{ user.username }}</strong>
          <StatusBadge
            v-if="user.id === props.currentUserId"
            value="当前账号"
            tone="info"
          />
          <small>{{ user.email }}</small>
        </div>
      </div>
      <dl class="users-mobile-facts">
        <div><dt>加入时间</dt><dd>{{ formatDate(user.created_at) }}</dd></div>
        <div>
          <dt>状态</dt>
          <dd>
            <StatusBadge
              :value="user.is_active ? '启用' : '停用'"
              :tone="user.is_active ? 'success' : 'danger'"
            />
          </dd>
        </div>
        <div>
          <dt>权限</dt>
          <dd>
            <StatusBadge
              :value="user.role === 'admin' ? '管理员' : '学习者'"
              :tone="user.role === 'admin' ? 'info' : 'muted'"
            />
          </dd>
        </div>
      </dl>
      <div class="users-mobile-actions">
        <AppButton
          icon="refresh"
          size="sm"
          variant="secondary"
          :disabled="user.id === props.currentUserId"
          :loading="props.busy === user.id"
          @click="emit('role', user)"
        >
          {{ user.id === props.currentUserId ? '当前账号' : '变更角色' }}
        </AppButton>
        <AppButton
          :icon="user.is_active ? 'close' : 'check'"
          size="sm"
          :variant="user.is_active ? 'danger-outline' : 'success-outline'"
          :disabled="user.id === props.currentUserId"
          :loading="props.busy === user.id"
          @click="emit('status', user)"
        >
          {{ user.id === props.currentUserId ? '不可操作' : user.is_active ? '停用' : '启用' }}
        </AppButton>
      </div>
    </li>
  </ul>
</template>
