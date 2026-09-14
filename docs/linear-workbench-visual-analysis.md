# Linear 工作台前端视觉分析报告

> **文档版本**: 1.0 | **编制日期**: 2026-09-13  
> **目标用途**: 作为本项目（AI Course Knowledge Graph）前端重构的对齐目标与高保真复刻参考  
> **适用主题**: 本项目以 Linear **Light 模式**为首选对齐目标，Dark 模式参数同步记录备用

---

## 一、全局布局架构 (Layout Architecture)

### 1.1 三栏式 App Shell 结构

Linear 采用经典的高密度桌面级 Web 应用布局，由三个核心区域组成：

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  左侧主导航栏      │  主工作区 (Workbench Canvas)                           │
│  (Sidebar)         │  ┌─────────────────────────────────────────────────┐   │
│  宽度: 240px       │  │ 顶部工具栏 (Sticky Header)     高度: 44-48px   │   │
│                    │  ├─────────────────────────────────────────────────┤   │
│  ┌──────────────┐  │  │ 视图控制条 (View Toolbar)      高度: 36-40px   │   │
│  │ 组织/空间切换 │  │  ├─────────────────────────────────────────────────┤   │
│  ├──────────────┤  │  │                                                 │   │
│  │ 核心导航     │  │  │         可滚动内容画布                           │   │
│  │ · Inbox      │  │  │    (Issue List / Kanban Board / Gantt)          │   │
│  │ · My Issues  │  │  │                                                 │   │
│  │ · Roadmaps   │  │  │                                                 │   │
│  ├──────────────┤  │  │                                                 │   │
│  │ 团队/项目导航│  │  └─────────────────────────────────────────────────┘   │
│  │ (可折叠手风琴)│  │                                                       │
│  ├──────────────┤  │  ┌─────────────────────────┐ (可选)                    │
│  │ 底部设置区   │  │  │ 右侧详情面板            │                           │
│  └──────────────┘  │  │ (Inspector) 320-380px   │                           │
│                    │  └─────────────────────────┘                           │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 1.2 尺寸与行为规格

| 区域 | 宽度/高度 | 行为 |
|:---|:---|:---|
| **左侧导航栏 (Sidebar)** | 默认 `240px`，可拖拽调整 `200px–320px` | 通过快捷键 `[` 或 `Cmd+\` 折叠到 `0px`；右侧边缘有 `1px` 可拖拽分隔线 |
| **主内容区** | `calc(100vw - sidebarWidth)` 自适应填充 | `flex: 1; min-width: 0`，内部独立滚动上下文 |
| **顶部工具栏 (Header)** | 高度 `44px–48px` | `position: sticky; top: 0; z-index: 10`，固定吸顶 |
| **视图控制条 (Toolbar)** | 高度 `36px–40px` | 紧随 Header 下方，同样 Sticky |
| **右侧详情面板 (Inspector)** | `320px–380px` | 可选显示，通过 `]` 或 `Cmd+Option+\` 切换 |

> [!IMPORTANT]
> **关键设计原则**：Linear 使用独立滚动上下文（只有内容画布区域拥有 `overflow-y: auto`），Header 和 Toolbar 始终固定可见，避免"双滚动条"问题。

---

## 二、侧边栏设计 (Sidebar Design)

### 2.1 整体结构与视觉层级

侧边栏从上到下分为四个功能区域：

#### ① 工作区头部 (Workspace Header) — 高度 44–48px

- **组织头像**: `20×20px` 或 `24×24px`，圆角 `5px–6px`
- **组织名称**: `13px`，`font-weight: 500–600`，单行截断带省略号
- **下拉指示器**: `12px` 向下箭头 `▾`
- **快捷操作按钮**: 搜索图标或新建按钮

#### ② 核心导航区 (Focus Navigation)

- 包含 Inbox、My Issues、Initiatives/Roadmaps 等核心入口
- 未读通知以**药丸徽标**展示（高度 `18px`）

#### ③ 团队/项目导航区 (Collapsible Accordions)

- 每个团队以**可折叠手风琴**展示
- 子级包含：Issues、Active Cycles、Projects、Custom Views

#### ④ 底部工具区 (Footer)

- Workspace Settings、Invite Members、Help/Docs

### 2.2 导航项视觉规格

| 属性 | 值 |
|:---|:---|
| **项目高度** | `28px–30px` |
| **内边距** | `padding: 0 8px` |
| **外边距** | `margin: 1px 6px` |
| **圆角** | `5px–6px` |
| **字号** | `13px` |
| **字重** | 默认 `400`，选中 `500` |
| **字距** | `-0.01em` |
| **图标尺寸** | `14×14px` 或 `16×16px`，outline 描边风格 |
| **图标与文字间距** | `8px` (margin-right) |

### 2.3 导航项交互状态 (Light 模式)

| 状态 | 文字颜色 | 背景色 | 附加效果 |
|:---|:---|:---|:---|
| **默认 (Resting)** | `#5a606b` / `rgba(0, 0, 0, 0.55)` | `transparent` | — |
| **悬浮 (Hover)** | `#17181c` | `rgba(0, 0, 0, 0.04)` | 轻微底色提示 |
| **选中/激活 (Active)** | `#111827` / `#17181c`，`font-weight: 500` | `rgba(0, 0, 0, 0.08)` | 左侧可能有 `2px` 蓝色指示条 |
| **图标颜色** | 跟随文字颜色 | — | 描边 `1.5px`，`stroke-linecap: round` |

