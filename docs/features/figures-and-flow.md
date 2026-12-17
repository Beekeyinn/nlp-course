# Figures and Flow

## Purpose

Figures show how a process runs, step by step, with the example's live numbers. A figure never explains why or defines a term (`DESIGN.md` 6.6 and 7.3). This file covers the See-it stepper, the Flow diagram, the shared figure parts, and the other diagram types.

## Files

- `app/src/sections/SeeIt.jsx`: the stepper around one figure: Back, Next, Play, Speed and the caption.
- `app/src/figures/FigureBoundary.jsx`: the error boundary for one figure.
- `app/src/figures/Flow.jsx`: the pipeline diagram (`@xyflow/react`, non-interactive pan and zoom).
- `app/src/figures/flowGeometry.js`: box sizes, edge routes, the label-aware gap widening (`widenGaps`), the lane heights (`equalLanes`), the arrowhead spread (`spreadArrivals`, `spreadLandings`), the fit maths (`fitScale`, `fits`, `FIT_MIN`) and the band cut (`wrapBands`). It is pure and has no DOM.
- `app/src/figures/useWidth.js`: `useWidth`, the measured column width. It keeps its last non-zero reading (see "Fitting a wide diagram"). It imports only React, so canvas figures can use it without the Flow code.
- `app/src/figures/useFit.js`: a barrel. It re-exports the fit maths from `flowGeometry.js` and `useWidth` from `useWidth.js`, so older imports keep working.
- `app/src/figures/canvas/`: the canvas figures (`Konva2D`, the only figure that draws with Konva) with their DOM twin. `app/src/figures/three/`: the 3D figure `Rotate3D`. Both are in `docs/features/three-figures.md`.
- `app/src/figures/motion.js`: the lazy `motion` wrapper (`LazyMotion`, `m`, `still`, `Motion`), used by the two bar strips (R110).
- `app/src/figures/StageFlow.jsx`: builds Flow props from a list of stages (`stageFlowProps` is pure).
- `app/src/figures/StepData.jsx`: the In and Out strip under a Flow.
- `app/src/figures/MathPanel.jsx`: the modal dialog that shows one box's maths.
- `app/src/figures/Network.jsx`: the unit concept map (links to subjects).
- `app/src/figures/Timeline.jsx`: the history timeline (an ordered list).
- `app/src/figures/Matrix.jsx`: a comparison table with a marked cell.
- `app/src/figures/heat.js`: the shared weight-to-colour scale for attention maps.
- `app/src/figures/scrollRegion.js`, `useOverflow.js`: the sideways-scroll region helpers. `useOverflow.js` says whether a region overflows.
- `app/src/figures/useScrollEnd.js`: says whether a region is scrolled to its right end. It drives the scroll cue's fade (`data-more`), so the fade hides at the end.
- `app/src/figures/figures.css`: all figure styling, including the See-it control bar (`.seeit-bar`) and the scroll cue and fade (`.flow-cue`, `.flow-viewport`).
- Unit figure folders: `app/src/figures/u1` to `u9`, plus `net/layers.jsx` (the layer network), `u3/gated-cell.jsx` (LSTM and GRU cells), `u3/unrolled.jsx` (a recurrent cell unrolled over time), `u4/transformer-block.jsx` (encoder and decoder blocks) and `u1/u1-stage.jsx` (Unit 1 algorithm stages). The four shared Unit 5 components are in `u5/` (see "Shared Unit 5 components"). The shared Unit 8 and 9 components are in `u8/` and `u9/` (see "Shared Unit 8 and 9 components").

## How it works

### The See-it stepper (`SeeIt`)

