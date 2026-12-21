# Minimal glass interface

## Objective
Adapt the existing HERMES interface to a restrained, minimalist glassmorphism style without changing the numerical engine, Spanish UI copy, controls or workflows.

## Scope and constraints
- User requested minimalist styling such as CSS glassmorphism.
- Keep the existing light academic green identity, readable equations and opaque graph surfaces.
- Use local CSS only: no libraries, downloads, fonts, network requests or remote operations.
- Preserve keyboard focus, hidden state, reduced motion, mobile stacking and print readability.
- Provide a solid-background fallback when backdrop filtering is unsupported; respect forced colors and increased contrast.
- Real-browser inspection remains unavailable after the prior browser-policy block. Do not bypass it with a server, headless tool or alternate surface; report this proof gap.

## Tasks
- [x] G1: implement cohesive glass styling and regression checks for appearance safeguards and unchanged application behavior.
- [x] G2: verify results, record evidence and the work-unit commit, and report remaining visual validation limits.

## Route and checks
Route: delegated writer; new design decisions and reading that prepares styling. No SDD.
Strict TDD: enabled by current AGENTS instructions. Runner: `node --test`; add and observe failing design safeguards before CSS changes, then GREEN.
Checks: direct existing test files for individual counts, new design tests, `git diff --check`, structural CSS/HTML readback. Do not claim screenshot, real-browser contrast/layout or mobile verification.
Forecast: one cohesive stylesheet adaptation with lightweight safeguards/documentation; approximately 300–450 authored changed lines. This is a forecast, not a line cap or reason to compress code.
Delivery: local work-unit commit on `style/minimal-glass-ui`; no push or PR. Review mode is globally on; the previous candidate-only decline does not apply to this new candidate. Parent assesses native review applicability after commit.
Base: `644a0a50b849059ca8b5d040adf3831480c27d7d`.
Acceptance: less visual clutter, consistent radii/spacing, restrained glass surfaces and no JS/numerical changes; fallback and accessibility styles present and regression tests pass.
Rollback: revert the styling work-unit and its design test/documentation only, preserving all simulator functionality.
## Implementation and evidence
- G1: cohesive replacement of the compact stylesheet. Light mint/slate static background, light header/badge, restrained glass panels, consistent spacing and controls, distinct stage accents and underlined current step. No HTML, script, math or copy changes.
- Solid panels precede the optional standard/WebKit backdrop-filter feature query. Scientific surfaces and inputs remain opaque. Increased contrast/reduced transparency, forced colors, reduced motion and print receive explicit rules. Sidebar remains naturally scrollable rather than sticky or height-clipped.
- Strict TDD RED: `node --test estilo.test.js` before the CSS edit: 4 tests, 0 passed, 4 failed. GREEN after edit: 4 passed, 0 failed. Source safeguards do not prove computed CSS, rendering, contrast or WCAG compliance.
- Existing focused checks: `node interfaz.test.js`: 14 passed; `node motor-numerico.test.js`: 12 passed; `node motor.test.js`: 7 passed. All had 0 failures.
- Aggregate: `node --test`: 37 passed, 0 failed, 0 skipped. `git diff --check`: clean.
- Structural readback: existing selector coverage retained, hidden rule present, no external resources or JavaScript edits. Runtime harness: existing VM/DOM functional tests passed; real graphical runtime unavailable under the browser-policy restriction. No CSS parser was installed or claimed.
- G2 closes available source/functional checks only. V1 real-browser desktop/mobile/keyboard/rendered contrast and V2 heavy statistical profiles remain pending; no visual inspection or screenshot is claimed. Statistical behavior is unchanged by this CSS-only implementation.
- Rollback boundary: revert this work unit's stylesheet, style tests and tracking document; numerical engine and application scripts remain untouched.
- Work-unit commit: prepared with this document and its tests; exact identity to be recorded by parent after commit (self-referential commit hash cannot be embedded in the same commit).
- Next step: parent structural spot check, memory mirror synchronization and native risk assessment; no merge, push or review was run by the writer.

## Parent verification
- Work-unit commit: `92a2990` (`style(ui): adopt restrained accessible glass surfaces`), 317 authored changed lines.
- Parent reran `node --test estilo.test.js`: 4 passed, 0 failed; structural stylesheet/test/document readback completed.
- Native assessment against `644a0a5`: medium risk, `review_due: false`, `review_due_reason: under_budget`. No review approval is claimed; global mode remains enabled and this range stays pending for future slice assessment.
- The local delivery contains styling and its source safeguards only; real-browser proof remains pending. No remote operation or dependency installation.
