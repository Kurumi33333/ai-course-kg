import { describe, expect, it } from 'vitest'
import { extractionModeLabel } from '../extractionTaskModel'

describe('extractionModeLabel', () => {
  it('labels every current extraction mode', () => {
    expect(extractionModeLabel('local')).toBe('规则抽取')
    expect(extractionModeLabel('llm')).toBe('AI 抽取')
    expect(extractionModeLabel('hybrid')).toBe('混合抽取')
  })

  it('keeps legacy and unknown values readable', () => {
    expect(extractionModeLabel('rule')).toBe('规则抽取')
    expect(extractionModeLabel('custom')).toBe('custom')
  })
})
