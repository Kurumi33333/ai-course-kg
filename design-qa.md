# Product Design image-to-code QA

> Historical visual-acceptance record from 2026-10-02. It verifies the captured code and browser state from that date, not the current worktree. Some screenshots are stored in ignored local artifact folders and may be absent from a fresh checkout; recapture the current route before using this record as present-day visual evidence.

## Course resources and extraction · 2026-10-02

final result: passed

### Evidence

- Selected direction: `output/design-references/selected/resource-library-option-1.png`
- Desktop implementation: `output/visual-assets/pages/resource-library-implemented-1440x810.png`
- Mobile implementation: `output/visual-assets/pages/resource-library-implemented-390x844.png`
- Full-view side-by-side comparison: `output/visual-assets/qa/resource-library-comparison.png`
- Focused comparison: `output/visual-assets/qa/resource-library-focus-current.png`
- Source image: 1672 × 941 px, normalized to 1440 × 810 with Lanczos downsampling (scale 0.861; no crop). Implementation: 1440 × 810 px at CSS viewport 1440 × 810, device scale 1.
- Desktop state: light theme, authenticated local admin, course `数据结构与算法 / CS-204`, resource page, filters reset.
- Mobile viewport: 390 × 844 CSS px.

### Initial findings and resolution

- **[P1, resolved] Main/rail proportions and positioning drift.** The first implementation measured 801px / 16px / 367px for the resource panel / gap / rail. The final measures 853.34px / 10px / 334.66px. Both cards start at y=214.2 and end at y=788.2, within about 1px of the normalized source.
- **[P1, resolved] Resource rows lose the reference's document hierarchy.** Widened the search from 183px to 357px, added real parsed-resource excerpts, file-type and parse-status marks, compact preview access and the row menu. The active extraction row retains a two-line excerpt; ordinary rows use a concise single-line excerpt.
- **[P1, resolved] Extraction rail structure differs.** Replaced disconnected tiles with the numbered three-step flow and progress lines, restored short descriptions and recent task cards, and aligned the review-queue button to the reference's bottom edge.
- **[P2, resolved] Header and visual hierarchy drift.** Restored the breadcrumb, `课程资源库` heading, one-line resource description, larger section titles, and the 16:9 composition. Removed the extra resource metrics and the unreferenced `全部任务` link from the overview header.

### Intentional content differences

- File sizes, excerpts, upload dates, and task counts use the local course data. They differ from the illustrative reference values (for example, the graph basics task has 5 local candidate nodes versus 18 in the reference).
- The local extraction API does not expose a progress percentage, so the implementation shows its real `抽取中` state without copying the reference's illustrative 68% value.
- The resource description accurately lists PDF, DOCX, and TXT as extractable formats; PPTX and web pages remain reference materials in this implementation.

### Browser review

- Desktop measurements: main panel x=224, width=853.34; overview rail x=1087.34, width=334.66; search x=245, y=305.9, width=357; stepper y=302.8–430.3; queue action y=733.2–775.2. Document size equals the 1440 × 810 viewport.
- Mobile: 390 × 844 CSS px; `scrollWidth` equals 390px and the page has no horizontal overflow.
- Verified search for `Bellman` returns one resource; the PPTX filter returns the PPTX resource; the row menu opens with `打开资料` and `智能抽取`; Escape closes it; the queue action points to `/courses/1/review`.
- Cleared browser errors before reload; no page errors were reported.
- Compared the full page and the focused table/rail crop side by side. No remaining actionable P0/P1/P2 visual finding.

### Validation

- `corepack pnpm build`, targeted ESLint, `pnpm lint:styles`, `pnpm check:tokens`, `git diff --check`, and Python syntax compilation passed.
- Build retains the existing advisory for the 1,265.70 kB `KnowledgeGraph` chunk.
- No test suite was run.

### Iteration history

1. Initial comparison was blocked because the main/rail ratio, resource row hierarchy, extraction rail, and header copy differed materially.
2. Corrected grid proportions, 16:9 card height, table spacing and typography, real row summaries, file/status marks, stepper/task cards, and queue placement.
3. Re-captured and compared the final desktop and mobile states. Measurements and interaction checks above pass.

