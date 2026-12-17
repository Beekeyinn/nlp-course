# Canvas and 3D figures

## Purpose

Two kinds of figure draw on a canvas instead of in the DOM: plots drawn with Konva (`app/src/figures/canvas/`), and one 3D figure drawn with three.js through React Three Fiber (`app/src/figures/three/`). Both are pictures only. Every canvas has a plain DOM twin that carries the meaning, so the drawing never has to be read. The rules are in `DESIGN.md` 7.3 and R110 to R114. The decisions are D67 to D77.

Current users: `Rotate3D` in u2-5-1 Intuition (3D cosine view), `Konva2D` in u3-1-2 See it (loss plot). Motion bars (u4-2-5, u4-2-1, u4-2-2) are DOM and are described in `figures-and-flow.md`.

## Files

- `app/src/figures/canvas/tokens.js`: `dataError` (the `FigureDataError` every author-data throw uses), `readTokens` (throws on a missing or empty token), `useTokenColours` (token names to computed colours, through `useSyncExternalStore`; one shared MutationObserver on `<html data-theme>` for every figure), `useForcedColors`.
- `app/src/figures/canvas/Frame.jsx`: `Frame` (the shared figure shell: root, caption, note, stage, controls, body, legend, sr-only live region) and `Fallback` (the plain twin; a sideways scroll region only while it overflows).
- `app/src/figures/canvas/Swap.jsx`: `SwapBoundary`. Swaps to the twin on a render failure; rethrows chunk-load and data errors.
- `app/src/figures/canvas/Konva2D.jsx`: the 2D figure. Validates props, draws the stage lazily, owns the step controls and announcements.
- `app/src/figures/canvas/KonvaStage.jsx`: the only file that imports `konva` and `react-konva`. A `Guard` error bridge and a DPR-keyed remount.
- `app/src/figures/canvas/useNear.js`: the load gate (200px, see below). `useNoteFocus.js`: moves focus or speaks the note when the figure turns plain. `canvas.css`: the shared figure chrome for canvas figures.
- `app/src/figures/three/Scene.jsx`: the 3D wrapper. WebGL2 probe, forced colours, pointer drag, lost-context swap. Light: it lazy-loads `SceneCanvas.jsx`.
- `app/src/figures/three/SceneCanvas.jsx`: the only file that imports `three` and `@react-three/fiber`.
- `app/src/figures/three/Rotate3D.jsx`: the 3D figure with its twin, keys, buttons and announcements.
- `app/src/figures/motion.js`: the `motion` wrapper (not used by canvas figures; see `DESIGN.md` 5 and R110).
- `app/src/figures/useWidth.js`: the measured width a `Konva2D` draws at (it keeps the last non-zero reading).

## Chunks and loading

- Konva and three never reach the entry chunk. `Konva2D` loads `KonvaStage.jsx` with `lazy`. `Rotate3D` loads `SceneCanvas.jsx` with `lazy` through `Scene.jsx`.
- The figures are reached from lazy subject chunks (`app/src/subjects/registry.js`), so a library loads only when its subject opens.
- The gate (`useNear`): the heavy chunk loads only when the figure is within 200px of the viewport. Focus inside the figure opens it at once. Without an IntersectionObserver it opens at once. With `navigator.connection.saveData` it never opens, and the twin stays. Until the gate opens, the twin fills the figure's box, so nothing shifts.
- `vite.config.js` `codeSplitting`: `format` (`js/ui/format.js`), `figure-hooks` (`flowGeometry.js` only, no dependencies pulled in), and `react` (`useWidth.js`). Canvas figures share `flowGeometry` and `useWidth` with the Flow chunk without importing xyflow.
- Pins and copyright: `three` is `^0.182.0` (D72), `konva` and `react-konva` are tree-shaken (D73), `@react-three/fiber` 9.8.2 is in `THIRD-PARTY-LICENSES.md`.

## Konva2D: props and behaviour

| Prop | Rule |
|---|---|
| `label` | Required, non-empty. Names the figure and the stage. |
| `caption` | The visible caption (`figcaption`, or `p` when `hosted`). |
| `describe` | Optional. The values in words, given to the stage's description. |
| `viewBox` | `[width, height]`, both positive. Sets the box's aspect ratio. |
| `shapes` | Array. Each shape has a colour token (a string starting `--`). Types: `line` (`points`, at least two pairs, `width`, `dash`), `circle` (`x`, `y`, `r` > 0, `fill`), `rect` (`x`, `y`, `w`, `h`, `fill`), `text` (`x`, `y`, `text`, `size` at least 12, `align`, `width`). Text size is in screen px. |
| `legend` | Optional. Each row needs `label` and a swatch token. Shown as a list in the figure body, below the controls. |
| `fallback` | Required. The plain version of the same values (a table, for the loss plot). |
| `step`, `steps` | Whole numbers. `steps` at least 1, `step` from 0 to `steps - 1`. |
| `onStep` | Optional. Without it the figure has no controls and no stage tab stop. |
| `announceSteps` | Default true. Speaks "Step i of n" only after a step the student asked for here, never a step the host changed (Play). |
| `hosted` | The root is `div role="group"`, for use inside another `role="figure"`. |

