# Product Design image-to-code QA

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
