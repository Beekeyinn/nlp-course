# Plan: reactflow + motion + react-three-fiber for subject visualisations

## Request

Use `reactflow`, `motion` and `@react-three/fiber` to visualise each subject of each unit.

## What exists now (research)

| Item | State |
|---|---|
| `@xyflow/react` ^13.1.0 | Installed. Used only by `Flow.jsx` and `Network.jsx`. Every figure goes through them. About 80 of the 156 figure files use Flow, StageFlow or Network. |
| `motion` | Not installed. Added once, removed in DESIGN R35. Section 5 says "The `motion` package is not a dependency". |
| `three`, `@react-three/fiber` | Not installed. No canvas or WebGL anywhere in `app/src`. |
| Figures | 78 migrated subjects (units 1-7), 2 figures each (Intuition + See it) = 156 files. CSS-only animation. Units 8-9 (16 subjects) have migration plans running in parallel. |
| Bundle guard | Entry chunk max 700 kB raw / 215 kB gzip. Rule: no xyflow marker in entry. No per-chunk limit. |
| Tests | jsdom has no canvas or WebGL. No `--use-gl` flags in Playwright. |

## Conflicts with project rules (need your decision)

| Rule | Conflict | Proposed handling |
|---|---|---|
| DESIGN 1.8 / Section 5: motion only L0-L1, max about 320ms, nothing plays by itself, no idle loop | `motion` and 3D make idle loops and orbit easy | Allowed only as drag-driven or Play-driven. No auto-rotate, no ambient motion. Reduced motion draws end state at once. |
| DESIGN Section 5 Tooling: `motion` is not a dependency (R35, dev-console warning) | Re-adding it reverses a recorded decision | Add `motion` only via `LazyMotion` + `m` inside lazy figure chunks. Log a new R-row reversing R35. Check the warning first. |
| DESIGN 7.3: figure needs semantic root, text alternative, keyboard, colours from tokens, redraw on theme flip, reads right with motion removed | A WebGL canvas has no DOM semantics | Every 3D figure has a real DOM twin: `<figure aria-label>`, values listed in words, keyboard rotate/step buttons, static 2D fallback. Colours read from CSS variables at render. |
| DESIGN 9: no gradients, glow, neon | three.js defaults to lighting and shading | Flat unlit materials (`MeshBasicMaterial`), token colours, no lights, no bloom. |
| DESIGN 9: no CDN | none | All three packages bundled by yarn. |
| CLAUDE.md: every number computed from `js/core` | none | 3D scenes take values from `bind` like every other figure. |
| Fixed concept colours (Q blue, K orange, V green, weights purple) | none | Scenes reuse them. |
| Bundle guard | three.js is about 170 kB gzip | Three lives only in lazy figure chunks. Add a "no three marker in entry" test like the xyflow one. |

## Scope options

A. **Everything**: rebuild all 156 figures on the three libraries. Not recommended. About 80 already use xyflow and work. Rewriting them risks 9000+ tests, conflicts with units 8-9 migrations in flight (`Flow.jsx`, `figures.css`, `registry.js`), and 3D adds nothing for most of them.

B. **Targeted (recommended)**: keep xyflow as the one flow library. Add the other two only where they teach better.
- `motion` (LazyMotion `m`): smooth packet moves and heat-bar transitions in Flow/StageFlow, replacing hand CSS `offset-path` code where it is clumsy. Respects Section 5 limits.
- `@react-three/fiber`: drag-to-rotate Intuition figures for genuinely 3D ideas. Candidates (each keeps its existing 2D figure as the fallback and screen-reader twin):
  - `u2-3-3` vector space model (3 axes, document vectors, angle)
  - `u2-4-1` sparse to dense (embedding space)
  - `u2-4-2` Word2Vec CBOW and skip-gram (word points, offsets)
  - `u2-5-1` cosine similarity (angle between two vectors)
  - `u4-2-1` self-attention Q, K, V as vectors, q.k alignment
  - `u4-2-4` sinusoidal positional encoding (position x dimension surface)