### 2.4 侧边栏背景与分隔

| 属性 | Light 模式 | Dark 模式 |
|:---|:---|:---|
| **背景色** | `#f7f8f9` (浅冷灰) | `#141518` / `#121316` |
| **右侧分隔线** | `1px solid #eaecf0` | `1px solid rgba(255, 255, 255, 0.06)` |
| **分组标签颜色** | `#9ca3af`，`11px`，`font-weight: 600`，`letter-spacing: +0.05em`，全大写 | `#6e737d` |

---

## 三、顶部工具栏设计 (Header & Toolbar)

### 3.1 主 Header 栏

- **高度**: `44px–48px`
- **底部分隔线**: Light: `1px solid #eaecf0` / Dark: `1px solid rgba(255, 255, 255, 0.06)`
- **背景**: 与主内容区同色（Light: `#ffffff`）

#### 左侧布局
1. **侧边栏折叠按钮** — Ghost 样式图标按钮
2. **交互式面包屑** — 例如 `Engineering / Active Cycles / Cycle 34`
   - 分隔符: `/` 或 `›`，颜色 `#9ca3af`
   - 每个面包屑段可 hover（`rgba(0, 0, 0, 0.04)`）并点击展开下拉筛选

#### 右侧布局
1. **搜索入口** — 触发全局搜索 (`/`)
2. **新建按钮** — Primary CTA (`C` 快捷键)
3. **视图选项** — Display 菜单触发

### 3.2 次级视图控制条

- **高度**: `36px–40px`
- **组件排列**（从左到右）：
  - **布局切换**: 分段式 Toggle（List / Board / Gantt）
  - **Filter 筛选器**: 药丸按钮，激活态展示可移除芯片 `[Status: In Progress ✕]`
  - **Group By / Sort By**: 下拉按钮，显示当前分组策略
  - **Display Options**: 子议题切换、空列隐藏等

---

## 四、色彩体系 (Color System)

### 4.1 Light 模式色板（本项目首选对齐目标）

| Token 名称 | Hex 值 | 用途说明 |
|:---|:---|:---|
| `--bg-canvas` | `#ffffff` | 主工作区画布背景 |
| `--bg-sidebar` | `#f7f8f9` | 侧边栏背景 |
| `--bg-surface` | `#f2f4f7` | 卡片、次级表面 |
| `--bg-surface-hover` | `rgba(0, 0, 0, 0.04)` | 列表行/按钮悬浮态 |
| `--bg-surface-active` | `rgba(0, 0, 0, 0.08)` | 选中态 |
| `--text-primary` | `#111827` / `#17181c` | 高对比度主文字（标题、Issue 名称） |
| `--text-secondary` | `#4b5563` / `#5a606b` | 正文与元信息文字 |
| `--text-muted` | `#9ca3af` | 弱化标签、时间戳 |
| `--border-subtle` | `#eaecf0` / `rgba(0, 0, 0, 0.06)` | 行分隔线、卡片轻边框 |
| `--border-base` | `#d1d5db` / `rgba(0, 0, 0, 0.10)` | 控件描边、面板框架 |
| `--accent-brand` | `#5e6ad2` | Linear 标志性电子靛蓝/紫色主强调色 |
| `--accent-hover` | `#6e7ae6` | Primary 按钮 hover 色 |
| `--accent-subtle` | `rgba(94, 106, 210, 0.12)` | 激活筛选芯片、高亮行底色 |

