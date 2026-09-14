# Dashboard image-to-code QA

## Comparison target

- Source visual truth: `C:\Users\USER\AppData\Local\Temp\codex-clipboard-65b64cbb-3045-4d37-a1a1-9285b7129c79.png`
- Implementation screenshot: `C:\Users\USER\AppData\Local\Temp\dashboard-final-1586x992.png`
- Same-state comparison input: `C:\Users\USER\AppData\Local\Temp\dashboard-design-qa-comparison-final.png`
- Route: authenticated `/dashboard`
- State: light theme, fresh `UIQA-OS` course, search closed, 0 resources / 0 knowledge points / 0 relations / 0 tasks

## Normalization

- Viewport: `1586 x 992` CSS px
- Source pixels: `1586 x 992`
- Implementation pixels: `1586 x 992`
- Density: `deviceScaleFactor 1`; Playwright screenshot used `scale: css`; no browser chrome or device frame included
- Responsive evidence: `C:\Users\USER\AppData\Local\Temp\dashboard-mobile-390.png` at `390 x 844`, and `C:\Users\USER\AppData\Local\Temp\dashboard-1024.png` at `1024 x 768`

## Evidence

The source and implementation were composed side by side at equal pixel dimensions and reviewed together. Focused regions were checked from that same comparison input and browser geometry:

- Sidebar and chrome: sidebar `291.4px` wide; main page starts at `x=349.99`.
- Hero: `x=349.99, y=194.78, w=1183.30, h=327.99`; split, title stack, metrics, action, and upload illustration align with the source region.
- Workflow: `x=349.99, y=540.77, w=1183.30, h=203.99`; four-step track is centered with no extra full-width border lines.
- Activity: `x=349.99, y=762.76, w=1183.30, h=351.99`; tabs, empty illustration, copy, and first-fold crop align with the source.

## Required fidelity surfaces

- Typography: large title, section titles, course title, labels, and muted descriptions use the existing app font stack and measured reference hierarchy. The activity empty-state title was reduced to the reference optical size so it stays on one line at the target viewport.
- Spacing/layout: sidebar width, page inset, header-to-hero gap, hero split, workflow/activity card heights, stepper alignment, and empty-state offsets were tuned against the same viewport.
- Colors/tokens: the page uses the restrained blue token set; action panel background, border, divider, shadow, illustration size, and responsive offsets are centralized in the scoped dashboard tokens.
- Image quality: large illustrations are real generated raster assets, alpha-cutout to remove the rectangular background, and placed without CSS/SVG substitutes or visible image boxes.
- Copy/content: dashboard title, course copy, workflow labels, activity copy, three activity tabs, and dynamic route labels match the reference intent. Runtime user/course data remains dynamic.

## Findings

No actionable P0, P1, or P2 findings remain in the final comparison.

- P3 / expected state difference: the reference shows `TH / theo`; the authenticated runtime shows `AD / admin`. This is dynamic user data and was not hardcoded.
- P3 / expected role difference: the reference crop does not show `用户管理`; the authenticated admin runtime retains that existing business route in the sidebar.
- P3 / source-art difference: the exact original illustration files were not supplied, so the two large illustrations were generated and matched for subject, palette, scale, placement, and transparency.

## Comparison history

1. Initial pass found a P1 content-grid drift: inherited page inset and header spacing pushed the main content and top actions away from the source. Fixed with the dashboard page grid, sidebar baseline, chrome alignment, and card geometry. Re-captured at `1586 x 992`.
2. Second pass found a P2 illustration-background and workflow-track mismatch: raster backgrounds produced visible rectangles and the workflow inherited full-width border lines. Fixed with generated alpha-cutout assets, transparent rendering, connector-only step lines, and measured illustration placement. Re-captured at `1586 x 992`.
3. Third pass found a P2 activity-state mismatch: the empty illustration was too low/small and the reference exposed a third `最近活动` tab. Fixed the cropped asset, empty-state tokens, copy wrapping, and tab surface while keeping existing routing/API state logic unchanged. Re-captured as the final comparison input above.
4. Final comparison found no actionable P0/P1/P2 differences.
5. Chrome repair found two P1 shell defects: the absolute center title could collide with a wide right action group, and the transparent header allowed content to remain readable beneath it. Fixed with a protected three-column title slot, a 56px glass core plus a continuous 72px feather, and scroll-progress-driven opacity/strength. Re-captured at `1440 x 900`, `1024 x 768`, and `390 x 844`.
6. Follow-up screenshot review found a visible compositor seam between the core and feather surfaces, plus insufficient control elevation and a narrow title/action gap at the reference crop width. Replaced the two backdrop surfaces with one 128px continuous gradient-backed blur layer, raised the blue-gray control shadow token, and increased the title/action clearance token to `20px`. Re-captured at `1725 x 900`; the focused 1024px search state retained `20px` title clearance.
7. Root-cause follow-up moved compact search behavior from the viewport `1100px` media query to the page-chrome inline-size container (`960px` single documented breakpoint), removed Vue scroll interpolation from `AppLayout.vue`, and linked glass/UI progression to the native root scroll timeline capped at `24px`.

## Responsive and interaction checks

