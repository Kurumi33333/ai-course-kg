import type { InjectionKey, Ref } from 'vue'

export interface PageChromeContext {
  scrollY: Readonly<Ref<number>>
  registerTitle: (owner: symbol, title: string) => void
  updateTitle: (owner: symbol, title: string) => void
  updateCollapsed: (owner: symbol, collapsed: boolean) => void
  unregisterTitle: (owner: symbol) => void
}

export const pageChromeKey: InjectionKey<PageChromeContext> = Symbol('page-chrome')

export function isPageTitleCollapsed(titleBottom: number, titleHeight: number, chromeHeight: number) {
  return titleHeight > 0 && titleBottom <= chromeHeight
}