## Knowledge Graph detail popup · 2026-10-02

final result: passed

### Evidence

- Source visual: `/workspace/generated_images/exec-0b59f88c-a82c-4c2a-9794-4c6bd4eedd6a.png`
- Desktop workbench: `output/visual-assets/pages/graph-implemented-1440x810.png`
- Desktop node detail popup: `output/visual-assets/pages/graph-node-detail-modal-1440x810.png`
- Mobile workbench: `output/visual-assets/pages/graph-mobile-390x844.png`
- Mobile node detail popup: `output/visual-assets/pages/graph-node-detail-modal-390x844.png`
- Runtime data: local authenticated `admin`, course `数据结构与算法 / CS-204`, 9 graph nodes and 10 relations.

### Implementation

- Reworked the page controls into a single horizontal toolbar while keeping course selection, search, layout, type filters, refresh, fullscreen, and relation-label controls.
- Replaced the side inspector with a centered, focus-managed dialog. It shows the selected node's real API description, chapter, related nodes, and the existing full-detail route.
- Put the full-detail action in a full-width dialog footer so its divider spans the content area instead of appearing as a short line under the link.
- Kept the graph behind a subdued overlay and preserved node selection when the dialog closes. Empty canvas clicks still clear selection and refit the graph.
- On narrow screens, kept the canvas 520px tall and horizontally scrollable with an in-canvas hint; the page itself has no horizontal overflow.

### Browser review

- Captured at 1440 × 810 (16:9) and 390 × 844.
- Desktop: 58px toolbar; dialog 470 × 339; no document horizontal overflow.
- Mobile: dialog 366 × 322; no document horizontal overflow or dialog clipping.
- Opened the real `图` node, verified its description and three related nodes, and closed the dialog with both Escape and its close button.
- No page errors. Opening and closing the dialog after clearing the console produced no new console messages. Initial app mount still emits existing Vue warnings from `v-smooth-corner` on the shared CheckboxRoot component; that component was not changed.
- `corepack pnpm build`, targeted ESLint, `pnpm lint:styles`, `pnpm check:tokens`, and `git diff --check` passed. Build retains the existing large `KnowledgeGraph` chunk advisory. No tests were run.

## Evidence

- Source visual: `C:\Users\USER\.codex\generated_images\01a0c92e-93ec-7890-b688-7d523b0909e5\exec-896bc96e-e6fa-4774-8606-0a4025120a28.png`
- Implementation screenshot: `D:\Code_project\ai-course-kg\.playwright-cli\page-final-clean.png`
- Full-view comparison: `D:\Code_project\ai-course-kg\design-qa-comparison.png`
- Focused right-rail comparison: `D:\Code_project\ai-course-kg\design-qa-focus-right.png`
- Viewport: 1680 × 918 CSS px, light theme, authenticated local Dashboard state.
- Runtime state: real local `tester` account, current course `人工智能基础 / UIQA-AI`, production-shaped API data.

## Findings

### Resolved

- Reframed the route as one warm cream canvas with a softly tinted sidebar and a 252px rail.
- Aligned the main content start, 398px right rail, top search, metrics card, task card, workflow strip, activity stream, and quote rail to the selected option 2 composition.
- Replaced the default dark CTA treatment with a saturated brand purple token and kept the secondary action warm and quiet.
- Applied the editorial Chinese serif display voice to the main title, section headings, and quote copy.
- Enlarged and repositioned the quote copy; added the short rule above its metadata and enlarged the quote mark.
- Kept step icons at a fixed size on hover; the card now only deepens its purple surface with no frame, shadow, or translation.
- Replaced the square step icon tiles with three transparent pigment layers per step, retaining the original semantic Tabler glyphs.
- Forced the desktop activity stream to a single ruled column so the lower-left area no longer leaves a large empty block.

### Intentional content differences

- The reference uses `theo`; the implementation renders the authenticated local `tester` account.
- The reference shows illustrative activity timestamps and a different item order. The implementation keeps the real activity data model and does not fabricate timestamps or reorder business data for visual matching.

## Validation history

