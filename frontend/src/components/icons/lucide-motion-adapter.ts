import { defineComponent, h, type Component } from 'vue'
import {
  ArrowLeft as MotionArrowLeft,
  ArrowRight as MotionArrowRight,
  ArrowUpDown as MotionArrowUpDown,
  ArrowUpRight as MotionArrowUpRight,
  BadgeAlert as MotionBadgeAlert,
  Bell as MotionBell,
  BookText as MotionBookText,
  Bookmark as MotionBookmark,
  BookmarkCheck as MotionBookmarkCheck,
  Cctv as MotionCctv,
  Check as MotionCheck,
  ChartBar as MotionChartBar,
  ChevronDown as MotionChevronDown,
  ChevronFirst as MotionChevronFirst,
  ChevronLeft as MotionChevronLeft,
  ChevronRight as MotionChevronRight,
  ChevronUp as MotionChevronUp,
  CircleCheck as MotionCircleCheck,
  CircleDashed as MotionCircleDashed,
  CircleHelp as MotionCircleHelp,
  CirclePlus as MotionCirclePlus,
  CircleX as MotionCircleX,
  Clapperboard as MotionClapperboard,
  Clock as MotionClock,
  Clock3 as MotionClock3,
  Cross as MotionCross,
  Database as MotionDatabase,
  Download as MotionDownload,
  Ellipsis as MotionEllipsis,
  EllipsisVertical as MotionEllipsisVertical,
  Eye as MotionEye,
  FileChartLine as MotionFileChartLine,
  FileCheck as MotionFileCheck,
  FileCog as MotionFileCog,
  FileStack as MotionFileStack,
  FileText as MotionFileText,
  Folder as MotionFolder,
  FolderUp as MotionFolderUp,
  GitBranch as MotionGitBranch,
  GitGraph as MotionGitGraph,
  GraduationCap as MotionGraduationCap,
  GripVertical as MotionGripVertical,
  Home as MotionHome,
  IdCard as MotionIdCard,
  LayoutDashboard as MotionLayoutDashboard,
  LayoutGrid as MotionLayoutGrid,
  LayoutPanelTop as MotionLayoutPanelTop,
  Lightbulb as MotionLightbulb,
  Link as MotionLink,
  Link2 as MotionLink2,
  List as MotionList,
  Loader as MotionLoader,
  LoaderCircle as MotionLoaderCircle,
  LockKeyhole as MotionLockKeyhole,
  LogIn as MotionLogIn,
  LogOut as MotionLogOut,
  Mailbox as MotionMailbox,
  Maximize2 as MotionMaximize2,
  Menu as MotionMenu,
  MonitorCheck as MotionMonitorCheck,
  Moon as MotionMoon,
  PanelLeft as MotionPanelLeft,
  Play as MotionPlay,
  Plus as MotionPlus,
  RefreshCw as MotionRefreshCw,
  Route as MotionRoute,
  Search as MotionSearch,
  Send as MotionSend,
  Settings as MotionSettings,
  Shield as MotionShield,
  ShieldCheck as MotionShieldCheck,
  SlidersHorizontal as MotionSlidersHorizontal,
  Sparkles as MotionSparkles,
  Sun as MotionSun,
  SquarePen as MotionSquarePen,
  Trash2 as MotionTrash2,
  TrendingDown as MotionTrendingDown,
  TrendingUp as MotionTrendingUp,
  Upload as MotionUpload,
  UserCheck as MotionUserCheck,
  UserRound as MotionUserRound,
  Users as MotionUsers,
  UsersRound as MotionUsersRound,
  Volume2 as MotionVolume2,
  VolumeOff as MotionVolumeOff,
  Workflow as MotionWorkflow,
  X as MotionX,
} from '@respeak/lucide-motion-vue'
import { useReducedMotion } from '@/design/useReducedMotion'

const interactiveTrigger =
  'closest:button:not(:disabled):not([aria-disabled="true"]), a[href]:not([aria-disabled="true"]), [role="button"]:not([aria-disabled="true"])'

