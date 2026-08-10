# AI Course KG Chrome Audit

- Date: 2026-08-09
- Browser: Google Chrome through the Codex browser extension
- Viewport: 1552 x 806 CSS pixels, device scale factor 1.65
- Scope: login, dashboard, course detail, Review, graph, node detail, search, learning path, course management, user management

## Screenshots

1. `00-login.png` — login page
2. `01-dashboard.png` — dashboard
3. `02-course-detail.png` — course resources and extraction tasks
4. `03-review.png` — Review queue
5. `03-review-detail.png` — Review edit drawer
6. `04-graph.png` — knowledge graph
7. `05-node-detail.png` — node detail
8. `06-search-empty.png` — search empty state
9. `07-search-results.png` — keyword search results
10. `08-learning-path.png` — learning path
11. `09-courses.png` — course management
12. `10-users.png` — user management

## Findings

- Strong visual consistency across the desktop pages: shared blue accent, pale glass surfaces, rounded cards, clear left navigation, and consistent action hierarchy.
- No horizontal overflow was found at 1552 x 806 on the audited routes.
- Dashboard, course detail, Review, search, and learning path all expose clear loading-free states with named controls.
- Course detail shows link, PPTX, and video resources while the upload copy and file picker only advertise TXT, DOCX, and PDF. The support boundary is inconsistent.
- The global `审核中心` link points to `/courses/1#extraction`, not the Review route. Chrome logged Vue Router warning R0042 because the `#resources` selector was not found by `scrollBehavior`.
- Graph node-list buttons are visible and named, but clicking `选择知识点：机器学习（概念）` left the detail panel on `人工智能`. The accessible selection path did not update the detail state.
- Node detail resource actions are labelled preview/access/play but route only to `/courses/1#resources`.
- Learning path marking changes to `已标记`, then resets to `标记路径` after reload; no persistence.
- Search is visually clear and keyword search works. This run did not observe an intent-search mode or LLM intent result.
- User management supports role changes but shows no account enable/disable action.

## Limits

- Only the desktop viewport was audited. Mobile, keyboard-only navigation, screen-reader output, and full contrast measurement remain unverified.
- No destructive actions, uploads, extraction starts, candidate approvals, role changes, or course creation were submitted.