- It renders `<figure aria-label>` containing the figure's stage, the controls, the caption and a progress row.
- The figure receives `step` (the current index), `values` and `animate` (false under reduced motion). It is wrapped in `FigureBoundary` with `resetKey={step}`, so a failed step can be retried by moving to another step.
- Back and Next are `aria-disabled` at the ends, so focus is never lost. Back is inactive on step 1 and Next on the last step.
- The caption is `aria-live="polite"`. "Step i of n" is the counter. Finished is appended to the same live region, so it is read once.
- ArrowLeft and ArrowRight step while focus is inside the figure. The key handler ignores keys that belong to a control, a dialog, an editable area or a sideways scroller.
- **Play.** The Play button is named "Play steps" and becomes "Pause steps" while it runs. Playback starts only when the student presses it, never on load. The Speed select offers Slow (3 s), Normal (1.8 s, the default) and Fast (1 s) per step. Playback stops on the last step and leaves focus on the Play button; pressing Play on the last step starts again from step 1.
- Playback pauses on any of these: Back, Next, an arrow key, a click in the stage (opening a box), a hidden tab, or the figure leaving the viewport (an IntersectionObserver).
- **Reduced motion.** When reduced motion is on (the OS setting or the site switch), Play is `aria-disabled`, Speed is disabled, and the visible note "Play is off while reduced motion is on. Use Back and Next." is tied to both. Turning reduced motion on while playing stops playback.
- The stepper's progress row is `aria-hidden`. It is decoration; the counter says the same thing.
- **Control bar.** Back, Next, Play, Speed, the reduced-motion note, the counter, the caption and the progress row form `.seeit-bar`. On a viewport at least 40rem tall the bar is opaque and sticks to the bottom of the viewport, inside the card, so the controls stay in reach beside a tall figure. Below 40rem it scrolls with the page. The bar sits above the figure and under the tabs and the top bar (z-index 1, under 10 and 20). `SeeIt.jsx` publishes the bar's height as `--seeit-bar-h` on the figure. A scoped `scroll-margin-bottom` on the focusable elements inside the figure stage (boxes, buttons, links and tab stops) uses it, so a focused element and a lit-box reveal clear the bar. The bar's own controls need no margin, because the bar is sticky. The page has no global `scroll-padding-bottom`. The trade-off is that the bar covers about 113px of the viewport (137px with a long caption, about 193px at 375 by 667). Decision D63.

### Flow

- Each box is a `<button>` with `aria-haspopup="dialog"`. Activating it (click, Enter or Space) opens `MathPanel` with the box's maths. Clicks work on every box (ledger D1: the xyflow node wrapper sets `pointer-events: none` for nodes that are not selectable, so the box gets `pointer-events: auto`).
- `aria-current="step"` marks the active boxes. A finished box has a check mark and a solid border; an idle box has a dashed border. Colour is never the only carrier.
- A box can show short `lines` and a `grid` of live numbers. The grid is drawn `aria-hidden`, and the same numbers are given as `sr-only` text, so a grid is not announced as a table.
- Edges are straight, `loop` (a rounded back edge), `skip` (a dashed edge that arcs over the boxes between) or `elbow` (one solid bend between two perpendicular sides; two sides on one axis draw as a straight line). Only `skip` is drawn dashed (`figures.css`, `data-route="skip"`). Any route other than straight goes through `routedPoints` in `flowGeometry.js`. The packet dot rides the edge path, and its label is text.
- A wide Flow is fitted to its column in a fixed order: natural size, then a scale of at least 0.85, then bands cut between columns, and only then a focusable, named region ("Diagram (scrolls sideways)") with the cue text "The diagram scrolls sideways.", which sits above the canvas at the top right (R109). A Network says "The map scrolls sideways." The order is described in "Fitting a wide diagram" below. When the step changes or a box takes focus, the lit part is scrolled into view sideways inside a scrolling region. A wrapped diagram also moves the page vertically on a hand-made step change, and never during Play.
- The hidden edge list is in `sr-only` text ("from A back to A", "A skips to C"). The In and Out strip is `StepData`.
- **Unit 3.2.2 layout (R115).** `app/src/figures/u3/u3-2-2-see.jsx` is a fixed two-row grid: the forward steps on the top row, the backward steps below with Loss at the right end, and the shared weight box centred under b2. Every edge is straight or one `elbow`. The layout is the same at every step, and it scales to 0.854 at 902px without wrapping. Below 902px it scrolls in its named region. The figure passes `wrap={false}`, so it scrolls below 902px rather than being cut into bands. Its tab and edge-list order is Loss, b3, b2, b1 (data-flow order), while the layout comes from `col` and `row`. One constant, `N = 3`, drives the step counts. The weight box is placed by hand, so it stays under b2 only while a forward chip's width plus 24px (`labelGap`) fits the 132px gap StageFlow reserves: a chip of about 108px, roughly 13 characters. The widest forward chip today is 12 characters, and a test guards the centring. The limit is in a code comment in that file (D78).
- Pan and zoom are off. `hideAttribution` is set, and the licence notice is in `THIRD-PARTY-LICENSES.md` (ledger D2, the decision of 2026-12-15).
- xyflow puts `role="application"` on its root, which hides browse keys from screen readers. The comment in `Flow.jsx` records the override.

