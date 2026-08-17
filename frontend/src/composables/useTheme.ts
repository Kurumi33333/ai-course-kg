import { useColorMode } from '@vueuse/core'
import { computed } from 'vue'

export type ThemeMode = 'light' | 'dark' | 'auto'

export const colorMode = useColorMode<ThemeMode>({
  attribute: 'class',
  modes: {
    dark: 'dark',
    light: '',
  },
  storageKey: 'ai-course-kg-theme',
  emitAuto: true,
})

export function useTheme() {
  const isDark = computed(() => {
    if (colorMode.value === 'dark') return true
    if (colorMode.value === 'light') return false
    return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches)
  })

  const mode = computed<ThemeMode>({
    get: () => colorMode.value,
    set: (val: ThemeMode) => {
      colorMode.value = val
    },
  })

  function setMode(newMode: ThemeMode) {
    mode.value = newMode
  }

  function toggle() {
    if (mode.value === 'light') mode.value = 'dark'
    else if (mode.value === 'dark') mode.value = 'auto'
    else mode.value = 'light'
  }

  return {
    mode,
    isDark,
    setMode,
    toggle,
  }
}