- Stay 2D: `u4-2-3` multi-head, `u4-2-5` attention maps, `u4-3-1` masked attention, `u4-4-1` Transformer block, `u7-2-*`.

C. **Pilot only**: one 3D figure (`u2-5-1` cosine similarity) plus `motion` in Flow, then decide. Cheapest way to prove bundle size, tests and accessibility before spending more.

## Your research table, mapped to this repo

| Goal | Your pick | Fit with repo | Verdict |
|---|---|---|---|
| LSTM / RNN gates and unrolling | React Flow | Already installed, already used by `Flow.jsx`. Unit 3 LSTM/GRU figures (`u3-3-*`) use it today. | Keep. Improve only if a gap shows (animated edges via `motion`). |
| Self-attention and tokenization | Motion + SVG | Fits. Hand SVG and CSS today (`u4-2-*`, token figures in units 1 and 7). `motion` gives layout transitions and matrix highlights. | Adopt `motion` in lazy chunks. Reverses R35, needs your OK. |
| 3D word embeddings (Word2Vec) | React Three Fiber | Fits only for rotate-to-inspect. Candidates `u2-4-1`, `u2-4-2`, `u2-5-1`. Needs DOM twin for accessibility. | Pilot on `u2-5-1`, then roll out. |
| Live training / gradient descent | React Konva (canvas) | Not in your original three. Not installed. Canvas has no DOM semantics, so it needs the same DOM twin as 3D. The repo already has `d3-shape` and `d3-scale`, and SVG handles loss curves and weight updates at this data size (tens of points) fine. Konva adds an extra dependency and a second canvas stack to test. | Recommend NOT adding. Use SVG + `d3-shape` + `motion`. Your call (question 6). |

Subject ids for the gradient-descent and training figures still need to be pulled from `js/curriculum.js` before building. Not yet confirmed.

## Recommended plan (B, delivered as C first)

1. **Decide** the open questions below. Log decisions in `DESIGN.md` Section 11 and `DECISIONS.md`.
2. **Foundation (one agent, sequential)**
   - `yarn add motion three @react-three/fiber konva react-konva` (versions chosen against React 19: fiber v9, react-konva v19). No drei unless a named need.
   - New `app/src/figures/canvas/Konva2D.jsx`: lazy `Stage`, token colours from CSS variables, redraw on theme flip, DOM twin and keyboard step controls like Rotate3D, no idle animation loop (draw on input or Play only).
   - New `app/src/figures/three/Scene.jsx`: lazy `Canvas`, `frameloop="demand"` (renders only on input, so no idle loop), flat materials, token colours read from computed CSS variables, redraw on theme flip, context-loss fallback to the 2D twin, `useReduced` honoured (no inertia).
   - New `app/src/figures/three/Rotate3D.jsx`: wraps Scene with DOM twin: `<figure aria-label>`, keyboard rotate buttons (arrow keys, step 15 degrees, 44px targets), "Reset view", values in words via aria-live (muted while dragging, final once, as Section 5).
   - `motion`: add `app/src/figures/motion.js` exporting a `LazyMotion` wrapper with `domAnimation` features; use only `transform` and `opacity`, durations from `--dur-step`; no-op under reduced motion.
3. **Pilot subject** `u2-5-1`: 3D cosine figure + motion on its See-it packet move. Numbers from `bind`.
4. **Tests**
   - vitest: mock `@react-three/fiber` Canvas (render children as null, expose props); test DOM twin, keyboard, announcements, token colour read, reduced motion, context-loss fallback.
   - Playwright: real-chromium spec with `--use-angle=swiftshader` args added to `playwright.app.config.js`; assert the canvas draws (read pixels non-blank), drag changes view, theme flip redraws.
   - Bundle: add three markers to `bundle.test.js`; assert the three chunk is not in entry and loads only on the pilot subject.