### Fitting a wide diagram

A Flow or Network wider than its column goes through four steps, and the first step that holds is used (`DESIGN.md` 6.6, R106). The fit is pure maths in `flowGeometry.js`. `Flow.jsx` and `Network.jsx` call it with the measured column width.

1. **Natural.** If the layout fits the column, it is drawn as it is.
2. **Scale.** Otherwise `fitScale` scales the layout down to the column, but never below `FIT_MIN`, 0.85. A smaller scale is refused, because 12px figure text would drop under 10px (D41).
3. **Wrap.** Otherwise `wrapBands` cuts the layout between columns into bands stacked top to bottom. It tries the fewest bands and one more, routes the most even cuts, and keeps the shortest cut that passes every check. A cut passes when every edge routes, no band ends in a lone box after a fuller band, the routed layout fits the column, no lane runs through another edge's packet label, every final run is at least 12px long, and a cut with three or more parallel channels stays within `WRAP_H_MIN` (1500px) or 1.5 times its tallest band, whichever is larger (D43). When no cut passes, `wrapBands` returns null.
4. **Scroll.** Otherwise the figure keeps its natural size inside a named region that scrolls sideways (`.flow-scroll`). The LSTM, GRU and u7-1-5 figures end here at laptop width (D42). A figure opts out of step 3 with `wrap={false}` (`Flow.jsx`): u3-2-2, u3-3-2, u3-3-3 and u7-1-5 pass it, and the shared `GatedCell` passes it for the LSTM and GRU. u7-1-5 scrolls at every laptop width because of its long label. The LSTM and GRU scroll at 1280 to 1440px with the sidebar open and at 1280px with the rail. A Network does not scroll. It shows its stages as an ordered list, `ol.net-stages`, one row per column.

The width the fit works on is the width the figure really has. The measured element sits inside the See-it card, so its width is the column less the card's 1px border and `--pad-fig` (12px, `--sp-3`) on each side. That is 26px in all.

**Routing a wrapped edge, in plain words.**

- An edge that crosses a cut ignores its `fromSide` and `toSide`. Those sides count only inside a band.
- An edge leaves its band by the bottom of its box, when the box is the lowest in its column. It leaves by the right gutter, when the box is in the last column. It leaves by a top lane, when it is a loop or skip from the top of the highest box. Otherwise it leaves by a corridor just right of its source column.
- An edge arrives on the target's top, when the target is the highest box in its column. It arrives on the target's left, through a lane in the gutter or in the corridor left of the column. It arrives on the target's bottom, when it is a backward edge and the target is the lowest box.
- A backward edge, one that goes up to an earlier band, climbs the right gutter.
- Lanes sit 12px apart in a Flow (`PITCH`). A concept map passes `MAP_PITCH`, 16px, to `wrapBands` instead, so its parallel routes read as separate lines (R120, D83). The first lane sits 12px (`LANE_START`) off a box border or band edge, which leaves room for the 10px arrowhead. A routed line keeps 16px from the canvas side: the 8px padding (`PAD`) and 8px more (`EDGE_AIR`).
- Caps: 3 lanes in the left gutter of the first column (`LEFT_LANES`), 4 right-gutter slots (`RIGHT_LANES`), 4 corridor lanes per column edge (`LANE_CAP`), 4 arrowheads on one side of one box (`ARRIVAL_CAP`), and 2 on a left side that also keeps an in-band edge (`ARRIVAL_INBAND`). A cut that exceeds a cap is refused.
- A vertical drop labels itself beside its own line. The gap that a straight edge with a label needs is set by `widenGaps` for every Flow (see "Labels, gaps and spacing" below).
- Arrowheads that share one side of one box spread 16px apart (`LAND_STEP`, D65), in lane order. An in-band edge keeps the middle of a side, and the other arrowheads step around it.
- A wrap lane never runs through another edge's packet label (`wrapFouled`).
- The width is checked after routing. A routed layout wider than the column is refused.
- Lit edges are painted last, so a grey edge never covers a lit stub or arrowhead on a shared trunk.

**Labels, gaps and spacing (R109).** These rules are in `flowGeometry.js` and apply to every Flow, hand-placed figures included, not only to a wrapped one.

