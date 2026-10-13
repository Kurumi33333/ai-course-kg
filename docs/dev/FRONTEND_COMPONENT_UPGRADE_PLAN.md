# 前端组件系统升级路线

## 目标与判断

目标是让课程工作台的主要交互更清晰、更有质感，同时保留现有 Vue 生态、键盘操作和真实业务状态。

项目已经使用 Vue 3、Reka UI、Motion for Vue、Tailwind 和统一的 CSS Token。Aceternity UI 的组件以 React 为主，直接安装会引入另一套组件运行时；更合适的做法是挑选交互模式，在现有共享组件上用 Vue 实现。首轮采用了 Aceternity 的 [Card Spotlight](https://ui.aceternity.com/components/card-spotlight) 思路；它的 [Hover Effect](https://ui.aceternity.com/components/card-hover-effect) 可作为后续列表交互参考。页面不需要高幅度 3D 倾斜等装饰效果；本轮只在课程封面尝试低幅度、桌面指针专用的倾斜反馈。

## 已完成

1. **共享纸面卡片的指针聚光**：新增 `v-pointer-spotlight`，接入 `AppMaterialCard`、课程卡片和工作台课程横幅。跟踪位置直接写入 CSS 自定义属性，避免高频 Vue 状态更新；触屏和减少动态效果偏好下关闭；不裁切卡片阴影、不改变点击与键盘语义，也没有新增依赖。
2. **最近动态移动端布局**：提高活动行选择器优先级，让移动端预期的网格布局生效，分开展示日期/类型与标题/详情，修复挤压重叠。
3. **G6 关系图注册**：保留 G6 的按需导入，按需加载四个 G6 变换，并为项目没有使用的 Combo 数据采用轻量直接端点变换，补齐运行时需要的注册。此前浏览器会报告未注册变换，真实图谱上的关系线也未显示；修复后 12 条关系线和节点选择详情均可见，相关控制台告警消失。图谱主块约 603 KB（gzip 174 KB），与修复前体积基本持平。
4. **验收图**：`artifacts/aceternity-upgrade/` 保存了改造前后、桌面、移动端、减少动态效果模式和图谱选择态截图。
5. **页面视觉层级**：工作台横幅、任务队列、最近动态、课程库和课程摘要采用更清楚的尺寸、间距、分区和容器层级；图谱页补充课程结构说明和计数信息。保留原有暖白、灰蓝和低饱和分类色 Token，不调整品牌配色。
6. **工作区框架**：内容页顶部的面包屑、搜索和账户操作对齐为单行；图谱工作区高度扣除顶部框架，完整落在视口内。验收图记录在 `artifacts/aceternity-upgrade/18-*`。
7. **资源与人工审核基线**：检查了资源库、抽取任务、候选审核的桌面和移动端流程，并保存于 `artifacts/aceternity-upgrade/19-audit-*`。现有页面已清楚展示文件状态、任务进度、来源证据和人工决策；移动端无页面横向溢出。
8. **知识图谱工作区**：用同一组真实课程数据比较了辐射、分层、环形和力导向布局。分层 DAG 能把前置关系排成可读的学习顺序，并更充分利用画布高度，因此设为首次进入时的默认布局；其他布局仍可在工具栏切换。筛选器只列出当前课程实际存在的节点类型，避免零节点选项挤占画布空间。桌面和手机图记录于 `artifacts/aceternity-upgrade/21-graph-*`，节点详情面板记录于 `22-graph-selected-desktop.png`。
9. **全产品视口验收**：按 1440×810（16:9）重新检查登录、注册、仪表盘、课程库、课程详情、资源、抽取、审核、图谱、学习路径、账号设置和用户管理；另按 390×844 检查移动端核心业务页。截图位于 `artifacts/product-upgrade/after-16x9/` 和 `after-mobile/`，同尺寸桌面对照位于 `baseline-16x9/`。全程保留现有颜色 Token，只调整点阵间距、短屏仪表盘密度、图谱宽屏布局方向和单段证据的版心。
10. **全站视觉收口**：把工作台纸面点阵从 18px 拉开至 24px，减少内容区背景纹理的干扰；在短屏桌面把仪表盘头图压到 180px、封面压到 132px，让首屏多显示待办与动态；图谱宽屏时用横向 DAG，窄屏仍纵向排列；单段审核证据在文档区域内居中并限制阅读宽度。亮色和分类语义颜色未改。
11. **Vue Bits 首轮组件适配**：按官方 [Tilted Card](https://vue-bits.dev/components/tilted-card) 模式为课程封面添加 2.5° 最大倾斜和 1.015 倍缩放，只响应桌面精确指针；触屏与减少动态效果偏好下保持静止。按 [Count Up](https://vue-bits.dev/text-animations/count-up) 适配仪表盘课程指标，进入视口后用 0.7 秒缓动计数，读屏器直接读最终值。适配版本保留在 `frontend/src/components/motion/`，截图保存在 `artifacts/vue-bits-upgrade/`。
12. **Vue Bits 动效与浏览视图接入**：按官方 [Lightfall](https://vue-bits.dev/backgrounds/lightfall) 与 [Threads](https://vue-bits.dev/backgrounds/threads) 在仪表盘课程横幅和图谱预览加入低强度 WebGL 氛围层；颜色读取工作台 Token，动画限制为 30fps，并在离屏、后台标签页及减少动态效果偏好下暂停。Lightfall 在浅色横幅使用 soft-light 混合、关闭背景底雾并置于内容层后，光束清楚可见且不降低正文清晰度。课程库保留网格/列表并新增 [Dome Gallery](https://vue-bits.dev/components/dome-gallery) 立体封面模式（至少 3 门可见课程时启用），保留独立课程选择控件和当前课程联动；优化了封面尺度与遮罩，课程名仍由清晰可操作的选择栏呈现。按 [Pixel Swap](https://vue-bits.dev/animations/pixel-swap) 在当前课程改变时过渡封面，使用手动状态触发，不绑定 hover。OGL 只作为两个 WebGL 背景的实际渲染依赖；适配与授权记录在 `frontend/src/components/motion/`。Lightfall/Threads 独立渲染在 Canvas，Dome Gallery 只旋转球面节点，Pixel Swap 只动画封面内的像素格；与 Motion for Vue 的倾斜反馈作用于不同 DOM 节点，没有共同驱动同一节点的 `transform`。
13. **Vue Bits 接入验收**：在真实课程页面确认 Dome Gallery 课程选择会更新当前课程卡片，Lightfall/Threads 在对应页面绘制正常，手机视口宽度保持 390px 无横向溢出。桌面 1440×810、手机 390×844 截图位于 `artifacts/vue-bits-full-integration/`；Lightfall 清晰度最终验收图为 `desktop/lightfall-final.png`。使用临时 QA 数据库和课程数据，没有改动仓库数据库。
14. **Vue Bits Fold Text**：在仪表盘横幅与课程库当前课程标题上加入按字符错峰的 3D 翻折入场。颜色、字体、尺寸和现有层级由标题与 Token 继续控制；课程列表、导航与选择器保持静态以便快速扫读。适配使用 CSS，不额外安装 GSAP，并遵循减少动态效果设置。桌面与手机验收图保存于 `artifacts/vue-bits-full-integration/desktop/fold-text-final.png` 和 `mobile/fold-text-final-mobile.png`。

## Vue Bits 下一轮候选

以下组件已对照官方文档/源码与现有页面筛选；本轮只记录建议，避免未经确认替换更多交互。

| Vue Bits 组件 | 现有落点 | 建议适配 | 取舍 |
| --- | --- | --- | --- |
| [Stepper](https://vue-bits.dev/components/stepper) | `CourseWorkflowNav.vue` 的资料 → 抽取流程 | **本轮已接入**：保留两个真实路由链接和 `aria-current`，显示当前/已完成/待进行状态；连接线用 Motion 轻量过渡，使用项目 Token。 | 保留自由切换路由，不采用官方霓虹配色和单页表单式导航。 |
| [Animated List](https://vue-bits.dev/components/animated-list) | `components/motion/AnimatedList.vue` | **已收口为共享能力**：稳定 key 驱动轻量进入与淡出、位置变化沿用 Motion Token；可透明渲染语义列表、表格行组等结构；尊重减少动态效果偏好。已用于课程、资料、抽取任务、审核、用户、动态和图谱检查器中的数据列表。 | 不加全局方向键/Tab 拦截；静态步骤、图表绘制及高频 Reka Command 搜索结果继续由原有结构处理。 |
| [Swipe Row](https://vue-bits.dev/micro/swipe-row) | 移动端 `ResourceListRow.vue` | 如果移动端需要更快的常用操作，可在保留“更多操作”按钮的同时测试滑出动作；只露出预览/抽取等非破坏操作。 | 有真实的移动端收益；官方示例含额外 Hugeicons 依赖，且默认整行滑动提交不适合直接用于业务资源。 |
| [Glare Hover](https://vue-bits.dev/animations/glare-hover)（替代 Magnet） | `DashboardWelcome.vue` 的“建议下一步”主按钮 | 暂不接入。 | 用户明确要求暂缓 hover 装饰；继续评估有实际业务价值的效果。 |

不建议再引入 `Spotlight Card`（项目已有 `v-pointer-spotlight`）、`Line Sidebar` / `Dock`（会改动全局导航习惯）或 `Folder Float`（为装饰性文件夹动效增加物理引擎依赖）。

## 后续优先级

| 优先级 | 改造方向 | 实施建议 | 验收重点 |
| --- | --- | --- | --- |
| P1 | 图谱工作台交互 | 保留 G6 画布与现有数据布局；统一节点选中、关联节点、高亮关系、过滤器和右侧详情的反馈。复用现有按钮、卡片和焦点 Token，不替换图布局引擎。 | 节点/边选择清楚，过滤状态可辨；键盘焦点可见；窄屏不挤压画布。 |
| P2 | 课程、资源与审核工作列表 | 归并卡片、列表行、状态标签的间距和悬停/焦点/已选状态；重复出现的表面优先复用 `AppMaterialCard`，交互控件继续使用 Reka UI。 | 桌面与移动端的选中状态一致；空、错、加载及禁用状态保持完整。 |
| P3 | 控件与主题收口 | 盘点搜索、标签页、下拉菜单、对话框和按钮状态；把缺少的共享视觉状态补到现有 `components/ui` 包装层和语义 Token。 | 亮/暗主题、键盘、减少动态效果模式一致；不重复实现 Reka 的焦点与无障碍行为。 |
| P4 | 依赖与载入体积复核 | 仅在真实页面测量后调整大组件的懒加载和分包；现有路由已经懒加载，避免为了消除构建警告而改变首屏行为。 | 首页首屏与图谱路由分别比较载入与交互表现。 |

## 采用规则

### Vue Bits 的源码与依赖方式

Vue Bits 是源码优先的组件库，不是需要整套安装并运行的 UI 包。官方说明支持手动复制组件源码，也可以通过 CLI 把选中的源码生成到项目里；接入后组件代码归本项目维护。不同组件各自声明依赖，因此只按实际使用的组件补依赖，不安装整套运行时。本轮 Stepper 和 Animated List 都复用项目已有的 `motion-v`，没有新增依赖。

官方说明：[Introduction](https://vue-bits.dev/get-started/introduction) · [Installation](https://vue-bits.dev/get-started/installation)。Vue Bits 是源码优先组件集；本项目把 Animated List 的模式收口到 `components/motion/AnimatedList.vue`，没有安装独立 Vue Bits 运行时。

### 与项目 Motion 的关系

Stepper 连接线使用现有 Motion for Vue 将 `scaleX` 在 150ms 内缓动；共享 `AnimatedList` 由稳定 key 驱动 `AnimatePresence`，统一控制进入、淡出和真实位置变化，不添加错峰或 spring。它支持渲染已有子节点，避免改变 RouterLink、表格行和列表语义。减少动态效果偏好下位移关闭且过渡立即结束。页面路由过渡留在稳定的页面容器；共享列表动画只控制对应条目。

- 优先扩展现有 Vue 共享组件和语义 Token；只有在现有依赖无法满足需求且收益明确时才加依赖。
- 复杂菜单、标签页、对话框和可访问控件继续以 Reka UI 为基础；Motion for Vue 用于有实际交互意义的动效。
- 每轮改造后保存真实浏览器截图，至少检查桌面、移动端、键盘焦点和减少动态效果；涉及主题时再检查亮/暗主题。
- 视觉优化沿用现有品牌与语义颜色 Token；优先通过版式、间距、层级和交互反馈提升质感。
- 每次只处理一个可验收的问题，不改 API、Pinia、路由权限或业务数据语义。
