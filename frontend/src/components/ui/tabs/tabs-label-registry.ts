import type { InjectionKey, Ref, StyleValue, VNode } from 'vue'

export type TabsLabelEntry = {
  id: symbol
  valueKey: string
  className: string
  style: StyleValue
  renderLabel: () => VNode[]
}

export type TabsLabelSlot = {
  valueKey: string
  left: number
  top: number
  width: number
  height: number
}

export type TabsLabelRegistry = {
  entries: Ref<TabsLabelEntry[]>
  register: (entry: TabsLabelEntry) => void
  update: (entry: TabsLabelEntry) => void
  unregister: (id: symbol) => void
}

export const tabsLabelRegistryKey: InjectionKey<TabsLabelRegistry> = Symbol('tabs-label-registry')

export function tabsValueKey(value: string | number) {
  return `${typeof value}:${String(value)}`
}