- **Gaps.** `widenGaps` pushes boxes right, cut by cut, so that each straight edge from the right side of one box to the left side of a box further along, with a packet label, has a gap of at least the label width plus two arrowheads plus 4px (`GAP_AIR`, 24px). A figure already wide enough passes through unchanged, and the function is idempotent.
- **Steep chips.** A steep straight edge keeps its label beside it on the right. When that chip would run into the target's arrowhead on a gap edge, the label sits above the middle of the edge, inside the gap that `widenGaps` made.
- **Slot.** An edge's `slot` is the list of every text its label takes over the steps. `labelText` sizes the label by the widest of the slot and the packet, so the layout is the same at every step. The u3-2-2 figure (`unrolled.jsx`) uses it. Without a slot the gap follows the packet, and the layout moves from step to step.
- **Lanes.** Lanes sit 12px apart and 16px clear of the canvas edge. The lane badge (the frame label of a group, `flow-group-badge`) takes the corner, left or right, that no line crosses (`badgeCorner`). Its test is in `flowWrapOption.test.jsx`.
- **Equal lanes.** `equalLanes` levels auto-height boxes on one centre line. Boxes that differ from the tallest of their cluster by 24px or less (`EQUAL_SLACK`) take its height, and the centre is kept. A box far taller than the rest, such as one that holds a grid, keeps its own height and stretches nobody. Decision D66.
- **Arrowheads.** Arrowheads that land on one side of one box are at least 16px apart (`LAND_STEP`, D65).
- **Opt-out.** `wrap={false}` on a Flow means the figure is never cut into bands. It scales to `FIT_MIN` or scrolls (see "Fitting a wide diagram").

**Scroll cue and fade.** A Flow or Network that scrolls shows its cue above the canvas, at the top right, in `--fs-s` muted ink. The cue is the accessible description of the region. The region is named "Diagram (scrolls sideways)", or "Concept map (scrolls sideways)" for a Network. The right-edge fade (`.flow-viewport[data-more]::after`) is drawn in the row beside the scroller, so the region's focus ring is not clipped. `useScrollEnd.js` sets `data-more` while more lies to the right, so the fade hides at the end, and the fade is hidden under forced colours. Its colour is `--fade-bg`: the surface in a Flow, the page background in a Network (D64). Headless Chromium reported 0px scrollbar thickness, so the cue and the fade are the signal of overflow, not the scrollbar.

**Keeping the lit step in view.** The sideways reveal (`revealX`) brings the lit span into the scrolling region as little as needed. A wrapped diagram also gets a vertical move (`Flow.jsx`). It runs only on a hand-made step change, never while Play runs, and only when the lit span is not already on screen and the Back, Next and Play bar can stay in view. The bar's height is read from the sticky bar, so the move clears it (D63). Under reduced motion it is instant. Flow decides that Play is running by reading the text of the "Pause steps" button inside `.seeit-controls`. That is a coupling: a renamed label breaks the move silently (DESIGN 11.1).

**Sticky width.** `useWidth` keeps the last non-zero width. A figure in a hidden tab reads zero, and without this it re-wrapped when its tab was shown again, which moved the page. That re-wrap was the cause of the scroll jump on Back (D45). `tests/app-e2e/navigation.spec.js`, "deep links and history", covers Back and forward.

### StageFlow and StepData

- Authors describe a figure as stages: an id, a label, the box's column and row, the lines and grid it shows, and the step it lights. `stageFlowProps` turns them into Flow props. `active[step]` lights chosen box ids for each step, so steps can share a box.
- `StepData` prints the lit stage's input and output in a `role="group"` with a definition list.

### MathPanel

- A native `<dialog>` opened with `showModal()`, named by its title. The title heading exists only while the dialog is open.
- Tab and Shift+Tab are wrapped by hand, because a native modal lets focus leak with one tabbable item (ledger D2). Escape closes it once. A backdrop click closes it only when pointerdown and click both start on the dialog (ledger D3). Focus returns to the box that opened it.

### Other diagrams