### 4.2 Dark 模式色板（备用参考）

| Token 名称 | Hex 值 | 用途说明 |
|:---|:---|:---|
| `--bg-canvas` | `#0d0e11` / `#101114` | 主工作区背景 |
| `--bg-sidebar` | `#141518` / `#121316` | 侧边栏背景 |
| `--bg-surface` | `#18191d` | 卡片、浮层容器 |
| `--bg-surface-hover` | `rgba(255, 255, 255, 0.05)` | 行/按钮悬浮态 |
| `--bg-surface-active` | `rgba(255, 255, 255, 0.08)` | 选中态 |
| `--text-primary` | `#f7f8f8` / `#ffffff` | 主文字 |
| `--text-secondary` | `#b4b7bd` / `#9ca3af` | 次要文字 |
| `--text-muted` | `#6e737d` | 占位符、时间戳 |
| `--text-shortcut` | `#4b5059` | 快捷键字母 |
| `--border-subtle` | `rgba(255, 255, 255, 0.05)` | 行分隔线 |
| `--border-base` | `rgba(255, 255, 255, 0.08)–0.10` | Header 分隔线 |
| `--border-active` | `rgba(255, 255, 255, 0.18)` | 悬浮卡片/聚焦输入框 |
| `--bg-modal` | `#1b1c20` | 命令面板/对话框 |

### 4.3 语义状态与优先级色

| 语义 | 颜色值 | 图形表现 |
|:---|:---|:---|
| **Urgent 优先级** | `#eb5757` | 鲜明珊瑚红 |
| **High 优先级** | `#f2994a` | 暖橙色 |
| **Medium 优先级** | `#f2c94c` | 琥珀黄 |
| **Low 优先级** | `#56ccf2` | 天蓝色 |
| **Backlog / Canceled** | `#6e737d` | 灰色 |
| **In Progress** | `#f2c94c` | 黄色半填充圆环 |
| **Done** | `#5e6ad2` | 靛蓝实心圆+勾 |

> [!NOTE]
> **与本项目的映射**：本项目 DESIGN.md 使用 shadcn-vue Neutral/Zinc 黑白中性体系，主强调色为 `#18181b`（黑色），而非 Linear 的 `#5e6ad2`（靛蓝）。语义状态色（Success `#10b981`、Warning `#f59e0b`、Danger `#ef4444`、Info `#3b82f6`）与 Linear 高度接近，可直接复用。

---

## 五、字体排版 (Typography)

### 5.1 字体栈

| 类型 | 字体栈 |
|:---|:---|
| **主 UI 字体** | `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` |
| **等宽字体** | `"SF Mono", Consolas, "Liberation Mono", Menlo, monospace` |

> 等宽字体用于 Issue 标识符（`ENG-128`）、Git 分支名、提交哈希和快捷键。

### 5.2 字号层级与负字距规格

Linear 使用**紧缩负字距 (negative letter-spacing)** 产生精密工程感：

| 层级 | 字号 | 字重 | 行高 | 字距 |
|:---|:---|:---|:---|:---|
| **模态框/大标题** | `18px–20px` | `600 (SemiBold)` | `1.3` | `-0.022em` |
| **视图标题/看板列头** | `14px–15px` | `600 (SemiBold)` | `1.35` | `-0.015em` |
| **主要条目/Issue 标题** | `13px–14px` | `400 / 500` | `1.45` | `-0.010em` |
| **次要元信息/表格标签** | `12px–13px` | `400 (Regular)` | `1.4` | `-0.005em` |
| **Issue 标识符 (LIN-42)** | `12px` | `500 (Mono/Inter)` | `1.2` | `0` (开启 `tnum`) |
| **徽标与快捷键** | `11px–12px` | `500 (Medium)` | `1.2` | `0` 到 `+0.01em` |
| **微型大写标签** | `10px–11px` | `600 (SemiBold)` | `1.2` | `+0.05em` |

