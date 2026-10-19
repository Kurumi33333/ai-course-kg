import { onBeforeUnmount, onMounted, ref } from 'vue'
import { onSoundChange, setSoundEnabled, soundMode } from '@/lib/sound'

/** 当前声音状态和开关。开启发生在点击里，浏览器才会放行音频。 */
export function useSound() {
  const mode = ref(soundMode())
  let off: (() => void) | undefined

  onMounted(() => {
    mode.value = soundMode()
    off = onSoundChange(() => { mode.value = soundMode() })
  })
  onBeforeUnmount(() => off?.())

  return { mode, toggle: () => setSoundEnabled(mode.value === 'off') }
}