- **Network** (concept map): each node is a link with its name. The current subject is `aria-current="page"`. A map too wide to scale to `FIT_MIN` is cut into bands like a Flow. If it still cannot fit, `Network.jsx` shows the stages as `ol.net-stages` (one row per column) and uses no sideways scroll region. The disclosure reads "Show as list" while the map is drawn, and "Concepts and relations" when the list is the main form. It opens by itself with the layout until the learner toggles it. The map's lanes are 16px apart, and where a horizontal run crosses another line the run hops over it, and straight in-band edges hop too and are drawn as paths: `hopsOf` finds the crossings and `hopPath` cuts a 3px half-width, 4px high hop into the run. A Flow draws no hops (R120). A mid-band left lane in a map sits 28px off the boxes (`LANE_HOP`), and a straight map edge whose ends are within 10px in height is drawn exactly level, with arrowheads spread by their tips and their bases (R121). `spreadArrivals` picks slots centre out, each tested against the lean of the arrival that takes it, and a slot must diverge from a fixed line going back; a level edge is released to free when another fixed arrowhead on its target side is within 16px (D87). The disclosure's chevron is drawn with CSS borders in `figures.css` (`.net-list > summary`), at least 44px tall (`--tap`) with `--sp-2` padding. The chevron is an 8px box with a 4px (`--sp-1`) margin on each side and `translate(-25%, -25%)` in both states, so it turns about its box centre; the ink sits within about 1px of that centre, and the left ink edge shifts 1.5px between shut and open. The label does not move on toggle.
- **Timeline**: an `<ol role="list">`, with a `<time>` per event. The axis is decorative. A wide timeline scrolls inside a named region. An empty events array throws, and the boundary shows it (ledger R66).
- **Matrix**: a real `<table>` with a `<caption>`, `<th scope>` headers and printed values. The marked cell has a thicker border and the word "Marked". Heat-mapped cells mix `--c-w` into `--surface-2`, capped at 50% (`heat.js`).

### Bar strips with motion (R110)

Two strips use `motion` (`app/src/figures/motion.js`), and only they do. Each bar is `aria-hidden` decoration, and the table above holds every number.

- **WeightBars** (`app/src/figures/u4/u4-2-5-bars.jsx`): the weights of one row under the 4.2.5 table. Hidden until the step (`visibility`, so the height holds).
- **Mix** (`app/src/figures/u4/u4-2-1-mix.jsx`): the Blend step of 4.2.1. Each weight and each scaled value row is a bar.
- **Mix** (`app/src/figures/u4/u4-2-2-mix.jsx`, R116): the Blend step of 4.2.2 (exam Q1), a copy of the 4.2.1 strip, not shared (D79). It has two foot rows, the paper sum (weights rounded to 4 dp) and the exact sum. Key bars draw the exact weights and products. The paper-sum bar draws the paper numbers, and the exact-sum bar draws the exact sum.

On the step each bar grows once from its left edge with `scaleX`, from 0 to its value (`m.rect`, `still`, `--dur-step`). Under reduced motion it jumps to its width. Nothing loops, and nothing plays by itself. The Blend strips use weights rounded to 4 dp (D69, and D79 for 4.2.2).

The canvas and 3D figures (u3-1-2 loss plot, u2-5-1 Intuition) are in `docs/features/three-figures.md`.

### Shared Unit 5 components

Four components in `app/src/figures/u5/` serve Unit 5. `DESIGN.md` 7.3 holds the accessibility contract for each.

- **MaskGrid** (`mask-grid.jsx`): the full and causal attention masks as a real `<table>`. Each cell prints "reads" or "blocked"; blocked cells also carry a faint hatch, because the hatch alone is under 3:1. While it overflows, the table scrolls inside a focusable region named "(scrolls sideways)", with a cue line. With `held`, the target word keeps its place in layout but is hidden from sight and from assistive technology, so the row does not grow when the word appears.
- **LoraFlow** (`lora-flow.jsx`): the LoRA forward pass in seven steps (x, frozen W0, A, B, scale, add, merged), built on `StageFlow`, `Flow` and `StepData`.
- **FamilyFlow** (`family-flow.jsx`): one toy forward pass per family kind (`bert`, `gpt`, `t5`, `llama`), one stage per step. Unit 5 uses `bert`, `gpt` (the page adds two further steps with its own `StageFlow`) and `llama`; the `t5` kind is unused, because T5 is a static table in 5.2.3. An unknown kind, or data for another kind, throws.
- **RlhfFlow** (`rlhf-flow.jsx`): the RLHF loop for one preference pair in six steps. Malformed data throws, and the figure boundary shows the message.

LoraFlow, FamilyFlow and RlhfFlow inherit the Flow contract above and print each stage's numbers in the In and Out strip. MaskGrid is a plain table and is not staged.

### Shared Unit 7 components

Two components in `app/src/figures/u7/` serve Unit 7. `DESIGN.md` 7.3 and R105 hold the contracts.