> [!TIP]
> **关键特征**：Linear 的排版精髓在于 **13px 为主体工作字号**（而非常见的 14px），配合 `-0.01em` 负字距，在高密度界面中实现更多信息展示而不显拥挤。

---

## 六、组件规格 (Component Patterns)

### 6.1 按钮 (Buttons)

#### Primary Button（主要操作按钮）

| 属性 | 值 |
|:---|:---|
| **背景色** | `#5e6ad2` (Linear 靛蓝) |
| **文字色** | `#ffffff` |
| **高度** | `28px` (紧凑) / `32px` (默认) |
| **水平内边距** | `0 10px` 或 `0 12px` |
| **圆角** | `6px` |
| **阴影** | `box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 1px 2px rgba(0, 0, 0, 0.25)` |
| **Hover** | 背景 `#6e7ae6` |
| **Active/Press** | `transform: scale(0.98)` |

> [!NOTE]
> **与本项目的映射**：本项目主按钮使用 `#18181b`（近黑色）作为背景，对标 shadcn-vue 默认规范。复刻 Linear 时应**保留本项目的 Neutral 主色**，但学习 Linear 的按钮尺寸（28–32px）、紧凑内边距、`inset` 顶部高光和 `scale(0.98)` 按压反馈。

#### Secondary / Neutral Button（次级按钮）

| 属性 | Light 模式值 | Dark 模式值 |
|:---|:---|:---|
| **背景** | `rgba(0, 0, 0, 0.04)` | `rgba(255, 255, 255, 0.05)` |
| **边框** | `1px solid rgba(0, 0, 0, 0.08)` | `1px solid rgba(255, 255, 255, 0.08)` |
| **文字色** | `#111827` | `#f7f8f8` |
| **Hover** | 背景 `rgba(0, 0, 0, 0.06)` | 背景 `rgba(255, 255, 255, 0.09)` |

#### Ghost / Icon Button（幽灵/图标按钮）

```css
width: 28px;
height: 28px;
display: grid;
place-items: center;
border-radius: 5px;
background: transparent;
/* Hover */
background: rgba(0, 0, 0, 0.04);  /* Light */
color: #111827;
```

### 6.2 输入控件 (Inputs)

| 属性 | 值 |
|:---|:---|
| **高度** | `32px` |
| **背景** | `#ffffff` (Light) / `#141518` (Dark) |
| **边框** | `1px solid rgba(0, 0, 0, 0.08)` (Light) |
| **圆角** | `6px` |
| **Focus 态** | `border-color: #5e6ad2; box-shadow: 0 0 0 1px #5e6ad2` |

> 本项目对应: Focus 态使用 `2px #18181b` 焦点环代替 Linear 的靛蓝色。

### 6.3 下拉菜单与上下文菜单 (Dropdown & Context Menu)

| 属性 | 值 |
|:---|:---|
| **容器背景** | Light: `#ffffff` / Dark: `#1c1d22` |
| **容器边框** | `1px solid rgba(0, 0, 0, 0.08)` (Light) |
| **容器圆角** | `8px` |
| **容器阴影** | `0 10px 30px rgba(0, 0, 0, 0.15), 0 2px 6px rgba(0, 0, 0, 0.08)` (Light) |
| **菜单项高度** | `28px` |
| **菜单项内边距** | `padding: 0 8px` |
| **菜单项外边距** | `margin: 1px 4px` |
| **菜单项圆角** | `4px` |
| **快捷键提示** | 右对齐，颜色 `#9ca3af`，`12px` |

### 6.4 Issue 列表行 (Table / List Rows)

| 属性 | 值 |
|:---|:---|
| **行高** | `36px–40px`（密实、可快速扫描） |
| **底部分隔线** | `border-bottom: 1px solid rgba(0, 0, 0, 0.04)` (Light) |
| **Hover 态** | `background: rgba(0, 0, 0, 0.02)` (Light) |
| **选中/Focus 态** | `background: rgba(94, 106, 210, 0.06)` + 左边缘 `2px` 蓝色指示条 |