Bad props throw a `FigureDataError` from the parent, outside the boundary, so the figure's own error box shows it.

With `onStep`, the stage is a focusable group named "<label>, plot". Left and Right step; Home and End go to the first and last step. Previous and Next are buttons, `aria-disabled` at the ends so focus never drops. "Step n of m" is printed.

## Rotate3D: props and behaviour

| Prop | Rule |
|---|---|
| `label`, `caption` | As Konva2D. |
| `describe` | Required. The values in words (the twin's description, read with the stage). |
| `fallback` | Required. The flat picture of the same values. |
| `axes` | Optional `{ x, y, z }` short names (for example `entry 1`). Adds an "Axes" legend row. |
| `extent` | Positive number. Half the length of the axes and the reach of the scene. Default 1. |
| `vectors` | `[{ id, label, to: [x, y, z], colour, value? }]`. Drawn as arrows from the origin. |
| `points` | `[{ id, label, at: [x, y, z], colour, value? }]`. Drawn as spheres. |
| `camera` | `persp` (also accepted as `perspective`) or `ortho`. Default `persp`. |
| `defaultView` | `{ yaw, pitch }` in degrees. Default `{ yaw: 30, pitch: 20 }`. Reset returns here. |
| `hosted` | As Konva2D. |

`value` is the legend string for the item. Without it the value is the coordinates, printed with `showNum`.

Controls:
- Drag turns the view: 0.5 degrees per pixel, primary pointer only. The yaw wraps; the pitch stops at plus or minus 90.
- Arrow keys turn (Left, Right) and tilt (Up, Down) by 15 degrees. Home resets.
- Four buttons do the same ("Turn left", "Turn right", "Tilt up", "Tilt down") and "Reset view" resets. The hint line names them, so a touch user knows the buttons exist.
- The "View:" line states the view in words, for example "30 degrees right of front, 20 degrees down from level".

## Accessibility contract

- Root is a `<figure>` (`div role="group"` when hosted), named by `label`. Text order: the caption, the note (when plain), the stage and its controls, then the body (the `describe` line, the Rotate3D "View:" line, and the legend).
- The legend is a list named "<label>, values". Each row prints its word ("vector" or "point", from `kind`) and its value as text.
- The stage is `aria-hidden` on the canvas. The focusable group (named "<label>, 3D view" or "<label>, plot") points `aria-describedby` at the hint, the view line and the description.
- Live region: one polite message per key or button press, and one on drag release (`usePointerAnnounce`). Never per frame. The text names the move in degrees and the new view in words.
- Forced colours (`(forced-colors: active)`): both figures draw nothing and show the plain twin with a note.
- No WebGL2 (3D) or no 2D context (Konva): the twin with a note. The WebGL2 probe runs once, and its test context is released at once.
- Context lost later (3D): the figure swaps to the twin for good. Focus moves to the note if it was in the figure, otherwise the note is spoken. There is no restore path.
- Under the load gate the twin fills the box. The stage is not focusable. Konva's Previous and Next buttons are, and they step the figure once it opens.
- The note is `role="note"` and sits before the stage, so it reads before the twin.

## 3D rendering rules (SceneCanvas)

- `frameloop="demand"`: a frame is drawn only when the view or the props change. No idle loop. `dpr` is `[1, 2]`. `gl` asks for `powerPreference: "low-power"`.
- Flat and unlit: `meshBasicMaterial` with `toneMapped={false}`, no lights, no bloom, no glow. Sprites for labels (`spriteMaterial`, no depth test).
- Labels are 2D canvas text on textures, 14 CSS px (12 px floor), at most 160 CSS px wide, sized in CSS px so they read at any DPR. No text library.
- `layoutLabels` (pure, exported as a test seam) places each label beyond its point, along the point's projected direction, and pushes overlapping labels apart in three passes.
- Axes are thin cylinders, 1 CSS px. Vectors are a cylinder shaft and a cone head, at least 1.5 CSS px. Points are spheres of at least 1.5 CSS px radius.
- Colours: every colour is a token read from the computed style (`useTokenColours`). Tokens must be plain colours, hex in practice, because three and Konva parse no `color-mix()` or `oklch()`. The axes are the muted ink dimmed toward the stage colour, so they stay under the vectors.
- The view state is Euler angles (YXZ order). Perspective uses FOV 40 degrees; ortho fits the extent to the smaller side of the viewport.

## Adding a figure

1. Start from the idea. Use 3D only for a real three-dimensional idea that the student turns to see (R111). Plots that step through states use Konva2D. A process with boxes stays a Flow.
2. Numbers come from the subject's `bind` through `values`, never typed in the figure. Format them with `showNum` or `fmt`.
3. Colours are tokens. Use `--accent`, `--ink` and `--ink-muted` for non-concept meaning. A concept hue (Q, K, V, weights, gates) is for its concept only (R113, DESIGN 2.2).
4. Write `fallback` (a table or list of the same values) and `describe`. The fallback is the screen-reader content.
5. Wrap the figure in its section's `FigureBoundary`, and register the figure lazily in `app/src/subjects/registry.js` like the others.
6. Tests: see the recipe below.
7. Run `yarn test:bundle` (the entry chunk must not hold any library). If it is a pilot, add it to `tests/app-e2e/viz-foundation.spec.js`.
8. Log: a 7.3 row in `DESIGN.md`, a D row in `DECISIONS.md`, and an R row in Section 11.

## Test recipe

jsdom has no canvas and no WebGL, so the libraries are mocked or the context is stubbed.

- `three/rotate3d.test.jsx`: `vi.mock("./SceneCanvas.jsx")` records each render's props and can throw or report a lost context. `HTMLCanvasElement.prototype.getContext` is spied to return a stub. A `PointerEvent` stub is added because jsdom lacks one. `ResizeObserver` and the IntersectionObserver come from `app/src/test/setup.js`.
- `three/scene-canvas.test.jsx`: `vi.mock("@react-three/fiber")` gives a `Canvas` that records its props, and a `useThree` that returns a fixed size. It checks label positions through the sprites' props.
- `three/scene.test.jsx`: the WebGL2 probe (asked once, released at once, `webgl` never asked).
- `canvas/konva-stage.test.jsx`: mocks `konva/lib/Core.js`, the four shape modules and `react-konva/lib/ReactKonvaCore`.
- `canvas/konva2d.test.jsx`: mocks `./KonvaStage.jsx` and checks validation, controls, announcements and the plain twin.
- `canvas/swap.test.jsx`, `canvas/frame.test.jsx`, `canvas/tokens.test.js`: the boundary, the shared frame and the token reader.
- The load gate: `installIO({ open: false })` from `app/src/test/intersection.js` keeps figures pending. `enter(el)` opens one.
- `tests/app-e2e/viz-foundation.spec.js` (Chromium, `playwright.app.config.js` with SwiftShader flags): the 3D canvas exists, an arrow key turns the view and says so once, a drag is silent until release, the idle page has no `requestAnimationFrame` loop, the chunk waits for the gate, saved data never requests it, a blocked chunk shows the boundary message, losing the context swaps to the table with focus on the note, forced colours show the table, and the loss plot's steps 9 to 12 raise no console error.

## Bundle rules

- `tests/scripts/bundle.test.js`: the entry chunk holds no `three`, `konva`, `react-konva` or `motion` module. Those modules appear only in dynamic chunks. The reach check walks the app's own imports from `app/src/main.jsx`, and fails if a library the app reaches is missing from the build (so the guards cannot pass on nothing).
- `KonvaStage.jsx` may import only `konva/lib/Core.js`, `react-konva/lib/ReactKonvaCore` and the four shapes (`Circle`, `Line`, `Rect`, `Text`). Each drawn tag needs its shape imported. Any other shape, `filters`, or the full index in the build fails.
- `motion` is imported only by `app/src/figures/motion.js`, and only from lazy figure chunks.
- Run `yarn test:bundle` after any change that touches a figure's imports.

## Gaps to know about

- Pixel checks exist in `viz-foundation.spec.js`: the 3D ink in dark and light, the recolour after a theme flip, and the loss-plot accent dot at Step 10 and its move at Step 11. They run on SwiftShader. A real GPU and the drawing under Windows High Contrast are still open (`DESIGN.md` 11.1).
- Not checked: a screen reader, a touch device, a real GPU, Windows High Contrast, 400% zoom. See `DESIGN.md` 11.1.
- The three pin: move to `^0.187` when fiber uses `THREE.Timer` (D72).
- Only two figures use this stack. Other 3D candidates are not built (`DESIGN.md` 11.1).