- `390 x 844`: no horizontal overflow; `documentElement.scrollWidth === 390`; feature card stacks and top chrome remains usable.
- `1024 x 768`: compact desktop breakpoint stacks the feature action panel; `scrollWidth` is `1008px` because of the stable vertical scrollbar, with no horizontal layout overflow.
- Search button opens the inline focused input with the expected placeholder; no dialog or secondary search layer is created; Escape closes it.
- `上传资源` routes to `/courses/6/resources`.
- Course switcher opens its shadcn menu.
- `最近活动` tab becomes active and remains within the existing activity surface.
- At `1440 x 900`, the compact title and search keep a measurable horizontal clearance while scrolled; no action control overlaps the title.
- At `1024 x 768`, the search collapses to an icon when closed and uses the compact inline field when open; `documentElement.scrollWidth === 1008` for a `1024px` viewport, with no horizontal layout overflow.
- At `390 x 844`, the compact title, search, notification, and avatar remain separated; the top glass core and feather remain continuous while scrolling.
- At `1725 x 900`, the single top-edge layer has no core/feather compositor seam; search, notification, and avatar have visible but soft elevation above the glass.
- Root-cause geometry at real Chrome `1150 x 600` CSS px: the main/header inline width is `842.547px`; title is `x=693.570..732.964`; closed search is `x=934.583..982.576`; focused search form is `x=814.583..982.576`; both title/action overlaps are `0px`. `documentElement.scrollWidth` and `body.scrollWidth` were both `1134px`, so no horizontal overflow was present.
- Native scroll evidence: Chrome reported `CSS.supports('animation-timeline: scroll()') === true` and container queries supported; computed `animation-timeline` was `scroll(root)`, `animation-range` was `0px 24px`, edge opacity at scroll `0` was `0.02`, and edge-layer transition duration/delay were both `0s`. One `.top-edge-blur-layer` remained mounted.
- Browser console after final reload: 2 messages total, 0 errors, 0 warnings.
- Follow-up after screenshot review: the previous 128px surface ended at the first feature-card boundary, exposing a hard horizontal seam. The edge surface now extends to `184px` total, uses one tokenized mask to fade both tint and backdrop blur, and keeps a pre-warmed 40px blur layer mounted with no opacity transition. At `1725 x 900` and `1024 x 768`, scrolling to approximately `90px` shows the glass in the first rendered frame with no visible bottom seam.

## Latest targeted iteration: course overview split

- Source visual truth: `C:\Users\USER\AppData\Local\Temp\codex-clipboard-98a8b077-50f7-4a3f-996a-53b0483f778e.png`
- Implementation screenshots: `D:\Code_project\ai-course-kg\output\playwright\dashboard-course-overview-split-1680x944-final.png`, `D:\Code_project\ai-course-kg\output\playwright\dashboard-course-overview-split-1536x840-final.png`, and `D:\Code_project\ai-course-kg\output\playwright\dashboard-course-overview-split-mobile-390x844-final.png`
- Viewports: source and desktop implementation `1680 x 944` CSS px; compact desktop `1536 x 840`; mobile `390 x 844`; Playwright CSS scale, density 1, no browser chrome.
- State: authenticated dashboard with live course data. The source is an annotated empty-course reference, so content values/actions differ intentionally; this pass compares the requested geometry and surface treatment.

The course overview now uses a single outer surface with a near 1:1 split: course identity on the left, actions and four minimalist metrics on the right. Metric items have transparent backgrounds and only lightweight dividers. The old inherited 34px primary padding was removed after focused geometry inspection, so the course identity aligns with the outer panel inset. At `1680 x 944` the overview is `1344 x 205`, with left/right tracks `635px / 635px`; all four metric backgrounds compute to transparent. At `1536 x 840`, the compact overview is `1207 x 176` and the document has no vertical or horizontal overflow. At `390 x 844`, the overview stacks and has no horizontal overflow.

### Current comparison history

1. Initial targeted pass moved actions and metrics into a right-side layout and changed the four metrics from a full-width strip to a transparent data band.
2. Focused comparison found the first ratio too right-heavy and the course identity vertically offset by inherited styles. Fixed the split to `1fr / 1fr`, set the gap to `20px`, top-aligned the left identity, and reset the inherited primary padding to `0`.
3. Final comparison found no actionable P0/P1/P2 findings. Existing course/build/right-side card surfaces remain intact; no API, route, or business behavior changed.

## Verification

- `npm.cmd run lint` — passed
- `npm.cmd run test:run` — passed, 16 files / 51 tests
- `npm.cmd run build` — passed; existing `KnowledgeGraph` chunk-size warning remains
- Impeccable static detector: `[]` for `--scope layout frontend/src`
- Impeccable URL detector was not used because the optional Puppeteer package is not installed; equivalent real Chrome captures were used for runtime visual QA.
- `git diff --check` — passed; only existing LF/CRLF normalization warnings were reported by Git

## Implementation checklist

- [x] Match the supplied desktop composition at `1586 x 992`
- [x] Preserve existing dashboard routes, API/state flow, and shadcn-vue interaction primitives
- [x] Add the missing reference activity tab without changing backend/API state logic
- [x] Remove visible large-image rectangles with real alpha assets
- [x] Verify 1024px and 390px responsive states
- [x] Run lint, tests, build, static design detection, and diff checks

final result: passed
