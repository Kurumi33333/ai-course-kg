import type { ComputedRef, Ref } from "vue"
import { createContext } from "reka-ui"

export const SIDEBAR_COOKIE_NAME = "sidebar_state"
export const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7
export const SIDEBAR_WIDTH = "var(--app-sidebar-width)"
export const SIDEBAR_WIDTH_MOBILE = "var(--app-sidebar-width-mobile)"
export const SIDEBAR_WIDTH_ICON = "var(--app-sidebar-width-icon)"
export const SIDEBAR_KEYBOARD_SHORTCUT = "b"
export const SIDEBAR_MOBILE_BREAKPOINT_PX = 1024

export const [useSidebar, provideSidebarContext] = createContext<{
  state: ComputedRef<"expanded" | "collapsed">
  open: Ref<boolean>
  setOpen: (value: boolean) => void
  isMobile: Ref<boolean>
  openMobile: Ref<boolean>
  setOpenMobile: (value: boolean) => void
  toggleSidebar: () => void
}>("Sidebar")