- **TokenMatch** (`token-match.jsx`): two rows of tokens with the overlapping pairs joined top to bottom. Each pair is one-to-one, so a token pairs once. It takes `rows` (two `{ role, tokens }` rows), `matches` (`[i, j]` pairs), `counts` (`{ matched, top, bottom }`, checked against the drawn pairs), `n` (1 for tokens, 2 for bigrams), optional `ratios` and the labels. It is static, with no Play, and it wraps rather than scrolling. Bad props throw. Its ROUGE-1 overlap is used in 7.1.4.
- **ValueBars** (`value-bars.jsx`): labelled horizontal bars on one shared scale. It takes `groups` (`[{ title?, bars: [{ label, value, text, mark? }] }]`), `max` (required with more than one group), an optional `bracket` that measures a gap between two bars of one group, and a required `label`. A null value draws an empty dashed track. Each bar prints its value as text. Below 30rem the value stacks under the track. Only the 7.1.4 figure sets `animate`, and playback never starts by itself.

Both components take their numbers from the subject's `values` through `bind`, so every printed number comes from `js/core`.

### Shared Unit 8 and 9 components

Unit 8 uses one shared component, and Unit 9 uses three. `DESIGN.md` 7.3 and R107 and R108 hold the contracts.

- **OutcomeTable** (`app/src/figures/u8/outcome-table.jsx`): a 2 by 2 confusion matrix (TP, FN, FP, TN) built on `Matrix`. Each cell prints its name and its count. The fill is greyscale ink that grows with the count, never a hue. Used in 8.1.1 and 8.3.2.
- **TallyList** (`app/src/figures/u9/tally-list.jsx`): items with a printed verdict word, a solid border for a hit and a dashed border for a miss, and a count. Its `hitLabel` prop (default "Hits") names the count for each subject. Used in 9.1.1 and 9.2.1.
- **CurvePlot** (`app/src/figures/u9/curve-plot.jsx`): one SVG plot of up to two curves, with a name at each line end. Its label positions come from the pure `labelLayout`. The font is fixed through `--cplot-fs` (a component property, not a token). Used in 9.1.3 and 9.3.2.
- **Rows** (`app/src/figures/u9/rows.jsx`): a list of numbered rows that can wait and keep their space. Used by six Unit 9 See-it figures.

Each Unit 9 figure with more than one control gives every control its own live region (D58).

## Rules to keep

- A figure shows process and live values only. Explanations belong in Theory, Intuition or Work it out.
- Every colour comes from a token, and every gate or weight also prints its number.
- A figure must end every step at a static state that shows all of its information. Motion is only a way to reach it.
- A new box, edge or figure uses the shared parts (`StageFlow`, `StepData`, `Flow`). Do not copy the boilerplate.
- A diagram wider than its column is fitted in the order of "Fitting a wide diagram": scaled no further than 0.85, then cut into bands, and only then given a named region that scrolls sideways, with its cue above the canvas. A Network that cannot scale or wrap lists its stages instead of scrolling. A figure that must stay whole opts out of cutting with `wrap={false}`. The page itself never scrolls sideways.
- Do not add a coloured side stripe to a figure card or to a wrapped figure. A state is shown by a border or a stroke, never by a stripe (D44).
- A figure's error text and retry come from `FigureBoundary`.
- A canvas or 3D figure is a picture only. Its twin (`fallback`) carries the values and the meaning. It loads its chunk near the view only, and it never gets a motion loop (R110 to R112, `three-figures.md`).

## Tests that guard it

