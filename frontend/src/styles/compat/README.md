# Legacy compatibility styles

These files are a temporary migration boundary for rules that were previously appended to
`src/style.css` or `src/styles/task-canvases.css`. They preserve the old cascade while the
domain modules are consolidated.

The current `!important` inventory is maintained in
[`important-registry.md`](./important-registry.md). An entry is not permission to add more
overrides: it records the selector boundary, why normal cascade is currently insufficient,
and the concrete migration condition for removing it.

Rules for this directory:

- Do not add new selectors or visual values here.
- Move a rule to `foundation`, `tokens`, `shell`, `primitives`, or the owning domain module
  when the owning component is changed.
- Remove an entire compat section only after `build`, targeted tests, and route-level visual
  checks confirm that no selector is still needed.
- Keep the numbered import order in `src/styles/index.css` stable until the section is removed.
- Do not move an `!important` into compat without adding or updating its registry entry.