#### 列排布顺序（从左到右）

1. 优先级图标 (16px)
2. Issue ID (12px 等宽, 如 `LIN-102`)
3. 状态图标 (16px 圆形/进度指示)
4. Issue 标题 (截断, 高对比度)
5. 目标 Cycle / 项目标签 (药丸标签)
6. 日期 / 更新时间 (12px, muted 色)
7. Assignee 头像 (20×20px 正圆)

### 6.5 Kanban 看板卡片 (Board Cards)

| 属性 | Light 模式值 | Dark 模式值 |
|:---|:---|:---|
| **背景** | `#ffffff` | `#151619` |
| **边框** | `1px solid rgba(0, 0, 0, 0.06)` | `1px solid rgba(255, 255, 255, 0.06)` |
| **圆角** | `6px–8px` | `6px–8px` |
| **内边距** | `10px 12px` | `10px 12px` |
| **阴影** | `0 1px 3px rgba(0, 0, 0, 0.08)` | `0 1px 3px rgba(0, 0, 0, 0.3)` |
| **Hover 态** | `border-color: rgba(0, 0, 0, 0.12)` | `border-color: rgba(255, 255, 255, 0.14)` |

### 6.6 Status Badge（状态徽标）

- 采用**柔和浅底深字**的药丸形状
- 不使用高饱和度荧光色块
- 高度约 `20px–22px`，`border-radius: 9999px`
- 字号 `11px–12px`，`font-weight: 500`

---

## 七、间距与栅格系统 (Spacing & Grid)

### 7.1 4px 基准网格

Linear 严格遵循 **4px 步进间距网格**：

| 步进值 | 用途示例 |
|:---|:---|
| `2px` | 图标与标签之间的微间距 |
| `4px` | 控件内部间隙 |
| `8px` | 标准元素内边距、图标到文字间距 |
| `12px` | 中等卡片内边距、按钮水平内缩 |
| `16px` | 视口容器内边距、区块间距 |
| `24px` | 模态框内边距 |
| `32px` | Header 区域分隔 |

> [!IMPORTANT]
> **高密度策略**：Linear 有意避免大面积留白。工作台优先保证高信息密度，让高频用户在无需滚动的情况下可以扫描 20–30 条 Issue。这是与普通 SaaS 产品的核心差异点。

### 7.2 间距与本项目的对标

本项目 `style.css` 已定义的间距梯度：

```css
--swiss-space-1:  4px;
--swiss-space-2:  8px;
--swiss-space-3: 12px;
--swiss-space-4: 16px;
--swiss-space-5: 20px;
--swiss-space-6: 24px;
--swiss-space-8: 32px;
--swiss-space-12: 48px;
```

与 Linear 的 4px 网格**完全兼容**，可直接复用。

---

## 八、边框、圆角与阴影 (Borders, Radius & Elevation)

### 8.1 半透明边框策略

Linear 在 Dark 模式中大量使用**半透明白色边框**而非固定灰色值，Light 模式则使用半透明黑色：

| 场景 | Light 模式 | Dark 模式 |
|:---|:---|:---|
| **细分隔线** | `1px solid rgba(0, 0, 0, 0.06)` | `1px solid rgba(255, 255, 255, 0.06)` |
| **控件 Hover 边框** | `1px solid rgba(0, 0, 0, 0.12)` | `1px solid rgba(255, 255, 255, 0.12)` |
| **顶部内嵌高光** | — | `box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12)` |

### 8.2 圆角层级

| 圆角值 | 使用场景 |
|:---|:---|
| `4px` | 快捷键键帽 (`kbd`)、状态徽标、嵌套菜单项 |
| `6px` | 按钮、输入框、下拉菜单项、Kanban 卡片 |
| `8px` | 下拉菜单容器、Popover |
| `10px–12px` | 命令面板模态框、设置对话框 |
| `50%` (正圆) | 用户头像、圆形状态点 |