1. Captured the implementation at the same 1680 × 918 viewport as the source.
2. Compared the full page and focused right-rail region side by side.
3. Adjusted title scale, bubble canvas bounds, brand-purple saturation, quote mark/copy spacing, and step-card hover behavior.
4. Re-captured the final clean state and verified the hover state separately: the card deepens without a border, while the icon transform remains `none`.
5. Checked the narrow in-app browser viewport for responsive overflow and preserved the open local preview.
6. Browser console check returned 0 errors.

The layout comparison above predates the revised pigment animation. Its step-icon result is superseded below.

## Step pigment revision · 2026-09-23

- Source: `D:\下载\颜料滴 2D 效果.html`.
- Copied the source's three `drop` layers, radial opacity gradient, `wave` displacement, and `cornerRadii` morph into `DashboardSectionCards.vue`. The drops are scaled to each step icon and keep the source's animated near-round perimeter; existing blue, purple, and orange step palettes remain.
- Each step receives independent random initial phases and slightly different speeds; the nine paint layers share one animation frame loop, which is cancelled on unmount and paused for Reduced Motion.
- Kept only the source radial gradient. A later-added solid color layer made the rounded drop boxes read as square tiles, so it was removed; the original scaled sizes and offsets are restored.
- Card hover darkens its purple surface without a border, shadow, or card displacement. Existing routes and keyboard handling remain in place.
- Real browser checks: 1680 × 918 light Dashboard screenshot; all nine drops rendered; one drop's position changed after 400 ms; with Reduced Motion it remained fixed over 400 ms; at 390 × 845, `scrollWidth` equaled the 390 px viewport.
- Static checks: `corepack pnpm@11.7.0 build`, targeted ESLint, and `git diff --check` passed. Vite still reports the existing large-chunk advisory.
- No screenshot was captured for the latest correction; visual acceptance is by the user.

Visual sign-off for this revised icon effect remains with the user.

## Review center evidence-first desk · 2026-10-02

final result: passed

### Evidence

- Selected direction: `output/design-references/review-evidence-first.png` (option 2).
- Desktop implementation: `output/visual-assets/pages/review-implemented-1440x810.png`.
- Mobile implementation: `output/visual-assets/pages/review-implemented-390x844.png`.
- Normalized side-by-side review: `output/visual-assets/qa/review-evidence-comparison.png`.
- Reference normalized to 1440 × 810; implementation captured at 1440 × 810 CSS px and mobile at 390 × 844 CSS px.

### Implementation

- Replaced the bubble queue with an evidence-first source reader and candidate inspector, retaining existing review decisions, candidate editing, bulk approval, and keyboard shortcuts.
- Moved pending count, completion progress, candidate navigation, and bulk approval into one compact header row.
- Connected the source pane to actual parsed resource segments through an authenticated read-only endpoint. Exact evidence is highlighted only when the stored quote matches the parsed segment; unmatched evidence stays separately labeled.
- Added source file and section context to the inspector and kept the real resource open action.

### Browser review

- Desktop measured at x=212, y=154, width=1208, height=636; source pane 761px, gap 14px, inspector 433px. The global app search/theme/account controls remain visible, which places the workbench 28px below the generated reference's content start.
- Mobile cards stack at 390px; `documentElement.scrollWidth` equals 390px with no horizontal overflow.
- Navigated through all five pending candidates and back to the first. Opened the candidate edit dialog and closed it with Escape; a real-keypress check confirmed focus returned to the details trigger.
- No review decision was submitted, so local candidate state remains unchanged. Browser page-error output was empty after clearing prior logs.

### Intentional data differences

- The local candidate is `优先队列`, while the generated reference illustrates Dijkstra. The local parsed source segment contains 132 characters and its stored evidence quote does not match it exactly. The UI shows the real parsed text and marks the unmatched quote as candidate evidence instead of inventing a longer source passage.
- No automated test suite was run.

## Learning path vertical route · 2026-10-02

final result: passed

### Evidence

