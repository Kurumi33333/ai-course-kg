<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth.store'
import AppButton from '../primitives/AppButton.vue'

const auth = useAuthStore()
const router = useRouter()

function logout() {
  auth.logout()
  router.push('/login')
}
</script>

<template>
  <div class="min-h-screen bg-[var(--kg-background)]">
    <nav class="sticky top-0 z-10 kg-glass">
      <div class="mx-auto flex h-14 max-w-[1280px] items-center justify-between px-6">
        <RouterLink to="/courses" class="font-semibold">AI Course KG</RouterLink>
        <div class="flex items-center gap-2">
          <RouterLink to="/courses" class="rounded-full px-3 py-2 text-sm text-slate-700">课程</RouterLink>
          <RouterLink v-if="auth.isAdmin" to="/users" class="rounded-full px-3 py-2 text-sm text-slate-700">用户</RouterLink>
          <span class="text-sm text-[var(--kg-muted-foreground)]">{{ auth.user?.username }}</span>
          <AppButton icon="logout" variant="ghost" size="sm" @click="logout">退出</AppButton>
        </div>
      </div>
    </nav>
    <slot />
  </div>
</template>