> [!NOTE]
> **与本项目的对标**：本项目使用 `--radius: 0.875rem (14px)` 作为基准并通过乘数派生。Linear 的基准明显更小更紧凑（`6px` 核心控件），建议复刻时将按钮/输入框圆角从当前的 `rounded-xl (14px)` 调整到 `6px–8px` 以还原 Linear 的锐利紧凑感。

### 8.3 阴影层级

| 层级 | 值 |
|:---|:---|
| **卡片** | `0 1px 3px rgba(0, 0, 0, 0.08)` (Light) |
| **浮动下拉** | `0 10px 25px rgba(0, 0, 0, 0.12), 0 2px 6px rgba(0, 0, 0, 0.06)` (Light) |
| **命令面板模态** | `0 24px 60px rgba(0, 0, 0, 0.18), 0 0 0 1px rgba(0, 0, 0, 0.08)` (Light) |

---

## 九、图标系统 (Iconography)

| 属性 | 规格 |
|:---|:---|
| **风格** | 几何线性描边 (类 Feather / Lucide) |
| **描边宽度** | 统一 `1.5px`（不是 2px 粗钝，也不是 1px 纤弱） |
| **线帽与连接** | `stroke-linecap: round; stroke-linejoin: round` |
| **导航/工具栏图标** | `16×16px` 图标置于 `20px` 框内 |
| **下拉指示器/微标** | `12×12px` |
| **区块/模态标题图标** | `20×20px` |

> **本项目已使用 `@tabler/icons-vue` 和 `@lucide/vue`**，与 Linear 图标风格高度一致，可继续沿用。

---

## 十、动效与动画标准 (Motion & Animation)

### 10.1 设计哲学

- **效用至上**：动效绝不阻塞或延迟用户操作
- **零延迟乐观 UI**：Issue 移动/编辑时视觉状态 0ms 变化，服务端同步在后台异步进行

### 10.2 时长与曲线规格

| 场景 | 时长 | 缓动曲线 |
|:---|:---|:---|
| **Hover / Press 微状态** | `100ms–150ms` | `ease-out` |
| **下拉/Popover 进入** | `150ms` | `cubic-bezier(0.16, 1, 0.3, 1)` (弹性减速) |
| **模态框显现 (Cmd+K)** | `180ms` | scale `0.98 → 1.0` + opacity `0 → 1` |
| **侧边栏折叠/展开** | `200ms` | `cubic-bezier(0.4, 0, 0.2, 1)` |
| **大型布局重排** | `250ms–300ms` | `cubic-bezier(0.16, 1, 0.3, 1)` |

### 10.3 与本项目对标

本项目 `motion.ts` 已定义的动效参数：

```typescript
duration: { instant: 0.08, fast: 0.15, normal: 0.22, slow: 0.3 }
easing:   { standard: [0.16, 1, 0.3, 1] }  // 与 Linear 一致
press:    { button: { scale: 0.985 } }       // 与 Linear scale(0.98) 接近
```

缓动曲线 `cubic-bezier(0.16, 1, 0.3, 1)` **与 Linear 完全相同**，可直接复用。

---

## 十一、Linear 视觉签名特征 (Signature Characteristics)

### 11.1 键盘优先人体工学

几乎所有操作都可纯键盘驱动：

| 快捷键 | 功能 |
|:---|:---|
| `C` | 新建 Issue |
| `Cmd+K` | 全局命令面板 |
| `/` | 全局搜索 |
| `J` / `K` 或 `↑` / `↓` | 列表上下移动选择 |
| `1`–`4` | 设置优先级 |
| `S` | 更改状态 |
| `A` | 指派人员 |
| `Cmd+B` | 切换 Board/List 布局 |

快捷键提示以**细微灰色文字**嵌入 Tooltip、菜单行和按钮标签中。

### 11.2 命令面板 (Command Palette)

- 全局 Spotlight 对话框，`Cmd+K` 唤起
- 背景: `backdrop-filter: blur(12px)` (磨砂模糊遮罩)
- 支持模糊搜索、分类操作、最近记录
- 圆角 `10px–12px`，重度阴影

### 11.3 亚像素边框与暗色光泽

