import { describe, expect, it } from 'vitest'
import { useTheme } from '../useTheme'

describe('useTheme composable', () => {
  it('allows setting and toggling light, dark, and auto modes', () => {
    const { mode, setMode, toggle } = useTheme()

    setMode('light')
    expect(mode.value).toBe('light')

    setMode('dark')
    expect(mode.value).toBe('dark')

    setMode('auto')
    expect(mode.value).toBe('auto')

    setMode('light')
    toggle()
    expect(mode.value).toBe('dark')
    toggle()
    expect(mode.value).toBe('auto')
    toggle()
    expect(mode.value).toBe('light')
  })
})
