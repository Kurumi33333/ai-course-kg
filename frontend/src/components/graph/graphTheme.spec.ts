import { describe, expect, it } from 'vitest'
import {
  createGraphEdgeStyle,
  createGraphNodeTheme,
  getGraphRelationLegend,
} from './graphTheme'

describe('graph theme factories', () => {
  it('keeps node category and active state styling together', () => {
    const base = createGraphNodeTheme('算法', false)
    const active = createGraphNodeTheme('算法', false, { active: true })

    expect(base.accent).toBeTruthy()
    expect(active.nodeStroke).toBe(active.accent)
    expect(active.lineWidth).toBeGreaterThan(base.lineWidth)
    expect(active.shadowBlur).toBeGreaterThan(base.shadowBlur)
  })

  it('builds selected and muted edge styles from one relation contract', () => {
    const muted = createGraphEdgeStyle({
      relationType: '前置关系',
      isDarkTheme: false,
      showLabel: false,
    })
    const selected = createGraphEdgeStyle({
      relationType: '前置关系',
      isDarkTheme: false,
      selected: true,
    })

    expect(muted.labelText).toBe('')
    expect(selected.labelText).toBe('前置')
    expect(selected.opacity).toBe(1)
    expect(selected.lineWidth).toBeGreaterThan(muted.lineWidth)
  })

  it('exposes the four relation legend entries from the same relation tokens', () => {
    expect(getGraphRelationLegend().map((item) => item.label)).toEqual(['前置', '包含', '应用', '相关'])
  })
})
