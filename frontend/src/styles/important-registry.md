# CSS `!important` registry

This is the inventory for deliberate CSS overrides. Paths are relative to `frontend/`; counts
cover CSS files and Vue SFC style blocks, excluding comments. `pnpm lint:styles` checks the ledger
against source. Counts are not targets to preserve. Remove each entry when its owner can express
the behavior through normal cascade or a dedicated accessibility boundary.

## Owned modules

| File | Count | Current reason | Removal condition |
| --- | ---: | --- | --- |
| `src/components/ui/liquid-button/LiquidButton.vue` | 2 | The liquid-glass component must suppress its inherited text shadow in both button states. | Remove after the underlying material no longer introduces a text shadow, then verify resting and active states. |
| `src/components/vuebits/HoldButton.vue` | 8 | Upstream reduced-motion block: it must beat the Tailwind arbitrary-value transforms, transitions and clip-path animation the component sets on the same elements. | Remove after the component exposes a reduced-motion variant without utility-class transitions, then verify hold, release and done states. |
| `src/styles/foundation.css` | 1 | The `corner-shape: round` fallback must win inside the explicit squircle exclusion list. | Replace with the final squircle fallback strategy and verify excluded controls in both themes. |
| `src/styles/shared/accessibility.css` | 6 | Reduced-motion preferences must override component transition and animation declarations. | Keep only if the reduced-motion audit proves a component-level rule can otherwise win; prefer a dedicated accessibility layer. |
| `src/styles/domains/graph.css` | 7 | G6-generated canvas and mini-map dimensions still need explicit sizing precedence. | Replace the remaining overrides with renderer-owned dimensions, then verify resize, fullscreen, mobile canvas, and mini-map states. |
| `src/styles/shared/scroll-lock.css` | 2 | Overlay scroll-lock compensation otherwise shifts the page when dialogs, sheets, selects, or the mobile sidebar open. | Remove after verifying those overlays no longer shift the workspace without document-level compensation. |

No new `!important` declarations may be added without a matching entry here. Third-party or
browser-compatibility exceptions must be annotated at the owning rule and kept separate from
business-state overrides.

Node reading-workspace migration: flow/column/section/resource-row layout now belongs to
`domains/node.css`. The obsolete wrapper-descendant button selectors and compatibility layout
rules were removed; no force declaration was added to the domain. Browser acceptance is pending.

Authentication migration: `AuthShell.vue` consumes `auth.css` and existing auth/shared tokens.
Auth layout/material/type selectors were retired from compatibility styles; `auth.css` has no
force declarations. Sheet/file-picker base styles belong to `primitives.css`, graph filters to
`domains/graph.css`. Visual acceptance remains pending.