- 不使用平坦灰色卡片
- 通过**半透明渐变**、`1px` 描边配合**顶部边缘高光** (`inset 0 1px 0 rgba(255,255,255,0.12)`)、丰富的黑板岩色调营造精致质感

### 11.4 极致视觉密度

- 单位面积内的信息带宽极高
- 清晰的排版层级对比
- **零多余装饰** — 没有大面积渐变、大圆角、粗边框或装饰性阴影

---

## 十二、本项目当前实现与 Linear 的对比差异分析

### 12.1 架构层面（已高度对齐）

| 对比项 | Linear | 本项目当前实现 | 对齐度 |
|:---|:---|:---|:---|
| **布局结构** | Sidebar + Header + Scrollable Canvas | SidebarProvider + DashboardSiteHeader + RouterView | ✅ 一致 |
| **页面 Chrome** | Sticky Header，标题折叠联动 | `pageChromeDesign` + `TopEdgeBlur` + 滚动标题同步 | ✅ 一致 |
| **侧边栏** | 组织切换 + 导航树 + 用户信息 | 课程切换 + 功能导航分组 + 用户底部面板 | ✅ 结构一致 |
| **路由守卫** | 基于 Workspace 权限 | JWT + Admin/User 角色拦截 | ✅ 机制一致 |
| **快捷键搜索** | `Cmd+K` 命令面板 | `Ctrl+K` 即时搜索入口 | ⚠️ 简化版 |

### 12.2 视觉细节层面（需调整区域）

| 对比项 | Linear 规格 | 本项目当前实现 | 差距 | 建议调整 |
|:---|:---|:---|:---|:---|
| **主强调色** | `#5e6ad2` (靛蓝) | `#18181b` (近黑) | ⚠️ 有意差异 | 保留中性色体系为设计选择，无需改动 |
| **导航项高度** | `28px–30px` | shadcn-vue Sidebar 默认 | ⚠️ 偏高 | 导航项高度压缩到 `28–30px` |
| **导航项字号** | `13px` | 默认 `14px` | ⚠️ 偏大 | 侧边栏字号降至 `13px` |
| **按钮高度** | `28px–32px` | shadcn-vue 默认 `36px` | ⚠️ 偏高 | 增加 `sm` 尺寸 `28px`，默认改为 `32px` |
| **按钮/输入圆角** | `6px` | `14px (rounded-xl)` | ❌ 差异大 | 按钮/输入 `rounded-md (6px–8px)`，保留卡片 `12px`、弹窗 `16px` |
| **列表行高** | `36px–40px` | 未固定 | ⚠️ 未实现 | 列表行高统一 `36px–40px` |
| **信息密度** | 极高，13px 主体字号 | 标准密度 | ⚠️ 偏松 | 工作台/列表场景使用 `13px` 主体字号 |
| **字距** | `-0.01em` 至 `-0.022em` | `-0.02em` (标题) | ⚠️ 部分覆盖 | 增加分级字距：标题 `-0.02em`、正文 `-0.01em`、标签 `-0.005em` |
| **Header 高度** | `44px–48px` | `56px` | ⚠️ 偏高 | 压缩到 `44px–48px` |
| **侧边栏背景** | `#f7f8f9` | `#fafafa` | ✅ 接近 | 微调至 `#f7f8f9` 或保留 |
| **半透明边框** | `rgba()` 半透明 | 固定 `#e4e4e7` | ⚠️ 差异 | 保留固定色（中性体系下差异不显著） |
| **Squircle 圆角** | 标准 CSS 圆角 | `corner-shape: squircle` + Figma 降级 | ✅ 超越 | 本项目已超过 Linear 标准，保留 |
| **命令面板** | 全功能 Cmd+K | 简单内联搜索 | ❌ 缺失 | 建议增加 Command Palette 组件 |

---

## 十三、重构优先级建议

### 🔴 P0 — 核心视觉感知差异（必须调整）

1. **按钮/输入圆角缩小**: `14px → 6px–8px`，这是最直观的视觉差异
2. **Header 高度压缩**: `56px → 44px–48px`，还原工具型产品紧凑感
3. **按钮高度缩小**: `36px → 28px–32px`
4. **导航项紧凑化**: 高度 `28px–30px`，字号 `13px`

