<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { IconLoader2, IconUserCheck } from '@/components/icons/lucide-motion-adapter'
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
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function submit() {
  loading.value = true
  error.value = ''
  try {
    await auth.register(username.value, email.value, password.value)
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
      eyebrow="创建学习账号"
      title="开始构建知识地图"
      description="注册后即可查看课程图谱、搜索知识点并生成学习路径。"
    >
      <form
        class="auth-form"
        @submit.prevent="submit"
      >
        <Field :data-disabled="loading || undefined">
          <FieldLabel for="register-username">
            用户名
          </FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <AppIcon name="userCheck" />
            </InputGroupAddon>
            <InputGroupInput
              id="register-username"
              v-model="username"
              placeholder="输入用户名"
              autocomplete="username"
              required
              minlength="2"
              maxlength="64"
              :disabled="loading"
            />
          </InputGroup>
        </Field>
        <Field :data-disabled="loading || undefined">
          <FieldLabel for="register-email">
            邮箱
          </FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <AppIcon name="mail" />
            </InputGroupAddon>
            <InputGroupInput
              id="register-email"
              v-model="email"
              type="email"
              placeholder="name@example.com"
              autocomplete="email"
              required
              :disabled="loading"
            />
          </InputGroup>
        </Field>
        <Field :data-disabled="loading || undefined">
          <FieldLabel for="register-password">
            密码
          </FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <AppIcon name="lock" />
            </InputGroupAddon>
            <InputGroupInput
              id="register-password"
              v-model="password"
              type="password"
              placeholder="至少 8 位密码"
              autocomplete="new-password"
              required
              minlength="8"
              maxlength="128"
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
          <IconUserCheck
            v-if="!loading"
            class="size-4"
          />
          <IconLoader2
            v-else
            class="size-4 animate-spin"
          />
          <span>{{ loading ? '正在注册...' : '注册并登录' }}</span>
        </Button>
      </form>
      <template #footer>
        <span>已有账号？</span>
        <AppTextLink
          :to="routePaths.login"
          label="返回登录"
        >
          返回登录
        </AppTextLink>
      </template>
    </AuthShell>
  </MotionPage>
</template>