- Selected direction: `output/design-references/learning-path-option-1.png` (option 1).
- Desktop implementation: `output/visual-assets/pages/learning-path-option1-1440x810.png`.
- Mobile implementation: `output/visual-assets/pages/learning-path-option1-390x844.png`.
- Full-view comparison: `output/visual-assets/qa/learning-path-option1-comparison.png` (reference left, implementation right).
- Source image: 1672 × 941 px, normalized to 1440 × 810 without cropping. Desktop browser viewport: 1440 × 810; mobile: 390 × 844 CSS px.
- Runtime state: authenticated local admin, route `/learning-path/19`, course `数据库系统原理` (course 2), target `分组与聚合` (node 19), four path nodes, three prerequisites, two chapters.

### Implementation

- Replaced the narrow timeline plus preparation rail with one full-width, ordered route and a connected vertical spine. Each node keeps its existing detail route; the final target receives the blue treatment.
- Promoted the actual course name into the page title. When the course is not already in Pinia, the page reads its detail directly without changing the active sidebar course.
- Kept the overview truthful to the available data: it displays the route length and prerequisite/chapter counts. The generated reference's `0/4` completion ring was not copied because the product does not track completion here.
- Updated the loading skeleton to follow the same two-part overview and four-step route structure.
- Kept local API node names and descriptions; copy can differ from the generated illustration while preserving actual course data.

### Browser review

- Desktop: header x=224, y=64, width=1184; overview x=224, y=125, width=1184, height=207; route summary x=926, width=482; first node row y=355 and final row ends at y=798. All four steps are visible at 1440 × 810; no horizontal overflow.
- Mobile: 390 × 844 CSS px; `documentElement.scrollWidth` is 390px. The overview stacks above the route and step text wraps without horizontal clipping.
- Verified the first route row navigates to `/nodes/16` and browser back restores `/learning-path/19` with all four steps.
- Toggled the saved-path state on and off; its original empty local-storage state was restored. Exported the route and confirmed the downloaded UTF-8 file contains the four ordered nodes.
- Confirmed the step markers render as true circles even inside the shared squircle link surface. Browser page-error output was empty.

### Findings and iteration

- **[P1, resolved] Route content was compressed into the right column and stopped after two visible nodes.** Removed the secondary rail and let the route span the work area; the complete four-step path now fits the 16:9 viewport.
- **[P1, resolved] Course context was missing when navigating directly to a node path.** Load the corresponding course title as an optional detail lookup while leaving course selection untouched.
- **[P2, resolved] Number markers inherited the shared link's squircle shape.** Explicitly set round corners on the circular route markers and visually confirmed all four markers in the final screenshot.
- **[P2, resolved] The loading state retained the obsolete two-column composition.** Rebuilt it to mirror the final route structure.

### Validation

- `corepack pnpm build`, targeted ESLint, `pnpm lint:styles`, and `git diff --check` passed. The production build retains the existing 1,265.70 kB `KnowledgeGraph` chunk advisory.
- `pnpm check:tokens` has no Learning Path token references remaining, but still reports unrelated Review CSS references at `review.css:649, 669, 675, 696` (`--swiss-font-sans` and a literal radius).
- No automated test suite was run.

### Iteration history

1. Compared the initial route page against the selected option. Its small page title, separate guide rail, and compressed timeline did not match the selected layout.
2. Rebuilt the page around the course identity, compact route summary, and full-width vertical path; tuned the desktop row spacing to fill the viewport and retained a stacked mobile layout.
3. Corrected selectors for the routed-page shell after checking the live `data-dashboard-route="false"` state, then corrected the marker shape inherited from the shared card link.
4. Re-captured desktop and mobile, produced a normalized side-by-side comparison, and checked route navigation, saved-state restoration, and export.

## Intelligent search · direction 1 · 2026-10-03

final result: passed

### Evidence

- Selected visual source: `/workspace/generated_images/exec-bd8dfb1c-e357-432a-8136-0cc60370b191.png` (option 1).
- Source size: 1672 × 941 px, normalized to 1440 × 810 without cropping. Implementation: `output/visual-assets/pages/search-option1-implemented-1440x810.png`, captured at 1440 × 810 CSS px and device scale factor 1.
- Full comparison: `output/visual-assets/qa/search-option1-full-comparison.png` (source left, implementation right).
- Focused workspace comparison: `output/visual-assets/qa/search-option1-workspace-comparison.png`.
- Responsive capture: `output/visual-assets/pages/search-option1-implemented-390x844.png`.
- State: light theme, `/search?q=Dijkstra`, active course `数据结构与算法`, one algorithm result, three preview nodes and two relations.

