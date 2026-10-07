# Frontend motion standard

Motion's official Vue docs organize animation by scene: gesture props for hover/press/drag, `AnimatePresence` for removed or keyed content, `layout`/`layoutId` for actual geometry changes, `whileInView`/`useInView` for viewport entry, and `useScroll` for scroll-linked values. They explain tween timing/easing and spring physics; they do not prescribe a universal scale or duration for every component. This project chooses the visual values by scene and keeps them in `styles/tokens/motion.css`.

Motion is the default for interaction gestures, component entry/exit, and coordinated layout continuity. CSS may keep an existing isolated hover transition or color-only state change when CSS already owns that component state; do not animate the same property through both CSS and Motion. Loading states use the shared spinner; the interface does not render skeleton placeholders. The graph canvas keeps its G6 camera animation.

| Scene | Use | Project rule |
| --- | --- | --- |
| Button or navigation press | Motion `whilePress`; use `useAnimate` only where a Reka primitive must keep its existing DOM element | Press only; scale to 0.98 for 100 ms, then return over 150 ms. Hover stays color-only. |
| Global search trigger | No press transform; preserve the shared dialog transition | Keep the trigger visually anchored so the more meaningful search-panel motion remains the focus. |
| Card hover | Motion `whileHover`; use one shared `useAnimate` handler only where a custom card cannot be motion-wrapped | At most 2 px lift or 3 px arrow travel; 150 ms ease-out. |
| Desktop sidebar collapse | Motion `layout` on the sidebar gap and fixed panel; mobile uses the shared sheet motion | 220 ms ease-out. Keep the sidebar DOM and content state under Reka UI. |
| Disclosure group toggle | Motion rotation on the chevron | Rotate 90° over 150 ms; keep row visibility and keyboard behavior under the component. |
| Search result hover | Keep the isolated arrow hover transition in CSS | Arrow travels at most 3 px over 150 ms; no row scale or lift. |
| Menu, tooltip, dialog | Shared `MotionSurface` | Fade plus a short 3–6 px offset. No scale pop or spring. Tooltip 100 ms; menu/dialog 150–220 ms. |
| Sheet | Shared `MotionSurface` | Move along the sheet's entry edge; fade its overlay separately. 220 ms ease-out, no overshoot. |
| Tab selection | Motion `layout` for the indicator; a small fade/offset for newly mounted content | 150 ms ease-out. Keep inactive panel visibility and keyboard behavior under Reka UI. |
| Review candidate accepted/rejected | `AnimatePresence` on stable candidate keys; `layout` for the remaining stack | Fade and a short directional exit (24 px max), 180 ms. Previous/next detail selection moves at most 12 px over 150 ms. A button decision is not treated as a swipe: no rotation or throw. |
| Morphing course actions menu | Motion `layout`/`layoutId` for the real size and active-indicator changes | 220 ms for the surface, 150 ms for the indicator; items fade together without a stagger. |
| Progress and checkbox state | Motion value transition on the progress value; fade the check mark | Progress 220 ms; check mark 100 ms, with no scale or rotation. |
| Scroll reveal | Motion `whileInView` for a visual reveal; `useInView` when visibility should trigger application state | Only reveal content when entering the viewport once; no page-wide or repeated cascade. No current screen needs this. |
| Scroll-linked effect | Motion `useScroll` with motion values | Reserve for a value that should continuously track scrolling; no current screen needs parallax or scroll scrubbing. |
| Route/page change | Motion `useAnimate` on the stable route viewport | Enter from a 16 px horizontal offset with a fade over 180 ms using the shared ease-out; keep the viewport and router outlet mounted so a new click interrupts the current animation immediately. If a destination shows a page-level loading state, animate its ready content after loading completes rather than spending the entrance on the loader. |

Use a spring only when an interaction is directly manipulated and its release should continue from the gesture's velocity. Motion documents physics springs as carrying current velocity; ordinary click-driven state changes use the project's duration/easing transitions. The existing glass-bubble canvas keeps its local pointer-follow damper, while no regular DOM interaction needs a Motion spring. GSAP is not added: there is no current pinned, scrubbed, or multi-step timeline scene that needs ScrollTrigger or timeline orchestration; use Motion's `useScroll`/`whileInView` if such a scene is added.

When `prefers-reduced-motion` is enabled, skip translation and scale changes and make Motion transitions immediate. Keep the existing glass-bubble and G6 canvas loops in their own renderers. The CSS animation in `shared/motion.css` is only a non-visual presence bridge so Reka keeps a closing portal mounted while Motion finishes its exit.

Official references: [Motion for Vue gestures](https://motion.dev/docs/vue-gestures), [AnimatePresence](https://motion.dev/docs/vue-animate-presence), [Vue layout animations](https://motion.dev/docs/vue-layout-animations), [Motion for Vue scroll animations](https://motion.dev/docs/vue-scroll-animations), [useInView](https://motion.dev/docs/vue-use-in-view), [useScroll](https://motion.dev/docs/vue-use-scroll), and [Motion animation types](https://motion.dev/docs/animate).