### 🟡 P1 — 信息密度与排版精度

5. **列表/表格行高统一**: `36px–40px`
6. **工作区主体字号**: 数据密集区域使用 `13px`
7. **分级字距补充**: 标题 `-0.02em`，正文 `-0.01em`，标签 `-0.005em`
8. **侧边栏导航项字距**: 添加 `-0.01em`

### 🟢 P2 — 交互增强与高级特性

9. **Command Palette**: 增加全局命令面板组件
10. **列表键盘导航**: `J/K` 或 `↑/↓` 选择，`Enter` 打开
11. **按钮 `inset` 顶部高光**: `box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2)`
12. **半透明边框策略**: 核心控件切换到 `rgba()` 边框（可选）

---

## 十四、附录：关键 CSS Token 对照速查表

以下为重构时可直接参考的 CSS 变量映射：

```css
/* ── Linear Light 模式 → 本项目 CSS 变量映射 ── */

/* 布局尺寸 */
--linear-sidebar-width: 240px;          /* 本项目: SidebarProvider 默认 */
--linear-header-height: 44px;           /* 本项目当前: 56px → 建议改为 44px */
--linear-toolbar-height: 36px;          /* 本项目: 未独立定义 */
--linear-nav-item-height: 28px;         /* 本项目: shadcn Sidebar 默认 */
--linear-button-height-sm: 28px;        /* 本项目: 无对应 → 需增加 */
--linear-button-height-md: 32px;        /* 本项目当前: 36px → 建议缩小 */
--linear-list-row-height: 36px;         /* 本项目: 无固定 → 需定义 */

/* 颜色 (Light) */
--linear-bg-canvas: #ffffff;            /* 本项目: --background: #ffffff ✅ */
--linear-bg-sidebar: #f7f8f9;           /* 本项目: --sidebar: #fafafa ≈ */
--linear-bg-surface-hover: rgba(0,0,0,0.04);  /* 本项目: --accent: #f4f4f5 ≈ */
--linear-text-primary: #111827;         /* 本项目: --foreground: #09090b ≈ */
--linear-text-secondary: #4b5563;       /* 本项目: 无独立定义 → 建议增加 */
--linear-text-muted: #9ca3af;           /* 本项目: --muted-foreground: #71717a ≈ */
--linear-border-subtle: #eaecf0;        /* 本项目: --border: #e4e4e7 ≈ */

/* 圆角 */
--linear-radius-btn: 6px;              /* 本项目当前: ~14px → 建议改为 6px */
--linear-radius-input: 6px;            /* 本项目当前: ~14px → 建议改为 6px */
--linear-radius-dropdown: 8px;         /* 本项目: ~12px → 建议改为 8px */
--linear-radius-modal: 12px;           /* 本项目: ~16px → 建议改为 12px */
--linear-radius-avatar: 50%;           /* 本项目: 50% ✅ */

/* 排版 */
--linear-font-primary: Inter;          /* 本项目: Inter ✅ */
--linear-font-size-nav: 13px;          /* 本项目: 14px → 建议改为 13px */
--linear-font-size-body: 13px;         /* 本项目: 14px → 建议改为 13px */
--linear-letter-spacing-body: -0.01em; /* 本项目: -0.005em → 建议加紧 */
--linear-letter-spacing-title: -0.02em;/* 本项目: -0.02em ✅ */

/* 动效 */
--linear-ease: cubic-bezier(0.16, 1, 0.3, 1); /* 本项目: 相同 ✅ */
--linear-duration-hover: 150ms;        /* 本项目: fast: 0.15s ✅ */
--linear-duration-modal: 180ms;        /* 本项目: normal: 0.22s ≈ */
--linear-press-scale: 0.98;            /* 本项目: 0.985 ≈ */
```

---

> [!CAUTION]
> **高保真复刻核心提醒**：Linear 视觉质感的本质不在于单一颜色或字号，而在于**整体密度感**的统一——`13px` 主体字号 + `28px` 按钮高度 + `6px` 小圆角 + `4px` 严格间距网格 + 负字距的协同效果。孤立调整某一项参数而不同步其他参数会导致视觉失衡。建议以"P0 四项"为一批次同步实施。
