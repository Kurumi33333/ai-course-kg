# Frontend Design QA

Status: `passed`

Reference viewport: 1448 × 1086.

The previous pass record was invalidated because it did not use reliable same-size comparison evidence. Every page is being re-checked against its reference at the exact viewport.

## Passed after rework

- 首页: `C:/Users/USER/.codex/qa/ai-course-kg/rework-home-final-compare.png`
- 抽取任务: `C:/Users/USER/.codex/qa/ai-course-kg/rework-review-buttons-compare.png`
- 课程管理 / 知识点详情: `C:/Users/USER/.codex/qa/ai-course-kg/rework-node-final-compare.png`
- 搜索: `C:/Users/USER/.codex/qa/ai-course-kg/rework-search-approved-compare.png`
- 学习路径: `C:/Users/USER/.codex/qa/ai-course-kg/rework-learning-pass3-compare.png`
- 知识图谱: `C:/Users/USER/.codex/qa/ai-course-kg/rework-graph-approved-compare.png`

## Final regression

- All six target routes render at 1448 × 1086 with no horizontal overflow and no document-height overflow.
- Core interactions passed: dashboard navigation, review actions, node tabs, search/category/navigation, learning-path save/start/export, graph filter/layout/zoom.
- `npm run build` passed (`vue-tsc -b && vite build`).
- Remaining build output is limited to third-party VueUse PURE-annotation notices and the existing large KnowledgeGraph chunk advisory.

## Dashboard three-column revision — 2026-07-25

- Source visual truth: `C:/Users/USER/AppData/Local/Temp/codex-clipboard-0a40c28a-d511-4b48-b96a-c97f7a335232.png`
- Implementation: `http://127.0.0.1:5173/dashboard`
- Implementation screenshot: `C:/Users/USER/.codex/qa/ai-course-kg/codex-dashboard-layout-full.png`
- Combined comparison: `C:/Users/USER/.codex/qa/ai-course-kg/codex-dashboard-layout-comparison.png`
- Source pixels: 2559 × 1599.
- Implementation pixels / CSS viewport: 2390 × 1792 at device pixel ratio 1.
- Primary validation viewport: 1448 × 1086 at device pixel ratio 1.
- State: authenticated normal-data dashboard, light theme.
- Normalization: source and implementation were proportionally fitted into equal 2559 × 1599 comparison panes without distortion. The source is an annotated structural brief, not a pixel-identical target.

**Findings**

- No actionable P0/P1/P2 differences remain.
- Information architecture matches the marked intent: four independent statistic cards, then one horizontal row containing courses, recent learning, and learning trend.
- “快捷探索” is absent from rendered copy and source code.
- The three main panels share the same top edge and height at the primary viewport.
- No horizontal overflow was found at desktop or responsive checks.
- Browser console contained no errors.

**Required fidelity surfaces**

- Typography: existing system-font hierarchy and optical weights are preserved.
- Spacing/layout: independent statistic-card gaps and the three-track workspace grid are visually consistent.
- Colors/tokens: existing semantic blue, border, surface, radius, and shadow tokens are reused.
- Image quality: existing course artwork remains sharp and correctly cropped.
- Copy/content: all retained dashboard data and labels are unchanged; only the requested exploration content was removed.

**Full-view comparison evidence**

- The combined comparison shows the old annotated hierarchy beside the revised independent cards and simplified workspace.
- Browser DOM measurements at 1448 × 1086 confirmed 4 statistic cards and 3 direct workspace panels, with workspace tracks `427.727px 314.517px 327.083px`.

**Focused region comparison**

- Not required: this revision changes section structure and proportions rather than asset, icon, or typography fidelity. DOM measurements were used to verify the three equal-height panel boundaries that are partially clipped by the Codex browser screenshot capture.

**Comparison history**

- Initial finding: overview label occupied a shared container; recent learning and trend were vertically stacked; quick exploration remained below.
- Fix: removed overview shell and exploration computation/template/styles; promoted four statistics to independent cards; made courses, recent learning, and trend direct children of one three-track grid.
- Post-fix evidence: 4 statistic cards, 3 workspace panels, no “快捷探索”, no horizontal overflow, and production build passed.

**Implementation checklist**

- [x] Four independent statistic cards.
- [x] Courses / recent learning / trend in one horizontal desktop row.
- [x] Quick exploration logic and UI removed.
- [x] Responsive collapse retained.
- [x] Production build passed.

final result: passed