### Implementation

- Matched the selected composition with a wider graph column, a shared-height results panel, a more prominent query bar, and roomier result typography and spacing.
- Kept the existing shell, warm dotted canvas, serif display voice, graph renderer, result navigation, filters, and empty/error/loading states.
- Aligned the initial search scope with the course already active in the sidebar. Previously a direct Dijkstra search defaulted to the most populated course and returned no match until the user changed scope.

### Browser review

- Captured in Chromium through Playwright against the local API and its existing course data. Desktop content begins at x=224, y=332; the results panel is 720 × 450 px and graph panel is 450 × 450 px. The graph canvas is 408 × 290 px and the result card is 678 × 129 px.
- Changed the result type to `算法（1）`; the matching result remained visible. Opened the Dijkstra result and confirmed navigation to `/nodes/8`.
- At 390 × 844, the panels stack and `documentElement.scrollWidth` remains 390 px. No browser page or console errors were recorded.

### Fidelity review

- Typography keeps the reference’s serif heading and clear title, context, and description hierarchy. The result card’s final 129 px height closely matches the normalized reference.
- Spacing and layout preserve the 1.6:1 results-to-graph balance, aligned panel bounds, and generous canvas; the panel top matches the reference at y=332.
- Colors continue to use the existing warm surface and navy/blue graph palette. No new raster assets were required; the graph remains an interactive rendered graph.
- Copy and data use the actual `Dijkstra 算法` course record and its real description.

### Findings and iteration

- **[P2, resolved]** The first capture had no containing results panel and gave the graph too little width. Added the outlined white results surface and changed the grid to the selected 1.6:1 balance; the final panel widths are 720 px and 450 px.
- **[P2, resolved]** The first result card was too compact and sat above the reference’s reading rhythm. Increased result-card padding and inter-section spacing; the final card is 129 px tall and begins at y=487, within 6 px of the normalized source.
- **[P2, resolved]** The page’s default course could disagree with the sidebar’s active course. It now follows the active course, and a direct Dijkstra URL shows the matching result.
- **[P3, follow-up]** The shared sidebar is slightly narrower than the generated source after normalization; it is retained to match the rest of the existing application shell.

### Validation

- `pnpm build`, targeted ESLint, `pnpm lint:styles`, and `git diff --check` passed. Vite retains its existing large-chunk advisory for `KnowledgeGraph`.
- `pnpm check:tokens` still reports four unrelated existing issues in `src/styles/domains/review.css` (three undefined `--swiss-font-sans` references and one literal radius). No Search page token issue was reported.
- No automated test suite was run.

## Account settings · selected direction 2 · 2026-10-03

final result: passed

### Evidence

- Selected visual source: `output/design-references/selected/profile-settings-option-2.png`.
- Normalized source: `output/visual-assets/qa/profile-settings-reference-1440x810.png`.
- Desktop implementation: `output/visual-assets/pages/profile-option2-implemented-1440x810.png`.
- Mobile implementation: `output/visual-assets/pages/profile-option2-implemented-390x844.png`.
- Full comparison: `output/visual-assets/qa/profile-settings-comparison-final.png` (source left, implementation right).
- Focused settings comparison: `output/visual-assets/qa/profile-settings-panel-comparison-final.png`.
- Focused account comparison: `output/visual-assets/qa/profile-summary-comparison-final.png`.
- The source image is 1672 × 941 px and was downsampled to 1440 × 810 for comparison, preserving its 16:9 frame. The implementation was captured at a 1440 × 810 CSS viewport and device scale factor 1.
- State: authenticated local admin at `/profile`, light theme selected, course `数据结构与算法 / CS-204` active. Current account copy and dates come from local account data.

### Implementation

- Reorganized the page into the selected two-column layout: an account summary on the left and the three existing settings groups on the right.
- Retained the theme tabs, permission summary and user-management link, and logout behavior. Reused the existing workbench shell, product palette, serif display typography, Tabler icons, and account data.
- Added responsive stacking for narrow screens and kept the theme control readable without horizontal overflow.