- `app/src/figures/flow.test.jsx`, `flow-extension.test.jsx`: Flow's boxes, edges, grids, focus and dialogs. `flow-extension.test.jsx` also has the "Flow: wrapped bands" block: group frames per band, a dashed skip cut by a band, and no page scroll for an unwrapped diagram.
- `app/src/figures/flowWrap.test.js`: `wrapBands` on named shapes (the cut, routing, caps, groups, the height budget and the scale-first rule), and the edge shapes of wrapped edges.
- `app/src/figures/flowGeometry.test.js`: the pure geometry of R109. `widenGaps` (the label gap, idempotence, cuts), `equalLanes` (EQUAL_SLACK, the far-taller box, parts of a band cut), `spreadArrivals` and `spreadLandings` (arrowheads on one side), the label slot (the layout is the same at every step) and `boxSize`.
- `app/src/figures/flowWrapOption.test.jsx`: `wrap={false}` (a row is never cut; it scales at 0.85 or more, or scrolls with the cue) and the lane badge corner (`data-corner`).
- `app/src/figures/flowWrap.property.test.js`: the routing invariants of `wrapBands` over real figures (transformer block, LoRA, RAG, family) and seeded synthetic figures, at every column width from 560 to 1560px in 8px steps. A null result asserts only that the call is deterministic and leaves its input unchanged.
- `app/src/figures/useFit.test.js`: `fitScale`, `fits`, and `useWidth` (null in jsdom, re-measured when its element mounts late, and the sticky zero read). It imports `useWidth` through the `useFit.js` barrel.
- `app/src/figures/motion.test.jsx`: the `Motion` wrapper, `still`, and the duration tokens under reduced motion. `app/src/figures/canvas/*.test.*` and `app/src/figures/three/*.test.jsx`: the canvas and 3D figures, their twins, gate, boundary and tokens (`three-figures.md`).
- `tests/app-e2e/viz-foundation.spec.js`: the 3D view, the loss plot and the bar strips in Chromium, with reduced motion and forced colours, and the pixel checks (3D ink and recolour, the loss-plot dot) (`three-figures.md`).
- `app/src/figures/u4/u4-2-1-mix.test.jsx` and `u4-2-2-mix.test.jsx`: the Blend strips' tables, bars and motion. The 4.2.2 test pins the paper sum `[2.3396, 2.6604]` and the exact sum `[2.3395, 2.6605]` as different (R116, D79).
- `app/src/figures/gate.test.jsx`: the near gate (`useNear`, R112) and saved data. `app/src/figures/chunk-boundary.test.jsx`: a failed add-on chunk shows its own message. Both use `app/src/test/intersection.js` (see `testing-and-guards.md`).
- `app/src/figures/flow.test.jsx`: also the scroll cue. It sits above the canvas, the region is named "Diagram (scrolls sideways)" and described by the cue, and both go away when the diagram stops overflowing.
- `app/src/figures/useScrollEnd.test.js` (nine cases) covers `useScrollEnd.js`: `data-more` is set while more lies right, cleared at the right end (1px of rounding allowed), updated on scroll and resize, and cleaned up on unmount. The fade's colour and look are checked only in a browser (DESIGN 11.1).
- `app/src/figures/viz.test.jsx`: the Network's stage list (`ol.net-stages`), its disclosure labels and open state, and the overflow probe for the scrollers.
- `app/src/figures/mathpanel.test.jsx`: the dialog's focus trap, Escape and close paths.
- `app/src/sections/seeit.test.jsx`: the stepper, Play, Speed, reduced motion and the arrow keys.
- `app/src/figures/timeline.test.jsx`, `viz.test.jsx`, `figureHelpers.test.js`: the other figures and helpers.
- `app/src/figures/reflow-320.test.jsx`: no sideways page scroll at 320 px.
- `app/src/figures/u*/*-figures.test.jsx`: each unit's figures.
- `app/src/figures/u5/mask-grid.test.jsx`, `lora-flow.test.jsx`, `family-flow.test.jsx`, `rlhf-flow.test.jsx`: the four shared Unit 5 components.
- `app/src/figures/u7/token-match.test.jsx`, `value-bars.test.jsx`: the two shared Unit 7 components.
- `app/src/figures/u8/outcome-table.test.jsx`, `app/src/figures/u9/tally-list.test.jsx` and `curve-plot.test.jsx`: the shared Unit 8 and 9 components. The curve tests include the geometry of every 9.1.3 and 9.3.2 case.
- `tests/app-e2e/play.spec.js`: real-browser Play, Pause, Speed and reduced motion.
- `tests/app-e2e/navigation.spec.js`, "deep links and history": Back and forward in a real browser.

The audit spec for the figures is `tests/app-e2e/_figure-audit.spec.js`. It measures every figure root at three laptop widths and writes JSON and screenshots under `test-results/figure-audit`. It is not a guard. Run it with `yarn playwright test --config playwright.audit.config.js tests/app-e2e/_figure-audit.spec.js`. Browser checks that are still open (the 12px lanes at device pixel ratios 1 and 2 and at 200% zoom, forced colours on lit edges and on the cue, the scroll cue and fade on the LSTM, GRU and u7-1-5 figures, the sticky control bar beside the focus ring in both themes, and the fade colour on the light theme and the unit map, and the map hops and list summary) are listed in `DESIGN.md` 11.1.
