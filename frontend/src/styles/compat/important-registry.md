# CSS `!important` registry

This is the deliberate migration ledger for the remaining CSS overrides. Counts are the
number of `!important` tokens reported by `pnpm report:complexity`, not a target to preserve.
The goal is to remove each entry once its owner has enough cascade specificity or an explicit
layer boundary.

## Owned modules

| File | Count | Current reason | Removal condition |
| --- | ---: | --- | --- |
| `foundation.css` | 1 | The `corner-shape: round` fallback must win inside the explicit squircle exclusion list. | Replace with the final squircle fallback strategy and verify excluded controls in both themes. |
| `shared/accessibility.css` | 3 | Reduced-motion preferences must override component transition and animation declarations. | Keep only if the reduced-motion audit proves a component-level rule can otherwise win; prefer a dedicated accessibility layer. |
| `domains/dashboard-home-layout.css` | 21 | Homepage canvas/material and layout contracts still win against legacy unlayered utilities and generated styles. | Replace the remaining force rules with owner-scoped contracts/layers and verify the accepted homepage in both themes and responsive sizes. |
| `domains/graph.css` | 15 | Canvas sizing, fullscreen sizing, graph controls, and the mini-map must override utility classes and G6-generated dimensions. | Move the graph domain after utilities in the cascade, then verify resize, fullscreen, mobile canvas, and mini-map states. |
| `domains/node.css` | 3 | Mobile metadata layout and semantic node-link color currently compete with utility classes; the mobile metadata rule now lives with its owner. | Replace with owner-scoped classes or a domain layer and verify mobile node details. |
| `domains/search.css` | 2 | The embedded graph has to keep its fixed canvas height against generic graph sizing. | Give the embedded graph an owner-scoped sizing contract and verify search results plus empty state. |

## Legacy compatibility modules

These entries are retained only because the first split intentionally preserves the old
unlayered cascade. They are not new business styling and must move to the owner during the
next visual-parity pass.

| File | Count | Boundary / reason | Removal condition |
| --- | ---: | --- | --- |
| `compat/task-surfaces.css` | 131 | Legacy task-canvas surface and utility conflicts across resource, extraction, review, graph, path, node, profile, and users surfaces. | Migrate each surface group to its domain module and verify all listed routes. |
| `compat/01-compositions.css` | 12 | Legacy composition, graph container, and dark surface corrections that still follow the old append order. | Remove after graph and cross-domain composition checks. |
| `compat/02-shell-and-domain-tweaks.css` | 9 | Historical shell, tab, and responsive corrections. | Remove after shell and route-level parity checks. |
| `compat/03-dashboard-parity.css` | 3 | Dashboard reference parity corrections. | Move to dashboard/reference owner after reference and dashboard screenshots agree. |
| `compat/04-workspace-system.css` | 1 | Legacy workspace visibility correction. | Remove when the workspace owner exposes the same state without an override. |
| `compat/06-application-system.css` | 3 | Historical application surface resets. | Remove after the owning shared primitives have explicit reset contracts. |
| `compat/07-reference-and-workbench.css` | 2 | Reference/workbench spacing corrections. | Keep reference-only exceptions isolated, then remove app-side copies. |
| `compat/11-routed-pages.css` | 12 | Historical routed-page and graph/reference responsive overrides. | Migrate by domain after all routed page states are checked. |
| `compat/12-home-and-chrome.css` | 5 | Homepage and page-chrome compatibility corrections. | Move the final homepage spacing/chrome rules into shell and dashboard owners. |

No new `!important` declarations may be added without a matching entry here. Third-party or
browser-compatibility exceptions must be annotated at the owning rule and kept separate from
business-state overrides.

Node reading-workspace migration: flow/column/section/resource-row layout now belongs to
`domains/node.css`. The obsolete wrapper-descendant button selectors and compat layout
rules were removed; no force declaration was added to the domain. Browser acceptance is pending.

Authentication migration: `AuthShell.vue` consumes `auth.css` and existing auth/shared tokens.
Auth layout/material/type selectors were retired from compat; `auth.css` has no force declarations.
Sheet/file-picker base styles belong to `primitives.css`, graph filters to `domains/graph.css`.
Visual acceptance remains pending.