### Browser review

- Captured the rendered page in Chromium through Playwright. The desktop layout measures x=224, y=192, width=1184, height=538; the account column is 332 × 538 px and the settings column is 840 × 538 px. The normalized source uses matching x/y positions and differs by at most about 1 px in the panel bounds.
- The page fits the 1440 × 810 viewport with `scrollWidth` equal to 1440. The mobile capture at 390 × 844 has `scrollWidth` equal to 390 px and no horizontal overflow.
- Switched to dark mode and back to light mode; confirmed the selected tab and root theme state. The user-management link navigates to `/users`; the logout action navigates to `/login` and clears the local login token.
- Checked browser page and console errors; none were reported.

### Fidelity review

- Typography uses the existing Chinese serif display voice and sans-serif UI. Computed sizes are 40 px for the page title, 20 px for section headings, and 14 px for supporting copy. Status badges are 24 px high; the account monogram remains circular under the app's shared squircle rules.
- Spacing and layout match the selected two-column balance and 16:9 panel bounds. The account and settings surfaces share the same alignment, border, radius, and light-paper treatment.
- Colors continue to use the workbench tokens: warm ivory canvas and sidebar, white surfaces, navy ink, steel-blue selection, and muted green account status. Existing logo and shell assets are reused; the page needs no new raster artwork.
- Copy remains Chinese and displays the actual account name, email, role, status, and join date.

### Findings and iteration

- **[P1, resolved]** The first capture exposed a legacy `.profile-account-summary` rule that made the account column span the full grid and collapsed the settings column. Renamed the new surface class to avoid the legacy selector; the next capture restored the intended two-column layout.
- **[P2, resolved]** Generic app-shell typography rules overrode the page's section type scale. Raised the profile selectors' specificity and confirmed the computed title, section, and body sizes in Chromium.
- **[P2, resolved]** The shared continuous-corner rule turned the monogram into a squircle. Added the round-shape utility and confirmed the avatar uses round corners.
- **[P2, resolved]** The first pass placed the cards too high and made action controls too small. Tuned the layout gap, row rhythm, badge height, and action size to align the final panels with the normalized source.
- **[P3, follow-up]** The selected source repeats the permission summary in both columns. The implementation retains the same copy to match that source; removing one occurrence would make a later content-polish pass cleaner.
- No actionable P0, P1, or P2 differences remain in the final full-view and focused comparisons.

### Validation

- `pnpm build`, targeted ESLint, targeted Stylelint, and `git diff --check` passed. The production build retains the existing large-chunk advisory for `KnowledgeGraph`.
- `pnpm check:tokens` continues to report four unrelated issues in `src/styles/domains/review.css` (three undefined `--swiss-font-sans` references and one literal radius). No profile-page token issue was reported.
- No automated test suite was run.

## User management · selected direction 3 · 2026-10-03

final result: passed

### Evidence

- Selected visual source: `output/design-references/selected/user-management-option-3.png` (third generated image in the preceding ideation set).
- Normalized source: `output/visual-assets/qa/user-management-reference-1440x810.png`. The 1672 × 941 source was resized to 1440 × 810 with its near-identical 16:9 ratio preserved.
- Desktop implementation: `output/visual-assets/pages/users-option3-implemented-1440x810.png`, Chromium capture at 1440 × 810 CSS px and device scale factor 1.
- Mobile implementation: `output/visual-assets/pages/users-option3-implemented-390x844.png`, captured at 390 × 844 CSS px and device scale factor 1.
- Full comparison: `output/visual-assets/qa/user-management-option3-comparison-final.png` (normalized source left, implementation right).
- Focused directory comparison: `output/visual-assets/qa/user-management-option3-table-comparison-final.png`.
- State: authenticated local admin on `/users`, light theme, six local development accounts (two admins and four learners), all active.

### Implementation