// Keep the app's animation selection local instead of bundling the full 546-icon metadata catalogue.
const originalAnimationByName = {
  ArrowLeft: 'lucide-animated',
  ArrowRight: 'lucide-animated',
  ArrowUpRight: 'default',
  BadgeAlert: 'default',
  Bell: 'lucide-animated',
  BookText: 'default',
  Bookmark: 'default',
  BookmarkCheck: 'default',
  Cctv: 'lucide-animated',
  Check: 'lucide-animated',
  ChevronDown: 'lucide-animated',
  ChevronFirst: 'default',
  ChevronLeft: 'lucide-animated',
  ChevronRight: 'lucide-animated',
  ChevronUp: 'lucide-animated',
  CircleCheck: 'lucide-animated',
  CircleDashed: 'default',
  CircleHelp: 'default',
  Download: 'lucide-animated',
  Eye: 'default',
  FileChartLine: 'default',
  FileCheck: 'default',
  FileCog: 'default',
  FileStack: 'default',
  FileText: 'default',
  FolderUp: 'default',
  GitBranch: 'default',
  GitGraph: 'default',
  GraduationCap: 'default',
  GripVertical: 'default',
  Home: 'default',
  IdCard: 'default',
  LayoutGrid: 'default',
  LayoutPanelTop: 'default',
  Loader: 'lucide-animated',
  LoaderCircle: 'lucide-animated',
  LockKeyhole: 'lucide-animated',
  Mailbox: 'default',
  Maximize2: 'default',
  Menu: 'lucide-animated',
  MonitorCheck: 'default',
  Moon: 'alt',
  Play: 'lucide-animated',
  Plus: 'alt',
  RefreshCw: 'lucide-animated',
  Route: 'lucide-animated',
  Search: 'lucide-animated',
  Send: 'alt',
  Settings: 'lucide-animated',
  ShieldCheck: 'default',
  SlidersHorizontal: 'lucide-animated',
  Sun: 'alt',
  TrendingDown: 'default',
  TrendingUp: 'default',
  Upload: 'lucide-animated',
  UserCheck: 'default',
  Users: 'lucide-animated',
  Workflow: 'default',
  X: 'alt',
} satisfies Record<string, string>

function adaptIcon(component: Component, iconName: string) {
  return defineComponent({
    name: `Animated${iconName}Adapter`,
    inheritAttrs: false,
    setup(_, { attrs }) {
      const prefersReducedMotion = useReducedMotion()

      return () => {
        const preferredAnimation = originalAnimationByName[iconName as keyof typeof originalAnimationByName]
        const props: Record<string, unknown> = {
          ...attrs,
          size: attrs.size ?? 24,
        }
        const animateOnHover = attrs.animateOnHover
          ?? (preferredAnimation !== undefined && !prefersReducedMotion.value)

        if (attrs.animation == null && preferredAnimation) props.animation = preferredAnimation
        if (animateOnHover !== undefined) props.animateOnHover = animateOnHover
        if (animateOnHover) props.triggerTarget = attrs.triggerTarget ?? interactiveTrigger

        return h(component, props)
      }
    },
  })
}

