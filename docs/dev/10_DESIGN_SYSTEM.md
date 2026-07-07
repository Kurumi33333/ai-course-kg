# 设计系统、Theme 与 Motion 规范

## 设计目标
UI 采用 iOS-like / Liquid Glass inspired：浅灰背景、白色或半透明 glass 卡片、系统蓝主色、大圆角、柔和阴影、清晰层级、spring 交互。

默认只做浅色模式。暗色模式不是 MVP 必需。

## Color Tokens
```css
:root {
  --kg-background: #F4F4F8;
  --kg-foreground: #1F1F26;
  --kg-card: #FFFFFF;
  --kg-card-glass: rgba(255, 255, 255, 0.78);
  --kg-primary: #0A84FF;
  --kg-primary-foreground: #FFFFFF;
  --kg-secondary: #EEF2F7;
  --kg-secondary-foreground: #334155;
  --kg-muted: #F1F5F9;
  --kg-muted-foreground: #6E6E73;
  --kg-border: #E5E7EB;
  --kg-border-glass: rgba(255, 255, 255, 0.58);
  --kg-ring: #0A84FF;
  --kg-success: #34C759;
  --kg-warning: #FF9500;
  --kg-danger: #FF3B30;
  --kg-info: #0A84FF;
}
```

主色固定 `#0A84FF`。

## Radius Tokens
```css
:root {
  --kg-radius-sm: 10px;
  --kg-radius-md: 14px;
  --kg-radius-lg: 20px;
  --kg-radius-xl: 28px;
  --kg-radius-2xl: 36px;
}
```

小按钮 10-14px，卡片 20-28px，大面板/Dialog/Sheet 28-36px。

## Smooth Corner
MVP 默认使用 CSS border-radius + glass + shadow。若要更接近 iOS continuous corner，可引入 `@cornerkit/vue`，但只能通过 `SmoothCard.vue` 和 `GlassPanel.vue` 封装使用。业务组件不得直接依赖 smooth corner 库。未启用该库时也必须正常显示。

## Glass Surface
```css
.kg-glass {
  background: rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(24px) saturate(1.4);
  -webkit-backdrop-filter: blur(24px) saturate(1.4);
  border: 1px solid rgba(255, 255, 255, 0.58);
  box-shadow: 0 8px 30px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.72);
}
```
用于顶部工具栏、图谱浮动搜索框、右侧详情面板、Dialog、批量确认浮层。

## Typography
字体：system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif。

字号：page title 28/36/700；section title 20/28/600；card title 16/24/600；body 14/22/400；caption 12/18/400；evidence_text 可用 13/20。

## Spacing
page padding 24px；section gap 24px；card padding 20px；toolbar height 56px；普通页面 max-width 1200px；Review max-width 1280px；图谱页面 full width。

## Shadow
```css
:root {
  --kg-shadow-soft: 0 8px 30px rgba(15, 23, 42, 0.08);
  --kg-shadow-floating: 0 18px 50px rgba(15, 23, 42, 0.14);
  --kg-shadow-card: 0 4px 18px rgba(15, 23, 42, 0.06);
}
```

## Motion Tokens
`src/design/motion.ts`：
```ts
export const motionTokens = {
  duration: { instant: 0.08, fast: 0.16, normal: 0.24, slow: 0.36 },
  spring: {
    buttonPress: { type: 'spring', stiffness: 700, damping: 34, mass: 0.55 },
    buttonRelease: { type: 'spring', stiffness: 520, damping: 32, mass: 0.7 },
    snappy: { type: 'spring', stiffness: 520, damping: 36, mass: 0.8 },
    smooth: { type: 'spring', stiffness: 360, damping: 32, mass: 0.9 },
    gentle: { type: 'spring', stiffness: 240, damping: 28, mass: 1 },
    sheet: { type: 'spring', stiffness: 420, damping: 36, mass: 0.9 },
  },
  easing: { standard: [0.22, 1, 0.36, 1], emphasized: [0.16, 1, 0.3, 1] },
  press: {
    button: { scale: 0.965, y: 1 },
    iconButton: { scale: 0.92, y: 0 },
    card: { scale: 0.985, y: 0 },
  },
} as const
```

业务组件不得自定义 spring 参数。

## Button Spring
所有按钮 press 反馈必须使用 motion-v spring。normal scale 1/y0，tap scale 0.965/y1，release spring 回到 scale 1/y0。禁用按钮不动画。Danger 按钮只变颜色，不变 motion 行为。

## Page/Dialog/Sheet/List Motion
MotionPage：opacity 0->1，y 12->0，spring smooth。
Dialog：backdrop opacity，content scale 0.96->1，spring snappy。
Sheet：x32->0，opacity 0->1，spring sheet。
列表增删和 Review 卡片移除用 motion-v layout animation。

## 状态色
候选状态：pending warning，accepted success，edited info，rejected danger。
抽取任务：pending muted，running info，completed success，failed danger。
置信度：>=0.85 success，0.65-0.85 warning，<0.65 danger。

## 图谱视觉
节点类型：章节 muted/larger，概念 info，算法 primary，模型 warning，应用 success。
关系：包含 solid，前置 emphasized arrow，相关 dashed，应用 soft solid。必须显示箭头。

## Review 视觉
候选卡片突出名称/关系、类型、confidence、evidence_text、status、actions。evidence_text 使用浅色背景、左侧细边框、13px 字号、可复制。

## Tailwind 映射
Tailwind 主题应映射 CSS variables，不要在业务组件中随机写 hex、shadow、radius、spring 参数。

## 禁止
随机颜色、随机阴影、随机圆角、随机 spring、CSS active:scale、其它动画库、传统重后台风格、过度炫技动画、过度 glass 导致可读性差。