- Removed the separate metrics strip and page-header access badge to match the selected directory-first composition.
- Grouped the live account list into collapsible administrator and learner sections. Counts are calculated from the current filtered page; the existing role selector, search, pagination, role-change and status-change confirmation flows remain connected.
- Reworked the loading skeleton to follow the grouped-table structure and carried role grouping to the mobile list layout.
- Added four sample accounts to the local development SQLite database, consistent with the earlier request for more realistic test data. These use `example.com` addresses and randomly generated password hashes; no backend source or API was changed.
- Kept the existing app shell, warm dotted canvas, Chinese serif display style, Tabler icons, status tokens, and current account safety rules.

### Browser review

- The desktop directory surface measures x=224, y=178, width=1184, height=609 px and fits inside the 1440 × 810 viewport. The normalized source panel begins around y=182 and ends around y=793; the implementation is within 6 px of those panel bounds.
- The 390 × 844 mobile capture has a 390 px document width, no horizontal overflow, and stacks the account details in two collapsible groups.
- Collapsed and expanded both role groups at desktop and mobile widths; selected the administrator role filter; searched for `tester`; opened and dismissed a role-change sheet; and confirmed the current admin's actions remain disabled.
- No browser page or console errors were recorded.

### Fidelity review

- **Typography:** The page title computes to 40 px SimSun with 44.8 px line height; the directory heading is 18 px SimSun; table copy is 14 px Microsoft YaHei. The hierarchy and Chinese serif/sans pairing follow the source and existing app.
- **Spacing and layout:** The page keeps the reference's single broad directory surface, shared column alignment, section bars, row rhythm, and 16:9 framing. The desktop document height is exactly 810 px.
- **Colors and tokens:** Existing warm sand, dotted ivory, white surface, navy, steel blue, and muted green tokens remain in use; group headers use a soft muted surface.
- **Image quality:** The existing product logo and Tabler icon library are reused. The design has no custom decorative raster assets.
- **Copy and content:** The page retains Chinese navigation, table labels, role names, current-account marker, and existing action text. The six demo users have plausible dates anchored to 2026-10-03.

### Findings and iteration

- **[P2, resolved]** The first implementation still showed a separate metrics strip and access badge. Removed them and made role groups the table's primary hierarchy.
- **[P2, resolved]** The first browser capture contained only the two existing accounts and left the selected design's six-row directory visibly sparse. Added four local development sample accounts, reaching the intended 2/4 role distribution.
- **[P2, resolved]** The initial six-row desktop capture extended to 855 px and clipped the bottom of the card in an 810 px viewport. Corrected the page-specific spacing selector and reduced the directory header/footer padding; the final document now fits the viewport.
- No actionable P0, P1, or P2 differences remain in the final full-view and focused comparisons.
- **[P3, follow-up]** The sample accounts are local UI test records with randomized password hashes, intended for account-management states rather than signing in as those sample users.

### Validation

- Production build, targeted ESLint, targeted Stylelint, and `git diff --check` passed. The build retains the existing large-chunk advisory for `KnowledgeGraph`.
- `pnpm check:tokens` still reports four existing issues in `src/styles/domains/review.css` (three undefined `--swiss-font-sans` references and one literal radius). No Users-page token issue was reported.
- No automated test suite was run.

final result: passed

### User management annotation refinement · 2026-10-03

- Matched the directory search and role selector to 168 × 44 px on desktop, using shared domain tokens. On the 390 px mobile viewport, both controls expand evenly to 300 × 44 px.
- Changed the administrator and learner group headings to the existing Chinese serif face at 18 px with 24.3 px line height; the resulting desktop group rows remain about 40 px high.
- Desktop capture: `output/visual-assets/pages/users-annotation-adjusted-1440x810.png` (1440 × 810). Mobile capture: `output/visual-assets/pages/users-annotation-adjusted-390x844.png`; document width remains 390 px with no horizontal overflow. Chromium reported no page errors.
- Targeted ESLint, Stylelint, production build, and `git diff --check` passed. Build retains the existing large-chunk advisory for `KnowledgeGraph`.
- `pnpm check:tokens` still fails on four pre-existing issues in `src/styles/domains/review.css` (three undefined `--swiss-font-sans` references and one literal radius); the changed Users styles introduce no reported token issue.
- No automated test suite was run.

final result: passed
