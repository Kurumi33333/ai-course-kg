<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { IconLoader2, IconLogin } from '@/components/icons/lucide-motion-adapter'
import { routePaths } from '@/lib/routes'
import { errorText } from '../lib/apiError'
import AuthShell from '../components/layout/AuthShell.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import AppTextLink from '../components/primitives/AppTextLink.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import { Button } from '../components/ui/button'
import { Field, FieldLabel } from '../components/ui/field'
import { InputGroup, InputGroupAddon, InputGroupInput } from '../components/ui/input-group'
import { useAuthStore } from '../stores/auth.store'

const auth = useAuthStore()
const router = useRouter()
const username = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function submit() {
  loading.value = true
  error.value = ''
  try {
    await auth.login(username.value, password.value)
    router.push(routePaths.dashboard)
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <MotionPage>
    <AuthShell
      eyebrow="欢迎回来"
      title="登录学习工作台"
      description="使用你的账号继续课程知识图谱与学习路径。"
    >
      <form
        class="auth-form"
        @submit.prevent="submit"
      >
        <Field :data-disabled="loading || undefined">
          <FieldLabel for="login-username">
            账号
          </FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <AppIcon name="users" />
            </InputGroupAddon>
            <InputGroupInput
              id="login-username"
              v-model="username"
              placeholder="用户名或邮箱"
              autocomplete="username"
              required
              :disabled="loading"
            />
          </InputGroup>
        </Field>
        <Field :data-disabled="loading || undefined">
          <FieldLabel for="login-password">
            密码
          </FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <AppIcon name="lock" />
            </InputGroupAddon>
            <InputGroupInput
              id="login-password"
              v-model="password"
              type="password"
              placeholder="输入登录密码"
              autocomplete="current-password"
              required
              :disabled="loading"
            />
          </InputGroup>
        </Field>
        <ErrorState
          v-if="error"
          :message="error"
        />
        <Button
          type="submit"
          class="w-full"
          :disabled="loading"
        >
          <IconLogin
            v-if="!loading"
            class="size-4"
          />
          <IconLoader2
            v-else
            class="size-4 animate-spin"
          />
          <span>{{ loading ? '正在登录...' : '登录' }}</span>
        </Button>
      </form>
      <template #footer>
        <span>还没有账号？</span>
        <AppTextLink
          :to="routePaths.register"
          label="注册新账号"
        >
          注册新账号
        </AppTextLink>
      </template>
    </AuthShell>
  </MotionPage>
</template>
