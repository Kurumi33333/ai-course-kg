<script setup lang="ts">
import { Spinner } from '@/components/ui/spinner'
import { Check, RefreshCw, X } from '@/components/icons/lucide-motion-adapter'
import AppButton from '../primitives/AppButton.vue'
import StatusBadge from '../primitives/StatusBadge.vue'
import { formatDate } from '../../lib/dateFormat'
import { userInitials, userRolePresentation, userStatusActionLabel, userStatusPresentation } from '../../domain/userModel'
import type { User } from '../../types'
import AnimatedList from '../motion/AnimatedList.vue'

const props = defineProps<{
  users: User[]
  currentUserId?: number
  busy: number | null
}>()

const emit = defineEmits<{
  role: [user: User]
  status: [user: User]
}>()

const userKey = (user: User) => user.id

</script>

<template>
  <AnimatedList
    :items="props.users"
    :get-key="userKey"
    as="ul"
    class="users-mobile-list"
    aria-label="系统用户列表"
  >
    <template #default="{ item: user }">
      <li class="users-mobile-item">
        <div class="users-mobile-identity">
          <span
            class="users-avatar"
            aria-hidden="true"
          >{{ userInitials(user.username) }}</span>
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
          <div><dt>加入时间</dt><dd>{{ formatDate(user.created_at, 'date') ?? '—' }}</dd></div>
          <div>
            <dt>状态</dt>
            <dd>
              <StatusBadge
                :value="userStatusPresentation(user.is_active).label"
                :tone="userStatusPresentation(user.is_active).tone"
              />
            </dd>
          </div>
          <div>
            <dt>权限</dt>
            <dd>
              <StatusBadge
                :value="userRolePresentation(user.role).label"
                :tone="userRolePresentation(user.role).tone"
              />
            </dd>
          </div>
        </dl>
        <div
          v-if="user.id !== props.currentUserId"
          class="users-mobile-actions"
        >
          <AppButton
            size="sm"
            variant="secondary"
            class="text-xs gap-1.5"
            @click="emit('role', user)"
          >
            <RefreshCw
              v-if="props.busy !== user.id"
              class="size-3.5"
            />
            <Spinner
              v-else
              class="size-3.5"
            />
            <span>变更角色</span>
          </AppButton>
          <AppButton
            size="sm"
            :variant="user.is_active ? 'danger-outline' : 'success-outline'"
            class="text-xs gap-1.5"
            @click="emit('status', user)"
          >
            <X
              v-if="props.busy !== user.id && user.is_active"
              class="size-3.5"
            />
            <Check
              v-else-if="props.busy !== user.id && !user.is_active"
              class="size-3.5"
            />
            <Spinner
              v-else
              class="size-3.5"
            />
            <span>{{ userStatusActionLabel(user.is_active) }}</span>
          </AppButton>
        </div>
      </li>
    </template>
  </AnimatedList>
</template>
