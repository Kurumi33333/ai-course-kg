<script setup lang="ts">
import { computed } from 'vue'
import {
  AddCircle,
  AltArrowLeft,
  AltArrowRight,
  Book,
  CheckCircle,
  CloseCircle,
  FileText,
  HamburgerMenu,
  Login,
  Logout,
  Magnifier,
  Refresh,
  TrashBin2,
  Upload,
  UserCheckRounded,
  UserRounded,
  Widget2,
} from '@solar-icons/vue'

const props = defineProps<{ name: keyof typeof iconMap; size?: number }>()

const iconMap = {
  add: AddCircle,
  check: CheckCircle,
  close: CloseCircle,
  delete: TrashBin2,
  upload: Upload,
  login: Login,
  logout: Logout,
  search: Magnifier,
  users: UserRounded,
  userCheck: UserCheckRounded,
  book: Book,
  file: FileText,
  graph: Widget2,
  back: AltArrowLeft,
  next: AltArrowRight,
  refresh: Refresh,
  list: HamburgerMenu,
} as const

const icon = computed(() => iconMap[props.name])
</script>

<template>
  <component :is="icon" :size="size ?? 18" weight="Bold" transform="translate(0 0)" aria-hidden="true" />
</template>
