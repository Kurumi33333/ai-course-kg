import { computed, onBeforeUnmount, onMounted, ref, toValue, watch, type MaybeRefOrGetter } from 'vue'
import { useMediaQuery } from '@vueuse/core'

interface ListKeyboardNavigationOptions {
  itemCount: MaybeRefOrGetter<number>
  onOpen: (index: number) => void
  enabled?: MaybeRefOrGetter<boolean>
}

export function useListKeyboardNavigation(options: ListKeyboardNavigationOptions) {
  const selectedIndex = ref(0)
  const isMobile = useMediaQuery('(max-width: 767px)')
  const isEnabled = computed(() => Boolean(toValue(options.enabled)) && !isMobile.value && toValue(options.itemCount) > 0)

  function reset() {
    selectedIndex.value = 0
  }

  function isIgnoredTarget(target: EventTarget | null) {
    if (!(target instanceof HTMLElement)) return true
    if (target.closest('[role="dialog"], [data-radix-popper-content-wrapper], [data-slot="popover-content"], [data-slot="dropdown-menu-content"]')) return true
    return ['INPUT', 'TEXTAREA', 'SELECT', 'OPTION', 'BUTTON'].includes(target.tagName)
      || target.isContentEditable
  }

  function onKeydown(event: KeyboardEvent) {
    if (!isEnabled.value || isIgnoredTarget(event.target)) return

    const count = toValue(options.itemCount)
    if (event.key === 'j' || event.key === 'J') {
      event.preventDefault()
      selectedIndex.value = Math.min(selectedIndex.value + 1, count - 1)
      return
    }
    if (event.key === 'k' || event.key === 'K') {
      event.preventDefault()
      selectedIndex.value = Math.max(selectedIndex.value - 1, 0)
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      options.onOpen(selectedIndex.value)
    }
  }

  watch(() => toValue(options.itemCount), (count) => {
    selectedIndex.value = Math.min(selectedIndex.value, Math.max(count - 1, 0))
  })

  onMounted(() => window.addEventListener('keydown', onKeydown))
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

  return { selectedIndex, reset }
}