5. **Docs**: DESIGN Section 5 Tooling (motion allowed in lazy chunks, 3D rules), 7.3 (3D figures), Section 11 rows, `docs/features/figures-and-flow.md`, new `docs/features/three-figures.md`, `PROJECT_FLOW.md`.
6. **Review**: UX + accessibility review (sonnet xhigh), code review (sonnet xhigh), real-browser check (WebGL pixels, drag, keyboard, 320px, dark theme, reduced motion, context loss).
7. **Roll out** the other five 3D candidates and motion upgrades, one subject per task, only if the pilot passes.

## Risks

- three.js adds about 170 kB gzip to every 3D subject's chunk. Fine offline, but it is the largest chunk in the app.
- WebGL in headless chromium can fail in CI. Mitigated by swiftshader args and a 2D fallback.
- Screen-reader users get the DOM twin, not the canvas. Needs a real VoiceOver/NVDA pass.
- Units 8-9 migrations in flight edit `Flow.jsx`, `figures.css`, `registry.js`, `DESIGN.md`. Foundation work should wait for them to land or touch only new files.
- `motion` was removed once for a dev-console warning. Check it still occurs before re-adding.
- Dirty working tree: figure edits already uncommitted.

## Decisions (your answers, 2026-12-16)

1. Scope: pilot first (C), then targeted rollout (B).
2. `motion` allowed back, reversing R35. `LazyMotion` only, lazy chunks only.
3. 3D allowed as drag-or-keyboard rotate only. No autoplay, no idle render.
4. No extra 3D subjects beyond the six listed.
5. Wait for the unit 8-9 migrations to land before foundation work. Foundation touches only new files until then.
6. React Konva is added for live training and gradient descent. Consequences built into the plan: a canvas needs the same DOM twin as 3D (`<figure aria-label>`, values in words, keyboard step controls, SVG fallback), Konva stays in lazy chunks behind its own bundle-guard marker, `canvas` must be mocked in vitest (jsdom has none), and Playwright checks real pixels. Pilot gets a second figure: one training/gradient-descent subject (id to be taken from `js/curriculum.js` at foundation time).

Migration status (from the `migration` session, 2026-12-16): units 8-9 (16 subjects) shared maths, golden tests and shared figures are done; 4 of 16 subject writers in progress; about 8 to 12 hours remain. It does NOT edit `Flow.jsx`, `figures.css`, `flowGeometry.js`, `StageFlow.jsx`, `Matrix.jsx`, `Network.jsx` or `app/src/shell`. It WILL edit near the end, one unit at a time: `registry.js`, `js/units/migrated.js`, `unitMaps.js`, `numbering.js`, `subject.test.jsx`, count tests, `DESIGN.md`, `DECISIONS.md`, `CLAUDE.md`, `PROJECT_FLOW.md`, `docs/features/*`. So the new-file foundation (package install, `figures/three/`, `figures/canvas/`, `figures/motion.js`, their tests) does not collide and can start now. Anything touching registry, `DESIGN.md`, docs or the pilot wiring waits for its message that both units are integrated. It also reports about 24 vitest failures since 18:47 from edits to `Flow.jsx`, `flowGeometry.js`, `StageFlow.jsx`, `Network.jsx` and `figures.css`; those edits are not from this session.

Still open: confirm the plan with Approve. Everything below is the original question list, now answered.

## Open questions (answered above)

1. Scope: A (everything, not recommended), B (targeted), or C (pilot first)? Recommend C then B.
2. Allow `motion` back, reversing R35? Recommend yes, `LazyMotion` only, lazy chunks only.
3. Allow 3D at all, as drag-or-keyboard rotate only (no autoplay, no idle render)? Recommend yes for the six candidates.
4. Any subjects beyond the six listed you specifically want in 3D?
5. Wait for units 8-9 migrations to land before foundation work? Recommend yes.
6. React Konva for live training and gradient descent (your research table): add it, or keep SVG + `d3-shape` + `motion`? Recommend SVG. Konva is a canvas, so it needs the same DOM twin and a canvas test setup (jsdom has none), for data that is only tens of points.
