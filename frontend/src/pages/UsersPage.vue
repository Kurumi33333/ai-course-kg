<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { userApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import PageHeader from '../components/layout/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import SmoothCard from '../components/primitives/SmoothCard.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import type { User } from '../types'

const users = ref<User[]>([])
const loading = ref(true)
const busy = ref<number | null>(null)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    users.value = (await userApi.list()).items
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

async function setRole(user: User) {
  busy.value = user.id
  try {
    await userApi.role(user.id, user.role === 'admin' ? 'user' : 'admin')
    await load()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    busy.value = null
  }
}

onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer>
        <PageHeader title="用户管理" description="admin 可分配 user/admin 角色" />
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <LoadingState v-if="loading" label="加载用户" />
        <SmoothCard v-else>
          <div class="divide-y divide-[var(--kg-border)]">
            <article v-for="user in users" :key="user.id" class="flex items-center justify-between gap-4 py-4">
              <div>
                <p class="font-medium">{{ user.username }}</p>
                <p class="text-sm text-slate-500">{{ user.email }}</p>
              </div>
              <div class="flex items-center gap-3">
                <StatusBadge :value="user.role" />
                <AppButton icon="refresh" size="sm" variant="secondary" :loading="busy === user.id" @click="setRole(user)">
                  切换角色
                </AppButton>
              </div>
            </article>
          </div>
        </SmoothCard>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
