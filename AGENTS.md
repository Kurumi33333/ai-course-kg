# Project UI Rules

## Progressive Edge Blur

- Progressive blur must use the pure CSS layered approach: one explicitly sized, positioned overlay container with multiple absolutely stacked layers.
- Each layer uses an increasing `backdrop-filter: blur(...)` value and an overlapping `mask-image`/`-webkit-mask-image: linear-gradient(...)` mask to create the gradual transition.
- The overlay must use `pointer-events: none`; interactive controls must remain in a separate higher stacking layer and must not be placed inside the blur layer.
- Use this approach for edge blur and content transitions. Do not import the React/Motion `ProgressiveBlur` implementation or add a blur dependency for Vue pages.
- Add a final transparent-to-surface gradient only when needed to hide scroll-induced blur artifacts; do not turn the edge overlay into an opaque header or panel.
- Keep blur strengths, layer count, overlay height, and gradient parameters in `frontend/src/design/tokens.ts`; do not scatter visual magic numbers through page CSS.
- Provide `-webkit-backdrop-filter` and `-webkit-mask-image` fallbacks. Respect reduced-transparency settings and keep a non-blur fallback that does not block interaction.
- Add safe top spacing for content underneath a fixed or sticky edge-blur overlay so page titles are never covered.