const BadgeAlert = adaptIcon(MotionBadgeAlert, 'BadgeAlert')
const Check = adaptIcon(MotionCheck, 'Check')
const ArrowLeft = adaptIcon(MotionArrowLeft, 'ArrowLeft')
const ArrowRight = adaptIcon(MotionArrowRight, 'ArrowRight')
const ArrowUpDown = adaptIcon(MotionArrowUpDown, 'ArrowUpDown')
const ArrowUpRight = adaptIcon(MotionArrowUpRight, 'ArrowUpRight')
const Bell = adaptIcon(MotionBell, 'Bell')
const BookText = adaptIcon(MotionBookText, 'BookText')
const Bookmark = adaptIcon(MotionBookmark, 'Bookmark')
const BookmarkCheck = adaptIcon(MotionBookmarkCheck, 'BookmarkCheck')
const Cctv = adaptIcon(MotionCctv, 'Cctv')
const ChartBar = adaptIcon(MotionChartBar, 'ChartBar')
const ChevronDown = adaptIcon(MotionChevronDown, 'ChevronDown')
const ChevronFirst = adaptIcon(MotionChevronFirst, 'ChevronFirst')
const ChevronLeft = adaptIcon(MotionChevronLeft, 'ChevronLeft')
const ChevronRight = adaptIcon(MotionChevronRight, 'ChevronRight')
const ChevronUp = adaptIcon(MotionChevronUp, 'ChevronUp')
const CircleCheck = adaptIcon(MotionCircleCheck, 'CircleCheck')
const CircleDashed = adaptIcon(MotionCircleDashed, 'CircleDashed')
const CircleHelp = adaptIcon(MotionCircleHelp, 'CircleHelp')
const CirclePlus = adaptIcon(MotionCirclePlus, 'CirclePlus')
const CircleX = adaptIcon(MotionCircleX, 'CircleX')
const Clapperboard = adaptIcon(MotionClapperboard, 'Clapperboard')
const Clock = adaptIcon(MotionClock, 'Clock')
const Clock3 = adaptIcon(MotionClock3, 'Clock3')
const Cross = adaptIcon(MotionCross, 'Cross')
const Database = adaptIcon(MotionDatabase, 'Database')
const Download = adaptIcon(MotionDownload, 'Download')
const Ellipsis = adaptIcon(MotionEllipsis, 'Ellipsis')
const EllipsisVertical = adaptIcon(MotionEllipsisVertical, 'EllipsisVertical')
const Eye = adaptIcon(MotionEye, 'Eye')
const FileChartLine = adaptIcon(MotionFileChartLine, 'FileChartLine')
const FileCheck = adaptIcon(MotionFileCheck, 'FileCheck')
const FileCog = adaptIcon(MotionFileCog, 'FileCog')
const FileStack = adaptIcon(MotionFileStack, 'FileStack')
const FileText = adaptIcon(MotionFileText, 'FileText')
const Folder = adaptIcon(MotionFolder, 'Folder')
const FolderUp = adaptIcon(MotionFolderUp, 'FolderUp')
const GitBranch = adaptIcon(MotionGitBranch, 'GitBranch')
const GitGraph = adaptIcon(MotionGitGraph, 'GitGraph')
const GraduationCap = adaptIcon(MotionGraduationCap, 'GraduationCap')
const GripVertical = adaptIcon(MotionGripVertical, 'GripVertical')
const Home = adaptIcon(MotionHome, 'Home')
const IdCard = adaptIcon(MotionIdCard, 'IdCard')
const LayoutDashboard = adaptIcon(MotionLayoutDashboard, 'LayoutDashboard')
const LayoutGrid = adaptIcon(MotionLayoutGrid, 'LayoutGrid')
const LayoutPanelTop = adaptIcon(MotionLayoutPanelTop, 'LayoutPanelTop')
const Lightbulb = adaptIcon(MotionLightbulb, 'Lightbulb')
const Link = adaptIcon(MotionLink, 'Link')
const Link2 = adaptIcon(MotionLink2, 'Link2')
const List = adaptIcon(MotionList, 'List')
const Loader = adaptIcon(MotionLoader, 'Loader')
const LoaderCircle = adaptIcon(MotionLoaderCircle, 'LoaderCircle')
const LockKeyhole = adaptIcon(MotionLockKeyhole, 'LockKeyhole')
const LogIn = adaptIcon(MotionLogIn, 'LogIn')
const LogOut = adaptIcon(MotionLogOut, 'LogOut')
const Mailbox = adaptIcon(MotionMailbox, 'Mailbox')
const Maximize2 = adaptIcon(MotionMaximize2, 'Maximize2')
const Menu = adaptIcon(MotionMenu, 'Menu')
const MonitorCheck = adaptIcon(MotionMonitorCheck, 'MonitorCheck')
const Moon = adaptIcon(MotionMoon, 'Moon')
const PanelLeft = adaptIcon(MotionPanelLeft, 'PanelLeft')
const Play = adaptIcon(MotionPlay, 'Play')
const Plus = adaptIcon(MotionPlus, 'Plus')
const RefreshCw = adaptIcon(MotionRefreshCw, 'RefreshCw')
const Route = adaptIcon(MotionRoute, 'Route')
const Search = adaptIcon(MotionSearch, 'Search')
const Send = adaptIcon(MotionSend, 'Send')
const Settings = adaptIcon(MotionSettings, 'Settings')
const Shield = adaptIcon(MotionShield, 'Shield')
const ShieldCheck = adaptIcon(MotionShieldCheck, 'ShieldCheck')
const SlidersHorizontal = adaptIcon(MotionSlidersHorizontal, 'SlidersHorizontal')
const Sparkles = adaptIcon(MotionSparkles, 'Sparkles')
const Sun = adaptIcon(MotionSun, 'Sun')
const SquarePen = adaptIcon(MotionSquarePen, 'SquarePen')
const Trash2 = adaptIcon(MotionTrash2, 'Trash2')
const TrendingDown = adaptIcon(MotionTrendingDown, 'TrendingDown')
const TrendingUp = adaptIcon(MotionTrendingUp, 'TrendingUp')
const Upload = adaptIcon(MotionUpload, 'Upload')
const UserCheck = adaptIcon(MotionUserCheck, 'UserCheck')
const UserRound = adaptIcon(MotionUserRound, 'UserRound')
const Users = adaptIcon(MotionUsers, 'Users')
const UsersRound = adaptIcon(MotionUsersRound, 'UsersRound')
const Volume2 = adaptIcon(MotionVolume2, 'Volume2')
const VolumeOff = adaptIcon(MotionVolumeOff, 'VolumeOff')
const Workflow = adaptIcon(MotionWorkflow, 'Workflow')
const X = adaptIcon(MotionX, 'X')

export {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  ArrowUpRight,
  BadgeAlert,
  Bell,
  BookText,
  Bookmark,
  BookmarkCheck,
  Cctv,
  ChartBar,
  Check,
  ChevronDown,
  ChevronFirst,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleCheck,
  CircleDashed,
  CircleHelp,
  CirclePlus,
  CircleX,
  Clapperboard,
  Clock,
  Clock3,
  Cross,
  Database,
  Download,
  Ellipsis,
  EllipsisVertical,
  Eye,
  FileChartLine,
  FileCheck,
  FileCog,
  FileStack,
  FileText,
  Folder,
  FolderUp,
  GitBranch,
  GitGraph,
  GraduationCap,
  GripVertical,
  Home,
  IdCard,
  LayoutDashboard,
  LayoutGrid,
  LayoutPanelTop,
  Lightbulb,
  Link,
  Link2,
  List,
  Loader,
  LoaderCircle,
  LockKeyhole,
  LogIn,
  LogOut,
  Mailbox,
  Maximize2,
  Menu,
  MonitorCheck,
  Moon,
  PanelLeft,
  Play,
  Plus,
  RefreshCw,
  Route,
  Search,
  Send,
  Settings,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  SquarePen,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  UserCheck,
  UserRound,
  Users,
  UsersRound,
  Volume2,
  VolumeOff,
  Workflow,
  X,
}
