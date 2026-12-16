# Figures and Flow

## Purpose

Figures show how a process runs, step by step, with the example's live numbers. A figure never explains why or defines a term (`DESIGN.md` 6.6 and 7.3). This file covers the See-it stepper, the Flow diagram, the shared figure parts, and the other diagram types.

## Files

- `app/src/sections/SeeIt.jsx`: the stepper around one figure: Back, Next, Play, Speed and the caption.
- `app/src/figures/FigureBoundary.jsx`: the error boundary for one figure.
- `app/src/figures/Flow.jsx`: the pipeline diagram (`@xyflow/react`, non-interactive pan and zoom).
- `app/src/figures/flowGeometry.js`: edge and box geometry.
- `app/src/figures/StageFlow.jsx`: builds Flow props from a list of stages (`stageFlowProps` is pure).
- `app/src/figures/StepData.jsx`: the In and Out strip under a Flow.
- `app/src/figures/MathPanel.jsx`: the modal dialog that shows one box's maths.
- `app/src/figures/Network.jsx`: the unit concept map (links to subjects).
- `app/src/figures/Timeline.jsx`: the history timeline (an ordered list).
- `app/src/figures/Matrix.jsx`: a comparison table with a marked cell.
- `app/src/figures/heat.js`: the shared weight-to-colour scale for attention maps.
- `app/src/figures/scrollRegion.js`, `useOverflow.js`: the sideways-scroll region helpers.
- `app/src/figures/figures.css`: all figure styling.
- Unit figure folders: `app/src/figures/u1` to `u5`, plus `net/layers.jsx` (the layer network), `u3/gated-cell.jsx` (LSTM and GRU cells), `u3/unrolled.jsx` (a recurrent cell unrolled over time), `u4/transformer-block.jsx` (encoder and decoder blocks) and `u1/u1-stage.jsx` (Unit 1 algorithm stages). The four shared Unit 5 components are in `u5/` (see "Shared Unit 5 components").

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

### Flow

- Each box is a `<button>` with `aria-haspopup="dialog"`. Activating it (click, Enter or Space) opens `MathPanel` with the box's maths. Clicks work on every box (ledger D1: the xyflow node wrapper sets `pointer-events: none` for nodes that are not selectable, so the box gets `pointer-events: auto`).
- `aria-current="step"` marks the active boxes. A finished box has a check mark and a solid border; an idle box has a dashed border. Colour is never the only carrier.
- A box can show short `lines` and a `grid` of live numbers. The grid is drawn `aria-hidden`, and the same numbers are given as `sr-only` text, so a grid is not announced as a table.
- Edges are straight, `loop` (a rounded back edge) or `skip` (a dashed edge that arcs over the boxes between). The packet dot rides the edge path, and its label is text.
- A wide Flow scrolls sideways inside a focusable, named region ("Diagram (scrolls sideways)") that has the cue text "The diagram scrolls sideways." When the step changes or a box takes focus, the lit part is scrolled into view inside that region only, never the page.
- The hidden edge list is in `sr-only` text ("from A back to A", "A skips to C"). The In and Out strip is `StepData`.
- Pan and zoom are off. `hideAttribution` is set, and the licence notice is in `THIRD-PARTY-LICENSES.md` (ledger D2, the decision of 2026-12-15).
- xyflow puts `role="application"` on its root, which hides browse keys from screen readers. The comment in `Flow.jsx` records the override.

### StageFlow and StepData

- Authors describe a figure as stages: an id, a label, the box's column and row, the lines and grid it shows, and the step it lights. `stageFlowProps` turns them into Flow props. `active[step]` lights chosen box ids for each step, so steps can share a box.
- `StepData` prints the lit stage's input and output in a `role="group"` with a definition list.

### MathPanel

- A native `<dialog>` opened with `showModal()`, named by its title. The title heading exists only while the dialog is open.
- Tab and Shift+Tab are wrapped by hand, because a native modal lets focus leak with one tabbable item (ledger D2). Escape closes it once. A backdrop click closes it only when pointerdown and click both start on the dialog (ledger D3). Focus returns to the box that opened it.

### Other diagrams

- **Network** (concept map): each node is a link with its name. The current subject is `aria-current="page"`. A list of links is given for keyboard and screen-reader users.
- **Timeline**: an `<ol role="list">`, with a `<time>` per event. The axis is decorative. A wide timeline scrolls inside a named region. An empty events array throws, and the boundary shows it (ledger R66).
- **Matrix**: a real `<table>` with a `<caption>`, `<th scope>` headers and printed values. The marked cell has a thicker border and the word "Marked". Heat-mapped cells mix `--c-w` into `--surface-2`, capped at 50% (`heat.js`).

### Shared Unit 5 components

Four components in `app/src/figures/u5/` serve Unit 5. `DESIGN.md` 7.3 holds the accessibility contract for each.

- **MaskGrid** (`mask-grid.jsx`): the full and causal attention masks as a real `<table>`. Each cell prints "reads" or "blocked"; blocked cells also carry a faint hatch, because the hatch alone is under 3:1. While it overflows, the table scrolls inside a focusable region named "(scrolls sideways)", with a cue line. With `held`, the target word keeps its place in layout but is hidden from sight and from assistive technology, so the row does not grow when the word appears.
- **LoraFlow** (`lora-flow.jsx`): the LoRA forward pass in seven steps (x, frozen W0, A, B, scale, add, merged), built on `StageFlow`, `Flow` and `StepData`.
- **FamilyFlow** (`family-flow.jsx`): one toy forward pass per family kind (`bert`, `gpt`, `t5`, `llama`), one stage per step. Unit 5 uses `bert`, `gpt` (the page adds two further steps with its own `StageFlow`) and `llama`; the `t5` kind is unused, because T5 is a static table in 5.2.3. An unknown kind, or data for another kind, throws.
- **RlhfFlow** (`rlhf-flow.jsx`): the RLHF loop for one preference pair in six steps. Malformed data throws, and the figure boundary shows the message.

LoraFlow, FamilyFlow and RlhfFlow inherit the Flow contract above and print each stage's numbers in the In and Out strip. MaskGrid is a plain table and is not staged.

## Rules to keep

- A figure shows process and live values only. Explanations belong in Theory, Intuition or Work it out.
- Every colour comes from a token, and every gate or weight also prints its number.
- A figure must end every step at a static state that shows all of its information. Motion is only a way to reach it.
- A new box, edge or figure uses the shared parts (`StageFlow`, `StepData`, `Flow`). Do not copy the boilerplate.
- Any diagram wider than its column scrolls inside its own named region, never the page.
- A figure's error text and retry come from `FigureBoundary`.

## Tests that guard it

- `app/src/figures/flow.test.jsx`, `flow-extension.test.jsx`: Flow's boxes, edges, grids, focus and dialogs.
- `app/src/figures/mathpanel.test.jsx`: the dialog's focus trap, Escape and close paths.
- `app/src/sections/seeit.test.jsx`: the stepper, Play, Speed, reduced motion and the arrow keys.
- `app/src/figures/timeline.test.jsx`, `viz.test.jsx`, `figureHelpers.test.js`: the other figures and helpers.
- `app/src/figures/reflow-320.test.jsx`: no sideways page scroll at 320 px.
- `app/src/figures/u*/*-figures.test.jsx`: each unit's figures.
- `app/src/figures/u5/mask-grid.test.jsx`, `lora-flow.test.jsx`, `family-flow.test.jsx`, `rlhf-flow.test.jsx`: the four shared Unit 5 components.
- `tests/app-e2e/play.spec.js`: real-browser Play, Pause, Speed and reduced motion.
