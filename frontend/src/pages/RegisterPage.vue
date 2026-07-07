<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { errorText } from '../api/client'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import GlassPanel from '../components/primitives/GlassPanel.vue'
import { useAuthStore } from '../stores/auth.store'

const auth = useAuthStore()
const router = useRouter()
const username = ref('')
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function submit() {
  loading.value = true
  error.value = ''
  try {
    await auth.register(username.value, email.value, password.value)
    router.push('/dashboard')
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <MotionPage>
    <div class="grid min-h-screen place-items-center px-6">
      <GlassPanel class="w-full max-w-[420px]">
        <h1 class="text-[28px] font-bold leading-9">注册</h1>
        <form class="mt-6 space-y-4" @submit.prevent="submit">
          <input v-model="username" class="field" placeholder="用户名" autocomplete="username" />
          <input v-model="email" class="field" placeholder="邮箱" autocomplete="email" />
          <input v-model="password" class="field" type="password" placeholder="至少 8 位密码" autocomplete="new-password" />
          <ErrorState v-if="error" :message="error" />
          <AppButton type="submit" icon="userCheck" class="w-full" :loading="loading">注册并登录</AppButton>
        </form>
        <RouterLink class="mt-4 block text-sm text-[var(--kg-primary)]" to="/login">已有账号，去登录</RouterLink>
      </GlassPanel>
    </div>
  </MotionPage>
</template>
