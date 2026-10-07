# 图标适配

现有 `@lucide/vue` 与 `@tabler/icons-vue` 导入由 `lucide-motion-adapter.ts` 统一映射到 `@respeak/lucide-motion-vue`，不在页面中维护第二套图标入口。

适配层从包的 `iconsMeta` 中选择标记为 `lucide-animated` 的变体。只有存在该来源变体的图标才默认响应悬停；悬停目标限定为可用按钮、链接或 `role="button"`，并遵从 `prefers-reduced-motion`。没有原站动画变体的图标保持静止，避免自动采用其他来源的动画。

映射默认尺寸为 24px，调用方传入的 `size`、class、ARIA 属性和事件继续透传到 SVG。图标轮廓来自 Lucide（ISC）；所用动画来自 [lucide-animated.com](https://lucide-animated.com/)（MIT）。第三方包的来源与许可记录见依赖包内的 `ATTRIBUTIONS.md`。
