---
version: 1.0
owner: foundations (AIAC 536 NLP study site, React redesign "Dark studio")
last_verified: 2026-12-13 for colour contrast and colour distance (script, Appendix A); reconciled with the built React app on 2026-12-15 and extended for Unit 5 on 2026-12-16 (Section 11, R95; Section 11.1) and for the Important only mode on 2026-12-16 (Sections 4.1 and 11). Layout, keyboard and focus behaviour is verified by the Vitest and app Playwright suites, not by this file.
tokens_source: app/src/styles/tokens.css, mirrored in app/src/styles/tokens.js
status: Section 1 approved by the user on 2026-12-13; tokens and UI work may proceed
---

Status: Section 1 approved by the user on 2026-12-13. The React app in `app/` is built and this file describes it as built. Where the first draft and the build differ, the build is recorded here and the difference is logged in Section 11. Features the design specifies but the build lacks are listed in Section 11.1 and are not yet built.

# DESIGN.md

This file is the design contract for the React redesign of the AIAC 536 NLP study site. It replaces the design document of the old static site, which is archived at `docs/archive/DESIGN-plain-js-2026-12.md` and still describes the old site (`index.html`, `css/`, `js/ui/`) while that site stays runnable. The intent, goals, non-goals and decided choices live in `docs/superpowers/specs/2026-12-13-react-redesign-design.md`; this file turns them into design rules and does not repeat them. The visual reference is the mockup `.superpowers/brainstorm/84027-1797145578/content/design-v2.html`, read with three agreed changes: Theory now comes before Intuition, Work it out is a continuous full solution with no buttons, and the "try the last step" interaction moved into Check.

## 1. Identity and direction

### 1.1 Audience and context

The user is one MTech AI student at Kathmandu University who is fluent in Python and has intermediate machine-learning knowledge. They are preparing for AIAC 536 Natural Language Processing, a written exam of 50 marks in 90 minutes in which the student attempts any five of six questions, about ten marks and eighteen minutes each. A question either asks the student to explain a concept and then compute a small example by hand, or is a theory essay. The student studies mostly on a laptop in the evening, sometimes on a phone, often with no network, in short sittings of one subject at a time. A dark default suits that setting, and a light theme stays available for daylight.

### 1.2 Purpose

The site exists so that the student can reproduce, under exam conditions, both the explanation and the hand calculation of each subject. Retention comes from three mechanisms working together on every subject page: a complete worked calculation with real numbers (Work it out), a visual the student steps through one move at a time (See it), and recall practice at three levels (Check, Exam, Practise). The syllabus has 9 units, 32 topics and 94 subjects, and every subject gets one scrolling page. Topic quizzes, the Exam focus pages and the mock exam sit beside those pages.

### 1.3 Concept and feeling

"Dark studio" is a quiet workshop in the evening: a dark canvas where the mathematics is the only thing that glows, and an instrument the student operates rather than a page they scroll past. The feeling words are calm, precise and instrument-like. The anti-feelings are flashy, gamified, corporate-dashboard and decorative. The loved references are Distill.pub articles and 3Blue1Brown's colour-coded mathematics; the hated ones are slide-deck clutter, stock-illustration edtech and streak-and-badge learning apps.

### 1.4 Design principles

1. **Dark by default, light equal.** Dark is the first theme designed and the one shown on first visit; light meets exactly the same contrast floors. The choice persists in `localStorage["nlp.theme"]`.
2. **Concept colour is the only colour inside figures. Chrome uses gold for importance and five family colours for units; file-type colours only on reference chips.** (R90 rewrote this principle; it used to read "Concept colour is the only loud colour. Chrome is neutral, with one quiet accent.") Chrome still has one quiet accent. Q is blue, K is orange, V is green, attention weights are purple and gates run red to green, identically in a formula, a calculation step, a matrix and a figure. The accent is a teal-cyan chosen away from every concept hue, and no gradient is used anywhere, because a gradient would imply a meaning it does not have.
3. **One example, real numbers.** Each subject follows one small example, and its numbers recur in Intuition, Work it out, See it and the compute question. Every displayed number is computed live from `js/core` and never typed into a page.
4. **Nothing in the main flow hides behind a click.** Work it out shows every step at once. Disclosure is kept for answer keys and long derivations the student can ignore.
5. **One idea, one place.** Theory explains, Intuition gives the picture, Work it out shows the arithmetic and its reason, figures show only how the process runs, and Check, Exam and Practise test recall. A figure never carries a definition.
6. **Motion explains change and nothing else.** Section 1.8 states the rule; Section 5 holds the details.
7. **Calm density.** The body size is 16px with generous line height, numbers use tabular figures in a monospace stack, and the page uses surfaces and spacing to group, not boxes inside boxes.

### 1.5 Anti-goals

A page is a failure, even if it works, when it shows a number that was typed rather than computed; refers to class materials, slides, lectures or the sample paper (DECISIONS.md D12 carries over unchanged); puts theory inside a figure; hides worked steps behind buttons or gates; moves for decoration; gamifies progress with streaks, badges or praise; or regresses WCAG 2.2 AA, keyboard use, visible focus or overlay focus management.

### 1.6 What makes it memorable

The page reads as one worked example the eye can follow from top to bottom. The same Q is the same blue in the formula, in step two of the calculation, in the box of the diagram and in the answer option; the same numbers come back in every section; and the last step of a calculation turns into a question the student answers. A pinned jump bar keeps the whole page visible as a table of contents at all times.

### 1.7 The subject page and its jump tabs

Every subject is one scrolling page of up to seven sections in this fixed order: **Theory**, **Intuition**, **Work it out** (named **Walk through** for subjects with no calculation), **See it**, **Check**, **Exam** and **Practise**. Sections with no content are omitted. A pinned row of jump tabs acts as a scroll-spy table of contents: it stays under the page title while the page scrolls, highlights the section in view, scrolls to a section when its tab is clicked, and highlights the last tab when the page is scrolled to the bottom. The routes are `#/<subject-id>` and `#/<subject-id>/<section>`.

```
+--------------------------------------------------------------------------+
| [=] Contents   NLP study                              [Motion] [Dark|Light] |  top bar
+--------------------------------------------------------------------------+
| Unit 4 Attention > 4.2 Scaled dot-product attention                         |
| Scaled dot-product attention                                                |
| (Theory)(Intuition)(Work it out)(See it)(Check)(Exam)(Practise)    3 of 7   |  pinned
+--------------------------------------------------------------------------+
| 1 Theory       - bullets, formula, "In words:" line, [Pitfall] callout       |
| 2 Intuition    one sentence + a figure you can drag                          |
| 3 Work it out  (1) label / calc with real numbers / why                      |
|                (2) ...   (3) ...     every step visible, no buttons         |
| 4 See it       [figure]  caption    [Back]  Step 2 of 4  [Next]              |
| 5 Check        five 4-option questions, one is "compute it"                  |
| 6 Exam         Problem 1 - title [10 marks]   Problem 2 (collapsed)          |
| 7 Practise     write, compare, marking scheme                                |
|   [ ] Mark this subject as studied                                           |
+--------------------------------------------------------------------------+
```

### 1.8 Motion philosophy

Only a change in the concept is animated: a packet travelling between boxes, a bar growing to its new value, a weight settling. The page itself never moves on arrival, on scroll or between routes. This is product UI, so motion stays at levels L0 and L1 of the local scale in Section 5, and concept motion is capped at L1 magnitude (at most about 320ms per move). Under `prefers-reduced-motion`, and when the student turns the Motion switch to reduced, every figure jumps to the end state of each step and the Play control is off. Nothing ever plays by itself: playback exists only when the student starts it with the Play control in See it (6.6), and it can always be paused, slowed or stopped.

### 1.9 The five diagram types

The learning-visualizer vocabulary is reimplemented as React components, never as generated pages. **Flow** draws pipelines and algorithms in See it, with clickable boxes that open their maths. **Network** draws a per-unit concept map showing which concepts feed which. **Timeline** draws NLP history. **Matrix** draws comparisons such as model families and metrics, as a real table. **Hierarchy** draws the unit, topic and subject tree, which is also the sidebar. Section 7.3 gives each one's accessibility contract.

### 1.10 Choices to confirm with Section 1

These are decisions the draft makes where the spec and mockup leave room. The user can reverse any of them before UI work starts.
- The chrome accent is a teal-cyan, not the blue-to-purple gradient of the mockup, so that chrome never borrows the hue of Q or of attention weights.
- The focus ring is neutral (white in dark, near-black in light) so that it is never mistaken for a concept colour.
- Jumping to a section is instant and never smooth-scrolls.
- All five Check questions are on the page together instead of one at a time.

## 2. Tokens

Source of truth: `app/src/styles/tokens.css`, with the dark theme on `:root` and the light theme on `[data-theme="light"]`, plus `color-scheme` set per theme. `app/src/styles/tokens.js` exports `THEMES = { dark, light }` with the same hex values for the contrast test and for canvas or export code that cannot read CSS variables; SVG in the DOM reads the CSS variables directly with `var(--c-q)` and similar, so it follows the theme live. The two files must change in the same commit, and `tests/design/contrast.test.js` fails when a value no longer meets Appendix A. The hex values below were verified by script on 2026-12-13 (Appendix A). Colour literals appear only in these two files.

### 2.1 Colour roles

| Role | Token | Dark | Light | Use |
|---|---|---|---|---|
| Canvas | `--bg` | `#0f1218` | `#f3f5f9` | Page background |
| Raised surface | `--surface` | `#161b24` | `#ffffff` | Panels, figures, cards, answer options |
| Inset surface | `--surface-2` | `#1e2633` | `#e8edf4` | Hover, active tab, inputs, code and calc lines |
| Hairline | `--line` | `#2a3446` | `#d3dae6` | Decorative dividers and panel edges; never the only boundary of a control |
| Text | `--ink` | `#e4eaf3` | `#121824` | Body text, headings, icons |
| Secondary text | `--ink-muted` | `#9fb0c8` | `#465469` | Why lines, captions, counters; also the border of every interactive control |
| Accent | `--accent` | `#3fd0dc` | `#0a6f7c` | Active-tab underline, primary button, progress, links |
| Text on accent | `--on-accent` | `#0f1218` | `#ffffff` | Label on a filled accent button |
| Focus ring | `--focus` | `#ffffff` | `#0a0e16` | Focus outline only |
| Important | `--c-imp` | `#fecf15` | `#a97a04` | Gold, one job: the student's Important topics. Fill of the Important pill, the marker dot, and (through `color-mix`) a faint row or card tint. Never inside a figure; never for anything else |
| Text on Important | `--on-imp` | `#0f1218` | `#121824` | The word on a filled gold pill |

### 2.2 Fixed concept colours

One concept, one colour, site-wide and in both themes. A new figure or page never invents a colour for an existing concept and never reuses a concept colour for another meaning.

| Concept | Token | Dark | Light |
|---|---|---|---|
| Query (Q) | `--c-q` | `#5fb0ff` | `#0b64b8` |
| Key (K) | `--c-k` | `#ffa24d` | `#a64a07` |
| Value (V) | `--c-v` | `#4fd18b` | `#1b6b3a` |
| Attention weights | `--c-w` | `#b88cff` | `#7c3ab4` |
| Gate, closed (red end) | `--c-gate-lo` | `#f2766a` | `#b3261e` |
| Gate, open (yellow-green end) | `--c-gate-hi` | `#b4de4a` | `#4f7000` |

The gate scale is drawn by mixing the two ends, `color-mix(in oklch, var(--c-gate-lo), var(--c-gate-hi) N%)`, so the middle passes through amber and not mud. A gate value is always printed beside its colour. Gate-hi is deliberately yellow-green so that it stays apart from Value green. The KaTeX colour macros keep their names and are mapped onto these tokens by class rules.

The old site carried more concept colours: position, embedding, cell state, hidden state, gradient, masked entry, the diverging pair for negative and positive values, four categorical group colours, candidate and reference text, match, probability and context vector. They are not part of this first token set. Each is added by the extension policy (2.6) when the first migrated subject needs it, and must pass the same checks as the four core concept colours (3.0:1 against the surface and a CIEDE2000 distance of at least 20 from each core concept colour).

### 2.3 Semantic colours

| Role | Token | Dark | Light | Rule |
|---|---|---|---|---|
| Pitfall callout | `--c-pitfall` | `#ff86a8` | `#b01f52` | Border and tag of a Pitfall callout |
| Note callout | `--c-note` | `#009185` | `#01998e` | Border and 12% tint of a Note callout (R90: was gold, which now means Important only). A 3:1 shape, not text, so the tag word is `--ink` |
| Correct | `--c-ok` | `#3fd9b0` | `#0b6b55` | Verdicts only |
| Incorrect | `--c-bad` | `#ff6b7d` | `#b0203a` | Verdicts only |

`--c-ok` and `--c-bad` appear only on feedback surfaces (Check verdicts, the Exam checker) and always with a words-and-glyph pair ("Correct" with a tick, "Not yet" with a cross). They never appear inside a figure, because their hues sit near Value green and the gate red. A callout's tag carries its word ("Pitfall", "Note") in `--ink`, and the colour is the border and a small marker, so the callout never depends on hue alone. Running text on a tinted surface is always `--ink` or `--ink-muted`; coloured text is used only directly on `--bg`, `--surface` or `--surface-2`, the three surfaces verified in Appendix A.

### 2.4 Spacing, radius and type

| Token | Value | Token | Value |
|---|---|---|---|
| `--sp-1` | `0.25rem` | `--r-s` | `0.375rem` |
| `--sp-2` | `0.5rem` | `--r-m` | `0.625rem` |
| `--sp-3` | `0.75rem` | `--r-l` | `0.875rem` |
| `--sp-4` | `1rem` | | |
| `--sp-5` | `1.5rem` | | |
| `--sp-6` | `2.5rem` | | |

| Token | Size | Line height | Use |
|---|---|---|---|
| `--fs-xs` | `0.75rem` | `--lh-tight` | Tags, counters, figure axis text |
| `--fs-s` | `0.875rem` | `--lh-tight` | Why lines, captions, tab labels |
| `--fs-m` | `1rem` | `--lh-body` | Body, bullets, calc lines |
| `--fs-l` | `1.25rem` | `--lh-tight` | Section headings |
| `--fs-xl` | `1.75rem` | `--lh-tight` | Page title |

`--lh-tight` is 1.3 and `--lh-body` is 1.6. Weights are `--fw-body` (400) and `--fw-strong` (600). Font stacks are system-safe and need no download, so the site stays offline:
- `--font-sans`: `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
- `--font-mono`: `ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace`, used for numbers, calc lines and tensor shapes, always with `font-variant-numeric: tabular-nums`.
- Mathematics uses the KaTeX fonts, which ship in the `katex` package and are bundled by Vite.

### 2.5 Layout, motion and structural tokens

These are proposed here so no value is invented inline later.
- Layout: `--w-prose` (`42rem`, the reading column), `--w-page` (`64rem`, widest content), `--w-sidebar` (`17rem`), `--w-rail` (`3.5rem`, the collapsed unit rail on wide screens, 4.1), `--tap` (`2.75rem`, comfortable target), `--tap-min` (`1.5rem`, the WCAG 2.5.8 floor), `--ring-w` (`0.125rem`) and `--ring-gap` (`0.125rem`).
- Sticky offsets: `--topbar-h` and `--tabs-h` are published on `<html>` by JavaScript from the measured bars; both default to `0px`, and `scroll-padding-top` is their sum, so a jump never lands under a pinned bar.
- Motion: `--dur-fast` (`120ms`, hover, focus and press feedback), `--dur-step` (`320ms`, one concept move inside a figure) and `--ease-out` (`cubic-bezier(0.2, 0.7, 0.2, 1)`). Under reduced motion both durations collapse to `0.01ms`.
- Structural constants allowed in CSS without a token: `1px` hairlines, `0`, `100%`, and media-query breakpoints at `30rem`, `48rem` and `64rem`, because media queries cannot read custom properties. SVG user-unit geometry inside a figure is also free.

Unit families and file types (R90). Chrome only: unit cards, sidebar group markers, unit page heading rules, focus group headings, and reference chips. Never inside a figure, a formula or a Check option. The unit number ("Unit 4") and the file-type word ("PDF") are always printed, so colour is a helper and never the signal. These are 3:1 shapes, not text: the label next to the swatch is `--ink`. Mapping in `app/src/styles/families.js`.

| Family | Units | Token | Dark | Light |
|---|---|---|---|---|
| Classical NLP | 1, 2 | `--fam-classical` | `#9a6b23` | `#ac7965` |
| Neural and attention | 3, 4 | `--fam-neural` | `#6a69a3` | `#042e83` |
| Large language models | 5, 6 | `--fam-llm` | `#b94799` | `#490138` |
| Applications and evaluation | 7, 8 | `--fam-apps` | `#027aa0` | `#0a91c8` |
| Responsible AI | 9 | `--fam-responsible` | `#47822e` | `#039e25` |

| File type | Token | Same value as | Label |
|---|---|---|---|
| PDF | `--ft-pdf` | `--fam-llm` | "PDF" |
| Slides | `--ft-slides` | `--fam-classical` | "Slides" |
| Word | `--ft-doc` | `--fam-apps` | "Word" |
| Image | `--ft-image` | `--fam-responsible` | "Image" |

The file-type tokens repeat four family values on purpose (no extra hue). A chip never sits beside a family swatch of the same value in a way that depends on that match, because the type word is printed.

### 2.6 Extension policy

A missing token is proposed by the builder with a name, a value and a reason, approved by the session owner or the user, then added to `tokens.css`, `tokens.js` and this section with a Section 11 entry. A colour proposal must carry its contrast numbers. An inline value is never invented. Since R90 the policy also covers chrome hues: a new one must beat the distances of Appendix A.7 or be logged there as a shortfall with its measured number. The light theme cannot reach 20 for every pair (A.7); a proposal does not get to lower the dark floor.

## 3. Constants and variables

Constants, identical on every subject page:
- The seven sections, their order, ids (`theory`, `intuition`, `work`, `see`, `check`, `exam`, `practise`) and heading style.
- The pinned jump tabs and their scroll-spy behaviour.
- The concept colours and the callout, formula and step anatomy of Section 6 and Section 7.
- The caption and counter pattern of See it ("Step i of n") and the "n of m" pattern of Check.
- The theme, the focus ring, the skip link and the sidebar.

Variables, free to differ per subject:
- Whether the second section is Work it out (`kind: "calc"`) or Walk through (`kind: "walk"`).
- The Intuition figure and the See-it figure, and whether See it uses Flow or another figure.
- The number of steps and the example numbers, supplied by the subject's `bind()`.
- Which diagram types a subject needs for its own pages (Timeline for history, Matrix for comparisons).
- There is no per-unit accent hue. The old site tinted chrome by unit; the new site keeps one accent so that colour carries concept meaning only.

## 4. Layout and accessibility

### 4.1 Shell and grid

The shell has a top bar, a collapsible sidebar and a main column. As built (`app/src/shell/Layout.jsx`), the top bar holds the Contents button, the site name as a link home, the "Reduce motion" switch and the theme button. On wide screens the Contents button toggles between the full sidebar and the collapsed unit rail; on narrow screens it opens the drawer. The motion switch is a toggle button with `aria-pressed`; its name stays "Reduce motion" and the visible "on" or "off" is `aria-hidden`. It reads on when the student turned it on or when the operating system asks for reduced motion; in the second case the switch cannot lift the system setting, so it stays on, is `aria-disabled` (still focusable) and says why (R84). While reduced motion is on, the note in Section 8 sits on its own row under the top bar and is the switch's `aria-describedby` description, never a tooltip. The theme button names the theme it switches to. The sidebar (`app/src/shell/Sidebar.jsx`) is a nested list of units, topics and subjects, with a "Check this topic" link under each topic. Group toggles are buttons with `aria-expanded`, the current item has `aria-current="page"`, and the nav is named "Contents". The sidebar keeps the current item in view by moving its own scroll only. The wide-screen state is stored under `localStorage["nlp.rail"]`: `open` shows the full sidebar (the default) and `rail` shows the collapsed unit rail described below. A stored value outside those two falls back to `open`. Above the tree the sidebar shows "n of 94 subjects studied", and a subject the student marked studied carries a tick and ", studied" in its link name (R81). The tree is one tab stop with arrow-key movement inside it (7.3, R82). As built in R91: each unit button has a small square marker in its family colour (`--fam-*`, `aria-hidden`, shape only, the unit number is printed), and an important topic or subject row carries the gold dot and tint of 7.3 beside the pill; the studied tick stays `--accent`. The rows reserve a 1rem left gutter for the dot, so numbers line up.

**Important only (2026-12-16).** A switch named "Important only" sits at the top of the sidebar, above the studied count and the tree. The narrow-screen drawer renders the same sidebar, so the switch is at the top of the drawer too. It is not in the top bar. When the switch sat in the top bar, the sticky bar measured 169px tall at a 320px viewport, which took too much of the screen, so the switch was moved. The top bar keeps the four controls listed above. The switch is a toggle button with `aria-pressed`. Its name stays "Important only", and the visible ": on" or ": off" is `aria-hidden`. The choice is stored under `localStorage["nlp.important"]` as `full` (the default, everything shown) or `important`, and a stored value outside those two falls back to `full`. When it is on, the sidebar shows only the topics that hold an important subject, and under each of those only the important subjects. Each kept topic also keeps its "Check this topic" link, and each kept unit keeps its "Unit overview" link. A unit with no kept topic is dropped, unless it holds the current page. The current page's unit, topic and subject always stay in the tree, even when they are not important, and the "Exam focus" link always stays. When the switch is on, the unit overview pages for all nine units, units 6 to 9 included, list only important topics and subjects. Under the Topics heading they show a count line, "Showing X of Y topics and A of B subjects (important only).", whenever at least one topic is kept. The subject count covers the subjects hidden inside kept topics too. The count line carries a "Show all topics and subjects" button, which turns the mode off through the announcing setter and focuses the Topics heading. A unit with no important topic shows the empty state "Important only is on, and this unit has no important topics.", which has its own "Show all topics" button. The mode can be turned off from the sidebar switch, the count-line button or the empty-state button. On units 6 to 9 the stub topic titles are `h3` headings under an `h2` "Topics" heading. The concept map, Home, the topic Check pages and the subject pages are not filtered. The concept map carries a note saying it shows all subjects. Every change of mode, from the sidebar switch or from the empty-state button, is announced once through the polite status region in `Layout`: "Contents and unit pages now show important topics only (N topics)" or "Contents and unit pages now show all topics". The region is cleared and then set after 60 ms, so a repeat of the same text is announced again.

**Collapsed unit rail (2026-12-16).** On a wide screen (above 768px, `48rem`), the Contents button can collapse the full sidebar into a 3.5rem (`--w-rail`) rail of the nine unit numbers. `Layout` renders `app/src/shell/UnitRail.jsx` only when `nlp.rail` is `rail` and the screen is wide. The rail is a `<nav aria-label="Units">`, or `aria-label="Units, important only"` when the Important only switch is on. In that mode a 44px "Show all" button, with a gold dot, sits under Expand contents. It is named "Show all units, turn off Important only" and shows only while Important only is on. It turns the mode off through the announcing setter and moves focus to Expand contents first, because the button unmounts. The word "Key" is gone: "Key" already means the attention K matrix, and the rail had no way back to all units. Each unit is a link named "Unit N, Title", and its visible text starts with the same "Unit N". A link is at least 44px tall (`--tap`). The current unit carries `aria-current="page"` on its unit overview and `aria-current="true"` when it holds the current subject or topic. No other unit is marked, and no unit is marked on an Exam focus page. The rail uses plain tab order: the Expand contents button, then the Show all button when it shows, then one tab stop per unit. The skip link bypasses it. The Expand contents button is named "Expand contents", carries `aria-expanded="false"` and sets `nlp.rail` to `open`. Focus moves to the Contents button first, because the rail button unmounts. Only the Expand contents button is sticky at the top of the rail. The Show all button is not sticky, so on a short screen it scrolls away with the unit links. Expand contents stays on screen, so it is always the reachable way back to the full sidebar. The rail reads the same `railUnits` rows as the sidebar, so Important only hides the same units. When the current unit is off screen, the rail moves only its own scroll to bring it into view, below the sticky Expand contents button. The step is rounded up with `Math.ceil`, so the unit is at most a sub-pixel short. The rail's scroll padding at the top is the tap size plus a gap, so a keyboard-focused link is never hidden under the sticky Expand contents button (WCAG 2.4.11, section 4.4). The rail refits through a `ResizeObserver` on the nav, not a window resize listener, because a short screen changes the rail height and a change in the top bar height also changes it. A top bar height change, such as the Reduce motion note wrapping, refits the rail too. The width change is instant, with no animation. Under forced colours, every unit link has a 2px system `Canvas` border and the current unit has a `Highlight` border, so nothing shifts; the base focus ring applies. The Exam focus section is not in the rail, so a student reaches it from Home or after Expand.

The main column is centred, at most `--w-page` wide. Prose and theory bullets stay within `--w-prose`, which keeps lines near 65 characters. Figures may use the full column. Sections are separated by `--sp-6` spacing and a `--line` rule, with each section heading in `--fs-l` preceded by a small numbered tag.

### 4.2 Responsive behaviour

- At 1440px the sidebar is open and the main column is centred.
- Above 768px the Contents button toggles between the full sidebar (`--w-sidebar`, `17rem`) and the collapsed 3.5rem unit rail (4.1). The full sidebar cannot be hidden entirely on a wide screen.
- At 768px (the tablet breakpoint, `48rem`) the sidebar becomes a modal drawer opened from the contents button.
- At 375px and down to 320px the page is a single column with no sideways scroll. The jump tabs are one row that scrolls inside its own strip, with the current tab scrolled into view; a tab strip is a composite widget, so this is allowed. While the strip scrolls it is a focusable group named "Section links (scrolls sideways)"; when everything fits it is not focusable and has no role, and the links stay tabbable either way. A figure or table that is inherently two-dimensional scrolls inside a focusable, named region and the rest of the page does not.
- Text must survive 200% zoom and a 320 CSS pixel reflow; targets are at least `--tap-min` and comfortable controls use `--tap`.

### 4.3 Accessibility floors (WCAG 2.2 AA)

These floors cannot be simplified away:
- **Contrast in both themes.** Body text 4.5:1 or better, secondary text 4.5:1 or better, concept and semantic colours at least 3:1 as graphical objects on `--surface` (the test floor) and in fact at least 4.8:1 on all three surfaces, so they also work as text. Appendix A records the numbers.
- **Keyboard and focus.** Every control is reachable and operable by keyboard. Every overlay (the MathPanel dialog, the mobile drawer) traps focus, closes on Escape, names itself and returns focus to its trigger.
- **Feedback on every mutation.** Choosing a Check option, checking an answer, marking a subject studied and switching theme all produce a visible, announced result.
- **Undo or confirm on every destructive action.** The only destructive actions are clearing saved mock-exam state and clearing progress; each asks for confirmation naming what is lost.
- **Loading, empty and error states on every data view,** specified per section in Section 6.
- **Colour never stands alone.** Every concept colour sits beside its word or symbol, gate values are printed, callouts carry a tag word, and verdicts carry words and a glyph.

### 4.4 Focus ring

Every focusable element shows `outline: var(--ring-w) solid var(--focus)` with `outline-offset: var(--ring-gap)` on `:focus-visible`. The ring is neutral on purpose: white on the dark theme (at least 15:1 on every surface) and near-black on the light theme (at least 16:1). The gap keeps the ring visible against a filled control. The ring is never removed, and a pinned bar must not hide a focused element (WCAG 2.4.11), which `scroll-padding-top` guarantees for in-page jumps.

### 4.5 Skip link and landmarks

The first focusable element on every route is a "Skip to main content" link. It is visually hidden until it receives focus, and then it must become visible: positioned at the top left, on `--surface-2`, with `--ink` text and the standard focus ring, above every bar. This was a deferred review note and is a requirement of the build, not an option. Activating it moves focus to `<main tabindex="-1">`. When the page changes (the first path segment, not the section), focus moves to the page `<h1>` (`tabindex="-1"`), the document title updates to "<h1> | AIAC 536 NLP Study" (the home title is not doubled), and a polite status region announces the h1 text. A section change within a subject does not move focus to the top of the page; the jump tabs handle section focus (6.2). Landmarks are `header`, `nav` (sidebar, with a name), `nav` (jump tabs, with a name), `nav` (the collapsed unit rail, named "Units" or "Units, important only", present only on a wide screen with the sidebar collapsed), `main` and one `footer`.

### 4.6 What the design cannot establish

Contrast numbers are computed and tested. Keyboard behaviour, focus order, announcements and reflow are specified here but are established only by Vitest, Playwright and axe runs and by a browser pass; screen-reader behaviour needs assistive-technology testing, which no automated step replaces.

## 5. Motion

**Purpose test.** A motion is allowed only if, with it removed, the student would lose information about how the idea changed, and the end state is still shown as a static picture. Anything else is removed.

**Levels, as used on this site (local definitions).**

| Level | Meaning | Allowed here |
|---|---|---|
| L0 | No motion, instant change. | Everywhere, and the reduced-motion result of every level. |
| L1 | Short feedback or a single concept move, at most `--dur-step`. | Hover, focus and press feedback (`--dur-fast`); inside a figure, the elements that changed between two steps (`--dur-step`). |
| L2, L3 | Choreographed, ambient or decorative motion. | Nowhere. This is product UI. |

**What moves.** Inside See it, a step change animates only what changed: a packet moves along its edge carrying its shape label, a bar grows from its old value to its new one with `transform`, a weight settles. Elements that did not change do not move. Intuition figures respond directly to the student's drag with no easing beyond what the student does.

**What does not move.** The page, sections, tabs, routes and panels never animate on arrival, on scroll or on a route change. Jumping to a section is instant. There is no idle loop, parallax, scroll-jacking or attention pulse.

**Interruption.** Every move is interruptible and the latest state wins; Back and Next during a move finish it and show the new step at once. Going backward shows the earlier state without reverse animation.

**Reduced motion.** Under `prefers-reduced-motion: reduce`, or when the Motion switch (stored as `nlp.motion`) is set to reduced, all durations collapse and every figure draws the end state of each step at once. The switch can only add reduction. Playback never starts by itself in any mode, and under reduced motion the Play control is off and says why (6.6). Each step's end picture and its caption must be enough to learn from; a figure that needs its animation to be understood fails review.

**Tooling.** CSS animates See-it figures: transitions cover L1 feedback, a keyframe moves the packet dot along a straight edge, and `offset-path` with `offset-distance` carries it along a curved (loop or skip) edge. Where the browser lacks `offset-path` the dot rests at the arrow tip, as it does under reduced motion. Durations collapse under the same preference and switch. The `motion` package is not a dependency: it was removed (Section 11, ledger R35), and `app/src/figures/useReduced.js` is a plain `matchMedia` hook with a live `change` listener that also watches `data-motion` on `<html>`. Only `transform`, `opacity`, `offset-distance`, an SVG presentation attribute such as `stroke-dashoffset` and a small background colour may animate, never layout properties.

**Announcements.** A step change made with the figure's own controls updates the polite caption region. A change caused by dragging in an Intuition figure is not announced per frame; the region is muted while dragging and announces the final values once.

## 6. Surface patterns

### 6.1 The subject page

One scrolling page per subject at `#/<subject-id>`, made of a title block, the pinned jump tabs, up to seven `<section id aria-labelledby>` elements and a studied checkbox at the foot. A subject whose unit is not yet migrated shows a short page with a link to the same subject in the old site ("Open this subject in the current site").

Shared states for all sections:
- **Loading.** As built (`app/src/pages/SubjectView.jsx`), the main region shows the page title (the curriculum title, not the subject file's title) and the static text "Loading…" in a `role="status"` paragraph, with no spinner or animation. The subject's text and its calculation module load together when the subject opens (R72, see 7.1 and the registry note below). Each figure's own lazy chunk shows "Loading figure…" while it loads.
- **Empty.** A section whose content is absent is omitted from the page and the tabs. If no section is present at all, the page says "Nothing to show for this subject yet." (`app/src/subject/SubjectPage.jsx`).
- **Error.** Two levels, as built. A failed subject load (text or bind import) replaces the page body with "This subject could not be loaded.", the error message in a `code` element and a "Try again" button; a load failure also offers "Reload the page". A section that throws is caught by its own `SectionBoundary` (`app/src/subject/SectionBoundary.jsx`), which replaces only that section's body with "This section could not be drawn. The rest of the page still works." and the error message, and offers "Try again" (it resets the boundary and re-renders the section; focus moves to the section heading when it works, and stays on the button with a status "Tried again. The section still could not be drawn." when it fails again) or, for a load failure, "Reload the page" only, because React keeps a rejected lazy chunk rejected (R85). A throw outside any section reaches the route-level `RouteError` (`app/src/pages/RouteError.jsx`), which renders inside `Layout`, so the top bar and sidebar stay: "Something went wrong", "This page could not be shown. Reload it, or go back to the overview.", a Reload button and a link to the overview.
- **Lazy page chunks (R89).** `SubjectRoute` renders a subject through the lazy `SubjectEntry` and a topic Check page through the lazy `TopicQuiz`; the fallback is the page's own h1 plus a `role="status"` line ("Loading…" or "Loading questions…"), and keyboard focus on that h1 moves to the page's h1 when the chunk arrives. The entry chunk holds the shell, Home, the sidebar and the curriculum only; see the 11 log entry R89 for the sizes.
- **Registry and lazy load (R72).** `app/src/subjects/registry.js` maps each migrated subject id to `{ load, figures }`. `load()` imports the subject text (`js/units/<unit>/text/<id>.js`) and the subject's binding module (`app/src/subjects/<id>.js`) together and resolves `{ subject, bind }`, so the calculation code (`js/core` modules used by `bind`) is not in the entry chunk. `figures.intuition` and `figures.see` are `React.lazy` imports, loaded only when their section renders. The unit overview page is also lazy, because it pulls in `@xyflow/react`. The entry chunk ceiling is enforced by `tests/scripts/bundle.test.js` (Section 11, R72).

### 6.2 Jump tabs

- **Element.** As built (`app/src/subject/JumpTabs.jsx`), a `<nav aria-label="Sections">` holding a list of links, one per present section, with labels Theory, Intuition, Work it out (or Walk through), See it, Check, Exam, Practise. They are links, not `role="tab"`, because the sections are one page and not panels. The current link has `aria-current="true"`. A plain counter "3 of 7" sits at the end on wide screens.
- **Pinned.** The bar is `position: sticky` directly under the top bar, on `--bg` with a `--line` bottom rule, and publishes its height as `--tabs-h`.
- **Scroll-spy (reading line, R26).** As built in `app/src/subject/useScrollSpy.js`, a moving reading line replaces the earlier band rule and the IntersectionObserver. Let `p = scrollY / (scrollHeight - innerHeight)`, clamped to 0 to 1 (0 when the page does not scroll). The line starts a third of the way down the space below the pinned bars and moves down to the viewport bottom as the page reaches its end: `line = top + p * (innerHeight - top)`, where `top = bars + (innerHeight - bars) / 3` and `bars` is the measured `--topbar-h` plus `--tabs-h`. The active section is the last one whose heading top is at or above the line; if none is, the first one. `scroll` and `resize` listeners are throttled with `requestAnimationFrame`. Because `p` reaches 1 at the end of the page, the last section is active there even when its heading never reached the upper line. The initial state is read from the current scroll position when the page mounts, and the route section (`#/<id>/<section>`) is scrolled to instantly on load.
- **Pin.** A click on a tab pins the active tab to the clicked section (`pin(id)`). The pin holds until the next user input (wheel, touchmove or keydown), so the scroll that the click causes does not move the highlight through the sections on the way.
- **Click.** Activating a tab scrolls instantly to its section, replaces the URL with `#/<subject-id>/<section>` (history replace, so Back does not step through tabs) and moves focus to that section's heading (`tabindex="-1"`), so the next Tab continues in the content.
- **Legacy links.** A route whose section is an old part id is replaced with its new section: `theory` to `theory`, `dataflow` and `step` to `see`, `exam` to `exam`, `trainer` to `practise`. An unknown section falls back to `theory`.
- **Look.** Tabs are `--fs-s`, `--r-l` rounded, `--surface` fill with a `--line` border. The current tab uses `--surface-2`, `--ink` text and a 2px `--accent` underline, so it is told apart by more than colour.
- **Keyboard.** Tab moves through the links in order, Enter activates, and nothing traps focus. On narrow screens the strip scrolls and the current tab is kept in view. The scroller is a wrapper around the list, so the list and its items keep their semantics; the wrapper becomes a focusable, named group only while it scrolls, so a keyboard user can scroll the strip with the arrow keys.

### 6.3 Theory

- **Purpose.** Give the student the facts and formulas to write in an answer.
- **Content.** A list of theory items. Each has a label (`h3`), bullets (`points`, at most 60 words per item), an optional formula with its mandatory "In words:" line, and optional item-level callouts.
- **Layout.** Items stack in the prose column. Bullets use real `<ul>`; a formula is a display equation in a `--surface` panel with the "In words:" line directly beneath it in `--ink-muted`; a callout follows the item it clarifies. Concept colours inside formulas follow Section 2.2. Inline maths `$...$` follows the rules in 7.2.
- **States.** Loading, empty and error as in 6.1. A formula that fails to render shows its TeX source in a `code` element, never raw `$` signs or a blank.
- **Keyboard.** All content is read in order. A formula wider than its panel scrolls inside a focusable, named region.

### 6.4 Intuition

- **Purpose.** Give the picture before the arithmetic.
- **Content.** One plain-language sentence or short passage of at most 80 words (excluding inline maths), and one live figure the student can manipulate, for example by dragging a vector.
- **Layout.** The text sits above or beside the figure in a `--surface` panel; on narrow screens the figure follows the text. A one-line instruction under the figure says what to do ("Drag q to change it.").
- **States.** The figure has its own loading text and error fallback ("The figure could not be drawn. The text above still explains this step.") with "Try again".
- **Keyboard.** Every draggable handle is a focusable element with a name and a value; arrow keys move it by a small step and Shift with an arrow moves it by a larger step, and a numeric input for the same value is provided. Dragging is never the only way (WCAG 2.5.7).

### 6.5 Work it out and Walk through

- **Purpose.** Show the complete hand calculation as the exam would expect it, so the student can reproduce it.
- **Content.** The subject's `workItOut` steps. The heading is "Work it out" when `kind` is `calc` and "Walk through" when `kind` is `walk` (subjects with no calculation, such as ethics or history, step through a process or a worked case instead).
- **Layout.** One ordered list. Every step is visible at once and nothing is gated, collapsed or interactive. Each step is a row: a numbered marker, the step label in `--fw-strong`, the `calc` line with real values in `--font-mono` (for `calc`) or body text (for `walk`) on a `--surface-2` strip, and the one-line `why` in `--ink-muted` beneath. Inline `$...$` inside a calc line renders as KaTeX. Concept colours mark the quantities (Q blue, weights purple, and so on). A Note callout may close the section where two answers are both correct (for example the exact and the hand-rounded output of the golden attention example).
- **States.** Loading, empty and error as in 6.1. A calc line that fails to fill (a missing value) is a build-time failure, not a runtime blank; the section's error boundary is the last resort.
- **Keyboard.** The section contains no interactive control, so the Tab order skips it; its content is read in order as an ordered list.

### 6.6 See it

- **Purpose.** Let the student watch the process run, one move at a time.
- **Content.** The subject's `seeIt` steps (a caption each) and one figure component that receives the current step index and the subject's `values`. For a pipeline the figure is Flow.
- **Layout.** A `<figure>` with the figure above its controls: a Back button, the text "Step i of n", a Next button, a Play button and a Speed select, then the step's caption (one sentence, procedural, never a definition). A row of n small segments, `aria-hidden`, shows progress. The figure shows live values and tensor shapes.
- **Behaviour.** Back is inactive on step 1 and Next on step n (with `aria-disabled`, so focus is never lost). The caption region has `aria-live="polite"`. ArrowLeft and ArrowRight change step while focus is inside the figure region. **Play.** Playback is started by the student only and never on load. The one Play button is named "Play steps" and becomes "Pause steps" while it runs (the name changes; `aria-pressed` is not used). The Speed select (label "Speed"; Slow 3 s, Normal 1.8 s, Fast 1 s per step; Normal by default) can change while it runs. Playback moves one step per tick and stops by itself on the last step, with focus left on the Play button; Finished is read once, appended to the caption's own live region, so a step is never announced twice. Play on the last step starts again from step 1. Back, Next, an arrow key, opening a box, a hidden tab or the figure leaving the viewport each pause it, so a moving figure can always be paused, stopped or hidden (WCAG 2.2.2). Under reduced motion (OS setting or the Motion switch) the Play button is `aria-disabled` and the Speed select disabled, with the visible text "Play is off while reduced motion is on. Use Back and Next." tied to both, and turning reduced motion on while it runs stops it. In Flow, each box is a button; activating it (click, Enter or Space) opens the **MathPanel**, a modal dialog showing that box's maths with the current numbers, with a focus trap, Escape and a Close button to dismiss it, and focus returning to the box that opened it. It is a native `<dialog>` opened with `showModal`, named by its title. The title heading exists only while the dialog is open, so a closed dialog never leaves an empty heading in the page.
- **Flow can show the data, not only the stages** (requirement R71: animate the example through every stage of a model or algorithm). A box can carry short `lines` and a `grid` of live numbers (printed with the shared number format, a marked cell, row or column drawn bold and framed, never by hue alone); it grows in height, and a wide grid in width, to fit. The numbers are also given as sr-only text (size, each row, the marked item), never as a fake table. A box with a `reachedAt` step is `idle` (dashed border), `active` (thick accent border, `aria-current="step"`) or `done` (solid border and a check mark, read as "done"), and may show its numbers only once reached. An edge is straight (default), a `loop` (a rounded back-edge for recurrence, repetition or feedback) or a `skip` (a dashed residual edge that arcs over the boxes between), between any two box sides, so stacked boxes join top to bottom. The packet dot rides the edge path. A dashed frame with a badge such as "x6 layers" groups the boxes that repeat. The hidden edge list says "from A back to A" and "A skips to C". Below the diagram, an In and Out strip (StepData) prints the lit stage's input and output values. Authors build the repeated stage, packet and lit-edge boilerplate with StageFlow.
- **Wide diagrams.** A Flow of five or more boxes is wider than the column on most screens. The layout stays as drawn and the diagram scrolls sideways inside its own region. When the step changes, or a box receives focus, the lit part of the diagram is scrolled into view inside that region, as little as needed, and never by scrolling the page. The scroll is smooth, and instant under reduced motion. While the diagram overflows, the text "The diagram scrolls sideways." appears under it and is part of the accessible description of the scroll region, so the cue never depends on seeing the scrollbar.
- **States.** Loading text, an error fallback as in 6.4, and, under reduced motion, an immediate end state for every step with the same controls.
- **Keyboard.** Tab reaches Back, Next, Play steps, Speed, then each Flow box in reading order. Arrow keys step while focus is in the region. Escape closes the MathPanel.

### 6.7 Check

- **Purpose.** Test intuition with mock-test questions, and let the student find out why each wrong option is wrong.
- **Content.** Exactly five questions per subject, each with four options. One question is the "compute it" question, which uses a fixed alternative set of input numbers shown in the question, with four numeric options computed live from `js/core`: the correct value and three distractors built from common mistakes.
- **Layout.** All five questions are listed on the page in order. Each is a `<fieldset>` with a `<legend>` ("Question 3 of 5") and four options as native radio inputs in boxed rows. The compute question carries a "Compute it" tag and shows its input numbers in a `--font-mono` strip. The strip prints one `Label = value` entry per input, in the order of `compute.input`. The label is the plain-words label from `compute.labels` when the subject gives one for that key, and otherwise the key itself turned into lowercase words (`blockedKey` reads "blocked key", `nSrc` reads "n src", a trailing digit stays with its word). Every list value is shown in square brackets, nested lists included ("[2, 0]", "[[1, 0], [0, 1]]"), so a list is never mistaken for separate inputs. The four options of the compute question are formatted one by one (R69): an option whose value is a whole number prints as that integer, and every other option prints at four decimal places, so a set of 0.015625, 4, 4.6667 and 64 reads "0.0156", "4", "4.6667" and "64". The rule is per option, never per set, and a negative zero prints "0". Each option's accessible name is its letter, a full stop and the option text ("A. One of them must be computed wrongly..."), so the letter never runs into the text; the full stop is a hidden node outside the label and adds nothing to the visible row.
- **Behaviour (R31, as built in `app/src/sections/Check.jsx`).** Selecting an option only selects it: native radio arrow keys move and select without locking, so a keyboard or screen-reader user can browse the four options. Each question has its own "Check answer" button. The button is `aria-disabled` until an option is selected; pressing it early shows "Choose an option first." and announces it. Only "Check answer" locks the question: the fieldset becomes disabled and focus moves to the verdict so it is not lost. A question can be changed freely until it is checked. Every option then shows its own `why` explanation: the correct option is marked with a tick and the word "Correct", a wrongly chosen option with a cross and the words "Not correct", and the other options with their explanation only. The verdict is announced in a polite status region. When all five are checked a summary reads "n of 5 correct" and a "Start again" button appears; "Start again" clears all five questions and focuses the first one. Subject Check results do not mark a subject studied by themselves.
- **Topic quiz.** `#/<unit>-<topic>-check` gathers the Check questions of every subject in the topic, with a heading per subject and an "n of m" result, in subject order. Topic quizzes do not count toward subject progress.
- **States.** Empty: "This subject has no Check questions yet." Error and loading as in 6.1.
- **Keyboard.** Each fieldset is a radio group: Tab enters it, arrow keys move between options, Space selects.

### 6.8 Exam

- **Purpose.** Exam-style long questions, kept from the old site.
- **Layout.** Each problem has the heading "Problem N · title" and one marks pill ("1 mark", "10 marks"). The first problem is open and problems from the second on are collapsed `<details>`. Parts with a numeric answer use a live checker. Model answers sit in a closed answer key.
- **Checker box.** The hint reads "Separate numbers with commas, and type each number without commas inside it: 25000000, not 25,000,000." followed by the tolerance. When the count of numbers is wrong and a typed token looks like a number with thousands commas (a lead of one to three digits, then groups of exactly three), the message adds "It looks like a number has commas inside it: type 25000000, not 25,000,000." with the learner's own token. Valid input is parsed exactly as before. Every checker input is a labelled control with a name of its own: inside the Exam the name carries the problem and part ("Problem 2, part 3 answer"), and an authored label keeps its words and gains that part name after it. Each checker owns one polite status region for its result, so a message always stays with the checker that produced it, and editing a box clears only that checker's message.
- **Behaviour.** The checker takes the student's numbers and a tolerance; success reads "Correct: within ±0.001." and failure names which numbers are off but not their values ("Not yet: #2 is off by more than 0.001."). "Reveal next step" shows one working step at a time, then "Reveal answer" shows the answer. Mixed nested arrays flatten without error.
- **States.** Empty: "This subject has no exam problems yet." Error and loading as in 6.1.
- **Keyboard.** Details toggle with Enter and Space, inputs are labelled, and results are announced in a status region.

### 6.9 Practise

- **Purpose.** Rehearse writing a full answer.
- **Layout and behaviour.** The student writes an answer, compares it with the model answer, and sees the marking scheme and the common mistakes. Behaviour is that of the old answer trainer. All text goes through the maths renderer and never into an HTML sink. The time-up alert exists only while it has a message: the page never holds an empty `role="alert"`.
- **States.** Empty: "This subject has no practice question yet." Error and loading as in 6.1.
- **Keyboard.** The writing area and every button are labelled; the model answer is behind a disclosure that starts closed.

### 6.10 Other surfaces

As built: unit pages exist (`app/src/pages/UnitOverview.jsx`, with the Network concept map and topic lists; units without a map use `UnitOverviewStub.jsx`), topic quizzes exist (`TopicQuiz.jsx`), and the home page (`Home.jsx`) is the overview described below (R83). The Exam focus pages are built (R87, below). The mock exam is built (R88, below). Each of these gets its own entry in this section when it is built. The mock exam keeps its time-up message: "Time is up: 18 minutes used. Stop writing and check your marks."

- **Exam focus pages (R87).** Five views under one lazy route (`app/src/pages/focus/`, chunk kept out of the entry because it holds the question bank and `js/core`). Ids: `#/focus` (also `#/focus-start`) the overview; `#/focus-fg-<unit>` a group; `#/focus-<topic>` a topic page (twenty, one per focus topic, for example `#/focus-qkv`); `#/focus-papers` the papers list; `#/focus-paper-N` one timed paper. A section part after the id (`#/focus-qkv/q2`, `#/focus/papers`) scrolls to the block with that element id. Each page has one `<h1>` equal to the curriculum title, a breadcrumb of its parents (the h1 is not repeated), a "Loading…" state with the same `<h1>`, and the page error boundary; a question that throws shows the section error with "Try again" and the rest of the page stays. Content comes from `js/focus/` (pure re-exports of `js/units/focus/text`, the live-value code `js/units/focus/compute.js`, score and storage helpers); the old site's modules are untouched.
  - **Overview.** Lede, a facts list (50 marks, 90 minutes, any 5 of 6; the focus-topic, sample-question and paper counts), three study steps, "n of 96 skills ready (ticks are saved in this browser)", then one `<h2>` per group (a link to the group page) holding one card per topic as an `<h3>`, then "Sample papers". A topic card has the title with an "Important" pill when any of its subjects is on the priority list (`js/importance.js`), why it is asked, a "What you must be able to do" disclosure of native checkboxes with an "n of m ready" counter, "Learn it" links to the matching subjects (each with its own pill) and a filled "Practise n sample questions" link. A group page lists the same cards as `<h2>`; the papers page lists the three papers with their saved status ("Marked: 31 of 50", "In progress: 12:30 used of 90:00").
  - **Topic page.** Lede, "Before you practise" (Learn it links and the skills, open), then one section per question: "Question n of m" with marks, minutes and kind pills, the prompt, and parts. Each part has a "Try it" area: numeric parts use the shared `Checker` (same hint, tolerance, thousands note and status as the Exam section; the checker name carries "Question n, part (b)"); written parts get a labelled text box saved in this browser 400 ms after the last key and on leaving. The model answer is a closed `<details>` named "Show the model answer to part (a)" with "Write your own answer first."; it holds the answer and the live values ("Computed live from the question's numbers"). "Marking scheme" and "Mistakes that lose marks" are two more closed disclosures. A topic with no questions says "No sample questions yet".
  - **Paper page.** Three phases in one page, saved per paper under the old keys so an attempt carries over. Ready: the rules, the time plan and "Start the paper"; no question and no answer is in the page. In progress: a status bar (a 90-minute countdown as `role="timer"` with `aria-live="off"`, Pause or Resume, "n answered, m skipped", Finish and review, Discard attempt, "Saved hh:mm"), sticky from 40rem; a rule line that says how many questions count; the answer sheet, locked while paused and at time up, one text box per part and a "Skip question n" checkbox. Minute warnings at 10, 5 and 1 are announced in a polite region; time up raises one `role="alert"` ("Time is up: 90 minutes used. Stop writing and finish the paper to mark yourself."), stops the clock and moves focus to Finish. A reload returns to the same phase with the timer paused ("Welcome back..."). Finish and Discard ask first in a modal dialog (Cancel takes the first focus, Tab wraps, Escape cancels, focus returns to the opener). Review: each answer beside its model answer, the marking scheme and mistakes, a marks box per part (0 to the part's maximum, steps of 0.5; an emptied box keeps the last good value, an invalid one raises an alert as in 6.11) and a live score of the best five attempted questions. Retake asks first and clears the saved attempt. A phase change moves focus to the phase heading.
  - **Rules kept.** No visible text names slides, lectures, class files, the sample exam or a source (the panel heading reads "Computed live from the question's numbers", not a file name); every `$...$` goes through `MathText`; storage that refuses a write is said in words and never throws; the sidebar has one closing "Exam focus" link to `#/focus`, and the home page links there too (R83).

- **Mock exam (R88).** `#/focus-mock` (the old address `#/mock-exam` redirects there), in the lazy focus chunk, one `<h1>` "Mock exam". It is the practice-paper sheet with a drawn paper and a slot guide, not a second sheet: the three fixed papers and the mock exam share one component (`PaperSheet` in `FocusPaper.jsx`, with the clock, pause lock, skip rule, confirm dialog, saved attempt and marks boxes of R87).
  - **Setup.** The paper facts and rules, then "Paper number (optional)" with a hint and "Start the mock exam". No question or answer is in the page before Start. An empty box draws a random paper; whole digits (up to nine) give the same paper every time, and anything else raises one `role="alert"` ("Use whole digits only, up to 9 of them, or leave the box empty.") with `aria-invalid` on the box.
  - **The draw.** Six questions from the 47 sample questions through the old core's weighted draw (`buildPaper` in `js/core/mockexam.js`, nothing forced): one question per focus topic, so six different topics; three explain-and-compute questions first, then three theory questions (the old core's split; it defines no 4-4-2 split). A topic with an Important subject has weight 2, any other 1, so priority topics come up about twice as often. The paper number is shown on the sheet.
  - **Sheet.** As in R87 (a `role="timer"` countdown with `aria-live="off"`, minute warnings at 10, 5 and 1 in the polite region, one time-up alert at 90 minutes). Added for every paper: a pace line ("Slot 2 of 5: minutes 18 to 36, 12 minutes left in this slot. You are on pace.", from the old core's `pacing`, not live) and, when a slot of 18 minutes ends while the paper runs on, one note and one polite announcement: "Slot 1 of 5 is over. Time is up: 18 minutes used. Stop writing and check your marks. Move to the next question; the paper clock keeps running." The note is not an alert, stays until the next slot ends, and the sheet stays open. The last slot boundary is the paper's own time up, which keeps the R87 alert and removes the slot lines.
  - **Saved state.** One attempt in this browser (`nlp.focus.paper.mock`: phase, elapsed time, answers, skips, marks, the paper number and the six question ids). A reload rebuilds the same six questions from the saved ids and returns paused ("Welcome back..."); a record whose ids are no longer valid is ignored and Setup shows.
  - **Destructive actions (4.3).** "Discard attempt" and "Retake this paper" ask first in the modal dialog (Cancel first focus, Tab wraps, Escape cancels, focus returns to the opener) and name what is lost; a confirmed discard or retake clears the record and returns to Setup with focus on "The paper". Finish asks first as well.
  - **Review.** The R87 review, plus "Where you lost marks" for every paper: the topics that lost marks on the questions that count, worst first (marks lost times the topic weight, the old core's `weakTopics`), each a link to the topic page; "No marks lost on the questions that count." when none.
  - **Links.** The overview and the papers page show "Take a mock exam" with the saved line ("In progress: 12:30 used of 90:00", "Marked: 31 of 50"). The sidebar's "Exam focus" link is current (`aria-current="page"`) on every focus page, the mock exam included.

- **Home overview (R83).** The `<h1>` is the site name, so the document title is not doubled. Below it: one link, "Continue where you left off: 4.2.3 Multi-head attention" (the last subject the student opened, stored under `localStorage["nlp.last"]`), or "Start with Unit 1: ..." before any subject was opened; "Your progress", "n of 94 subjects studied" with a decorative meter (the words carry the count); "Exam focus", a link to `#/focus`; and "Units", nine cards in an auto-fill grid (`app/src/pages/home.css`, tokens only; one column at 320px). Each card is a heading link to the unit page, "N hours · M topics", "n of m subjects studied" and the build state in words: "Built" when every subject of the unit has a page in the registry, "Not built yet" when none has, otherwise "k of m subjects built". An unbuilt unit still links to its unit page. Heading order is h1, h2 (three sections), h3 (units). The page reads the studied marks live, so another tab's change shows at once. R91 additions: "Your progress" prints "n of 94 subjects studied" and shows a two-part bar (the studied part in `--accent`, then the important-not-yet-studied part in `--c-imp`, 2px divider between them, `aria-hidden`) with a legend that prints both numbers ("Studied: n", "Important, not studied yet: k of 27"; the legend keys are a square and a circle). A new section "Start with the important topics" (an h2 between progress and Exam focus; a region with a faint gold tint and a 1px gold border) lists the 16 topics that hold an important subject (`js/importance.js`), each a link to its first important subject not yet studied (else the first), with "a of b important subjects studied" and a `--accent` tick when all are done. Each unit card has a square marker in its family colour before the heading link (`--fam` set from `familyStyle`, `aria-hidden`).
- **Unit pages.** The page `<h1>` equals the title that `js/curriculum.js` gives the page: for a topic or subject exactly that title, for a unit "Unit N: " followed by the unit title, and nothing else is added or reworded. Directly under the `<h1>` a unit page shows one line, "Reference file(s):", followed by the names of the class-material files that belong to the unit (`js/unitMaterials.js`). The line is omitted when a unit has no mapped files. The same rule holds one level down (R76): under each topic heading, on the unit overview topic list and under the `<h1>` of the topic Check page, a topic page shows a "Reference:" label followed by a list of chips (R92), one chip per source, taken from `js/topicMaterials.js`. A chip is the file-type word ("PDF", "Slides", "Word", "Image") in `--ink` beside a small square marker in the `--ft-*` colour, then the whole file name and the locator; the list is a `<ul>` named "Reference files", chips wrap at 320px, and a chip is plain text. A muted "n sources" count (singular for one) sits at the end of each topic heading on the unit overview and the topic Check `<h1>`; it is `aria-hidden` so the heading and link names stay the title, a topic without material shows no count and never "No sources". A locator is "p. 3", "pp. 12-18", "slide 4", "slides 5-9", "image", or "section: <heading text>" for a Word file (Word files have no page numbers, so nothing more is said). Each topic lists at most four entries, the most relevant first; a topic with no material found shows no list at all and is never padded. File names are plain text, whole and wrapping, with no link and no tab stop, because the files are not on the site. Class-material file names and locators appear on unit and topic pages only, never in a subject page, the sidebar, a Check, Exam or Practise section, a figure or any other surface, and these lines are the one place where the content voice rule against references to class materials is lifted.

### 6.11 Live controls and announcements

These rules apply to every figure and form that has a number box, a slider, a text box or a live summary. The shared number control is `app/src/figures/NumberSlider.jsx` (default export): a labelled range input, a number box named "<name> as a number", a typed draft that is kept while the box is edited, and a `role="alert"` message that appears only for a typed value that is present and invalid. Figures use it instead of writing their own slider and box.

- **An emptied number box.** Clearing a number box is a step in editing, not an error. It never raises an alert and the figure keeps the last good value. Only a typed value that is present but invalid (out of range, not whole when whole is required, not a number) raises the alert, which names the rule and says that the figure keeps the last good value. Leaving the box restores the last good value in it.
- **Pointer drags stay silent until release.** While a pointer is down anywhere in a figure, its live region does not speak: the printed values follow the drag and the region speaks the final values once, on release. A press on one control must not speak at the press either: in Chrome the thumb moves on the press, and the focus change that follows blurs the control that had focus, so no blur handler may speak. The shared hook `app/src/figures/usePointerAnnounce.js` is the one implementation: `const pa = usePointerAnnounce(flush)` returns `{ ref, hold }`. Put `ref` on the figure root. `flush()` speaks the current state and reads refs. A change handler calls `hold()`: true while a pointer is down in the figure, and the change then waits for release. The hook listens on the window for `pointerdown` (capture, inside the root only), `pointerup`, `pointercancel` and `blur` of the window, so a release outside the control still ends the drag, and it flushes once, and only when a change was held. A key press inside the figure ends the press, so a keyboard or typed change speaks at once. Figures use the hook and do not write their own drag flag, window listeners or range `onBlur`. The shared contract test is `app/src/test/pointerAnnounce.js` (`pointerAnnounceSuite`), and the real-browser check is `tests/app-e2e/drag-announce.spec.js` (`yarn test:app-e2e`).
- **Pause-based announcements for free text.** A live region that summarises a text box waits for the learner to stop typing: it speaks about 650 ms after the last change, and each new keystroke restarts the wait, so a typing burst is announced once and not per keystroke. Blur, Enter and any button press speak at once and cancel the wait. Leaving the page drops a pending announcement. The shared hook `app/src/figures/useDebouncedAnnounce.js` is the one implementation: `const { text, speakNow, schedule } = useDebouncedAnnounce(ms = 650)`, where `schedule(next)` restarts the wait and `speakNow()` flushes the pending value (or speaks the value it is given). Figures use the hook and do not write their own timer.

## 7. Components

### 7.1 Content schema

The schema is executable: `tests/content/validate.js` (functions `validateSubject`, `validateCompute`, `validateLegacy` and `strayNumbers`) is the definition, `tests/content/schema.test.js` applies it to every subject in a migrated unit, and `js/shared/fill.js` implements placeholders. The subject files stay at `js/units/<unit>/text/<id>.js`. New fields on a migrated subject:

```js
intuition: { text: string, figure: string }
workItOut: { kind: "calc" | "walk", steps: [{ label: string, calc: string, why: string }] }
seeIt:     { steps: [{ caption: string }] }
check: [{ q: string, options: [string, string, string, string], answer: 0|1|2|3,
          why: [string, string, string, string], compute?: true }]
```

Rules, as the validator enforces them:
- `intuition.text` and `intuition.figure` are non-empty strings; `text` is at most 80 words, where words are counted after inline `$...$` maths is removed. `figure` names or describes the figure and is never displayed as theory.
- `workItOut.kind` is `"calc"` or `"walk"`; `steps` has at least two entries, each with non-empty `label`, `calc` and `why`.
- **Digit rule.** After removing every `{{...}}` placeholder and every TeX subscript or superscript (`_x`, `^{...}`), a `calc` string must contain no number longer than one character. Single digits such as the `2` in `\sqrt{2}` are allowed; a number such as `12` or `1.4142` must come from a placeholder. The same rule applies to the option strings of a compute question.
- `seeIt.steps` has at least two entries, each with a non-empty `caption`. Other fields on a step are free for the figure and are not part of the contract.
- `check` has exactly five questions. Each has a non-empty `q`, exactly four `options`, an `answer` index from 0 to 3, and exactly four `why` entries (one per option, in option order). Exactly one question has `compute: true`.
- **Placeholders.** `{{key}}` and `{{a.b.0}}` read dotted paths from the subject's `values`. `fill` throws when a value is absent, null, not finite, or an array or object, so a missing number fails the build and never reaches the page as a blank or `NaN`. Binding modules format numbers before they are inserted.
- **Binding contract.** `app/src/subjects/<id>.js` exports `bind(): { values, compute }`, where `compute` is `null` or `{ input: object, options: [number, number, number, number], labels?: object }`. For a compute question, `q` may hold `{{input.key}}` placeholders filled from `compute.input`, and the four displayed options are `compute.options`, each printed as an integer when its value is a whole number and otherwise at four decimal places (6.7, R69); the question's `answer` index points into that array, and the correct value appears there exactly once. The order of options is fixed and not shuffled. `compute.labels` is optional and maps a key of `compute.input` to the plain-words label printed in the Check strip (6.7), for example `{ whh: "recurrent weight", dk: "key size" }`. The validator (`validateCompute`, with the shared rule in `js/shared/compute-labels.js`) requires `labels`, when present, to be an object whose keys all appear in `compute.input` and whose values are non-empty plain strings with no maths, TeX or markup (no `$`, backslash, braces, `^`, `_` or angle brackets). Keys without a label fall back to the key turned into lowercase words, and the Check section throws at render on a bad `labels`, like any other content error.
- **Legacy rules, kept for every subject in every unit.** A theory item's `points` total at most 60 words; a theory item with a `formula` must have `inWords`. Item-level callouts are `pitfalls: [{ lead, text, tag? }]` with `tag` defaulting to "Pitfall" and set to "Note" for a note.
- **Content voice rules.** No visible text refers to slides, lectures, class materials, the sample paper, "Exam Qn" labels or a source line (DECISIONS.md D12). A pitfall is attached to the item it clarifies and there is no closing Pitfalls section. Theory is written as bullets. Inline maths is `$...$` (DECISIONS.md D13); a literal dollar is `\$`; SVG labels use Unicode sub- and superscripts.

### 7.2 Shared components

- **Callout.** As built (`app/src/sections/Callout.jsx`, `app/src/subject/subject.css`), a boxed note with a visible tag word ("Pitfall" or "Note"), then a bold lead and the text. The box has a full 1px border in the callout colour mixed 60% with `--line`, a 12% tint of the callout colour over `--surface`, and `--ink` body text. The tag word is uppercase `--fs-xs` text coloured with the same callout colour (`--tone`, which is `--c-pitfall` or `--c-note`). This differs from 2.3, which asks for the tag in `--ink`; the ledger recorded the `--tone` tag as a deferred review note with contrast 5.1 to 6.2:1 on the tint. Which one stays is an open question for the user (Section 11.1). No coloured side stripe, and no icon-only meaning: the word carries the meaning.
- **Formula.** A display equation with its "In words:" line. Every formula has one; a formula without it fails the content test.
- **MathText.** Inline text in which `$...$` renders through KaTeX. Invalid TeX shows its source in a `code` element and never throws. Rendered maths has a spoken label.
- **Button.** `--surface` fill, `--ink-muted` border (3:1 or better), `--ink` label, `--r-m`, minimum height `--tap`. The primary button is filled `--accent` with `--on-accent` label. Pressed and hover states change fill only.
- **Marks pill and counters.** Small `--fs-xs` text on `--surface-2` with an `--ink-muted` border; counters use tabular figures.
- **Studied checkbox (R81).** A native checkbox labelled "Mark this subject as studied" at the foot of a subject page (`app/src/subject/StudiedMark.jsx`; the label row is at least `--tap` high), and a matching mark in the sidebar. It is the student's own mark and no score earns it: opening the page, Check, Exam and the topic quiz never set it (`TopicQuiz.jsx`). Toggling it shows and announces "Marked as studied" or "Unmarked" in a visible polite live region beside the box (plain `aria-live`, so the page keeps one `role="status"`); nothing is announced on load. In the sidebar a studied subject shows a tick (`aria-hidden`) and ", studied" is part of its link name ("4.2.3 Multi-head attention, Important, studied"), so the mark is not colour alone and adds no tab stop. The store is `app/src/state/progress.js`. It reuses the old site's keys and shape so marks carry over: `localStorage["nlp.progress"]` is `{ "<subject id>": true }`, `nlp.progress.v` is `"2"`, `nlp.last` is the last subject id. Reading never writes; marks written without version `2` (the old per-module marks) are ignored and left in place until the student's first mark replaces them, which is what the old site did on load. Unknown ids are dropped on read. A `storage` event from another tab reloads the store, so the box, the sidebar and Home update live. Blocked or corrupt storage leaves in-memory state and never throws.
- **ImportantToggle (2026-12-16).** The Important only switch in `app/src/shell/ThemeToggle.jsx`, rendered by `Sidebar.jsx` at the top of the sidebar and of the drawer. It is a `button` with `aria-pressed` and the constant name "Important only", with a visible ": on" or ": off" marked `aria-hidden`, the same pattern as `MotionToggle`. Its state comes from `useImportantMode.js` (`nlp.important`) through the `ImportantModeContext` that `Layout` provides. The announcing setter lives in `Layout`, so every change reaches the status region.
- **MathPanel.** A native modal `<dialog>`; see 6.6.

### 7.3 Figures

A figure shows only how the process runs, with live values and what happens at each step. It never explains why, defines a term or states a rule; those belong to Theory, Intuition and Work it out. Every figure:
- has a name and a semantic root, as built: the See-it stepper (`app/src/sections/SeeIt.jsx`) is a `<figure aria-label>` around the figure and its controls; the Intuition figure is wrapped in `<div role="figure" aria-label="Intuition figure">`; Flow, Network, StepData and the layer network are `<div role="group" aria-label>`; Timeline is an ordered list with `role="list"`; Matrix is a real `<table>` with a `<caption>`. Only a few single-picture SVGs use `role="img"` with an `aria-label` (for example the Unit 1 and 2 plots). A `<figcaption>` exists where a plot has its own name (Unit 3.1.2 plots). Interactive parts keep their own semantics instead of a blanket `role="img"`. The `<figure>` rule of the first draft is not applied to every figure (Section 11.1);
- takes every colour from the tokens (never a hex literal), redraws when the theme flips, and uses the fixed concept colours for the concepts they name;
- never carries meaning by hue alone: values are printed, gradients are dashed, blocked cells are marked by the printed word "blocked" (a chip) and a faint hatch, and the chip carries the state, since the hatch alone is under 3:1 (see MaskGrid below); gates print their number;
- reads correctly with motion removed, and ends every step at a static state that shows all of its information;
- scrolls inside a focusable, named region when it is inherently wider than the viewport, while the page itself does not scroll sideways.

| Component | Used for | Accessibility contract |
|---|---|---|
| **Flow** (`@xyflow/react`, attribution link hidden; notice in `THIRD-PARTY-LICENSES.md`) | Pipelines, architectures and algorithms in See it, with the example's numbers flowing through | Pan and zoom are off. Each node is a button with an accessible name and opens its MathPanel. A diagram wider than its column scrolls inside its own named region, keeps the lit step in view and shows a text cue (6.6). Edges (straight, loop, skip, between any sides) carry packet labels as text (tensor shapes) and are listed in words, including "back to" and "skips to". Box lines and grids are real numbers with a text equivalent, and a grid is not announced as a table. Tab order follows reading order. The current step's active nodes are marked with `aria-current="step"` and a thicker border, and a finished box with a check mark and a solid border against a dashed idle one, so no state rests on colour alone. Its See-it host adds a Play control (6.6). |
| **Network** (`@xyflow/react`) | Unit concept map | Each node is a link to its subject, with an accessible name; the current subject's node has `aria-current="page"`. The relations ("A feeds B") are also available as a plain list in a disclosure labelled "Show as list". |
| **Timeline** | NLP history | The events are an ordered list with a `<time>` for each date; the axis is decorative. Event text is not drawn only inside the graphic. |
| **ImportantTag** (`app/src/shell/ImportantTag.jsx`, `shell.css`) | The student's exam-priority topics and subjects (data: `js/importance.js`): sidebar entries, unit overview lists, the subject h1 and the topic Check title | A small static pill, filled `--c-imp` (gold) with the visible word "Important" in `--on-imp` (R91; before R91 it was a 14% `--c-note` tint with the word in `--ink`). The word is always visible, so the colour is never the only signal. Beside it, an important row or card also shows a round gold dot (`ImportantDot`, `aria-hidden`, class `imp-dot`) and a faint gold tint (`--imp-tint`, 12% `--c-imp` over the surface), set with the attribute `data-important` on the row. The Exam focus topic cards show only the pill: every focus topic is on the priority list, so a tint or dot there would mark all of them and say nothing. Both are shapes; neither is a side stripe, neither changes an accessible name, and the tint is never put over `--surface-2` or inside a figure, formula or Check option. In a `TitleRow` the dot comes first and hangs into the page gutter (net width 0), so important and plain headings share one left edge. Not interactive and never a tab stop. Beside a heading it sits next to the heading (`TitleRow`), outside it, so the heading's name is unchanged. Inside a sidebar link or button it adds a hidden ", " so the control reads "2.3.2 TF-IDF, Important" and the word is announced once. Contrast: Appendix A.7 and `tests/design/contrast.test.js` (R91 block). |
| **Matrix** | Comparisons of model families and metrics | A real `<table>` with a `<caption>`, `<th scope>` headers and printed cell values. As built (`app/src/figures/Matrix.jsx`, `figures.css`), the body cells use `--surface` and the header cells `--surface-2`; the marked cell gets a thicker `--accent` border and a printed "Marked" word, never colour alone. Heat-mapped cells (attention maps) mix `--c-w` into `--surface-2` through `heat.js` (a square-root scale, at most 50%), and the label colour is chosen per cell and per theme by `fillLabel` in `heat.js` (R86). A Matrix row may carry `fills[j] = { concept, mix }`; the helper picks `--ink` or `--surface`, whichever has more contrast on the actual mixed fill, and lowers the mix (never the contrast) until both themes reach 4.5:1, with the 50% cap kept. |
| **Hierarchy** | Sidebar and unit tree | Nested lists; branch toggles are buttons with `aria-expanded`; the current subject has `aria-current="page"`. Keyboard model (R82): the whole tree is one tab stop (roving `tabindex`; the stop is the item that last had focus, else the current page, else the first row). Arrow Down and Up move between visible rows without wrapping; Arrow Right opens a closed group, or moves to its first child when it is open; Arrow Left closes an open group, or moves to the parent; Home and End go to the first and last visible row; Enter activates, and Space toggles a group or follows a link. The roles stay buttons and links (not `role="tree"`), so every name is unchanged. The model works the same in the narrow drawer, whose Tab trap now cycles through three stops: Close contents, the "Important only" switch, and the one tree stop; Escape and return-focus are unchanged. The Exam focus link closes the tree. |
| **NumberSlider** (`app/src/figures/NumberSlider.jsx`, shared control, 6.11) | Every number input in a figure | A labelled range and a number box named "<name> as a number". Shift with an arrow moves by the larger step. The alert is a `role="alert"` and appears only for a present, invalid typed value. A legal start of a value (for example `0.`) stays silent when the caller passes its `partial` check (Unit 5, R95). The emptied box is never an alert. |
| **LayerNet** (`app/src/figures/net/layers.jsx`) | Network diagrams with weights, neurons and layers (Unit 3.1.2, Unit 2.4.2, Unit 2.4.3) | Neurons are buttons that open the MathPanel; the numbers are also given as `sr-only` text, including a "Connections" list. A wide network scrolls sideways inside a named region, with the same cue text as Flow. |
| **gated-cell** (`app/src/figures/u3/gated-cell.jsx`) | LSTM and GRU cells (Unit 3.3.2, 3.3.3, 3.3.1) | A Flow with a cell-state belt along the top, gate boxes that print their numbers, and loop edges for C(t) and h(t). Gate colour follows 2.2 and every gate value is printed beside it. |
| **unrolled** (`app/src/figures/u3/unrolled.jsx`) | A recurrent cell unrolled over time steps (Unit 3.2.1, 3.2.2) | The folded cell with a loop edge, and the same cell unrolled across time steps, each step showing its input, its old state and its new state. The backward sweep runs right to left, with the factor on each reversed edge. |
| **transformer-block** (`app/src/figures/u4/transformer-block.jsx`) | Encoder and decoder blocks (Unit 4.4.1, 4.2.x) | A Flow with skip edges for residual paths, Add and Norm boxes, a head lane, and an "x N" repeat frame. Decoder steps follow the first target token only. |
| **u1-stage** (`app/src/figures/u1/u1-stage.jsx`, StageSee) | Unit 1 algorithm See-it figures (BPE, tokenisation and similar) | A thin wrapper over StageFlow, with an ordered list of chips (`<ol aria-label>`) that names the stages. |
| **StageFlow** (`app/src/figures/StageFlow.jsx`) | Any See-it pipeline authored as stages | Builds the Flow props from a list of stages (`stageFlowProps`, pure). A stage lights from its `at` step; `active[step]` lights chosen box ids for each step, so steps can share a box. Authors use it instead of hand-writing positions and edges. |
| **StepData** (`app/src/figures/StepData.jsx`) | The In and Out strip under a Flow | A `role="group"` with a definition list of the lit stage's input and output values, printed in monospace with the shared number format. |
| **heat** (`app/src/figures/heat.js`) | Attention-map cells | The shared weight-to-colour scale (`heatStyle(w)` sets `--heat`) and the text for a masked cell (`−∞`). Cell colour is never the only carrier of the weight: the printed number stays. |
| **ScrollRegion** (`app/src/figures/scrollRegion.js`) | Any box that may scroll sideways | A small helper returning the focusable, named group props only while the box overflows (for example "Diagram (scrolls sideways)"). |
| **figureHelpers** (`app/src/figures/figureHelpers.js`) | Unit figures that draw bars and clamp values | `bar` (a 0 to 1 scale to a 0 to 100 width, clamped), `clampTo`, `clampInt`, `wholeIn` (a typed whole number in a range) and `showNum` (integers bare, others through `fmt`). |
| **MaskGrid** (`app/src/figures/u5/mask-grid.jsx`, `mask-grid.css`, R95) | Which tokens each token reads: the full mask (every token reads every token) and the causal mask (a token reads itself and the tokens before it). Unit 5.1.2 intuition and See it, 5.2.1 and 5.2.2 intuition. It is a static grid with no stages, so R71 does not apply. | A real `<table>` with a `<caption>` (the figure name), `<th scope="col">` and `<th scope="row">` headers, and a printed word in every cell: "reads" or "blocked". A blocked cell carries the "blocked" chip and a faint hatch. The hatch alone measures 2.29:1 dark and 1.87:1 light against the cell, below 3:1, so the chip carries the state. A marked target row prints its word (for example "hidden word"). With `held`, the target word keeps its place in layout but is hidden from sight and from assistive technology, so the row does not grow when the word appears. While it overflows, the table scrolls inside a focusable region named "(scrolls sideways)", with a cue line, and the row headers stay in view. Bad props (`n`, `kind`, `target`, `tokens`) throw, and the figure boundary shows the error. |
| **LoraFlow** (`app/src/figures/u5/lora-flow.jsx`, `lora-flow.css`, R95) | The LoRA forward pass, h = W0 x + (alpha / r) B (A x), in seven steps: x, frozen W0, A, B, scale, add, merged. Unit 5.1.4 See it. | Built on `StageFlow`, `Flow` and `StepData`, so it has the Flow contract: each box is a button that opens its MathPanel, the active box has `aria-current="step"`, a finished box has a check mark and a solid border, and the edge list is sr-only text. Every stage shows its numbers in the In and Out strip (R71). Integers print plain and other numbers at 4 dp. Data comes from `loraForward` and the example's integer matrices only. |
| **FamilyFlow** (`app/src/figures/u5/family-flow.jsx`, `family-flow.css`, `fam-shared.css`, R95) | One toy forward pass per family kind, one stage per step: `bert` (six steps, 5.2.1), `gpt` (six steps, 5.2.2; the page then swaps to its own `StageFlow` for two further steps), `llama` (nine steps with two residual skip edges, 5.2.3). The kind `t5` exists but no Unit 5 See it uses it: T5 is a static span-corruption table in 5.2.3. | Built on `Flow`, `StageFlow` and `StepData`, with the Flow contract above. Causal cells right of the diagonal print the word "blocked" in the weights grid, never a hue alone. Each stage shows its numbers in the In and Out strip (R71). The component throws on an unknown kind or when `data.kind` differs from the kind prop, so a wrong figure fails in its boundary. |
| **RlhfFlow** (`app/src/figures/u5/rlhf-flow.jsx`, R95) | The RLHF loop for one preference pair (5.3.2 See it): sampled answers, the human pick, the reward model, the policy update with a KL penalty. Six steps. | Built on `Flow`, `StageFlow` and `StepData`, with the Flow contract above. Numbers print whole when whole and at 4 dp otherwise (R69), the same rule as Check. Dialogs go through `MathText`, and a literal `$` in the data is escaped so it does not start maths. Malformed data throws (not two answers, a non-finite number, an empty string), and the figure boundary shows the message. |

## 8. Voice

Short sentences, everyday words, one idea per paragraph. Numbers before symbols. Controls name their action. The vocabulary is unit, topic, subject and section (the old site's "part" and "beat" are retired), Work it out, See it, Check, Exam and Practise. The site never says "lesson", "level", "badge" or "score" for progress, and it never praises ("Great job").

- Loading: "Loading…" (subject and unit pages); "Loading figure…" for a figure chunk; "Loading questions…" on a topic quiz.
- Empty subject: "Nothing to show for this subject yet." (built; the first draft's "This subject has not been written yet." is retired).
- Subject error: "This subject could not be loaded." with "Try again", and "Reload the page" for a load failure.
- Empty section: "This subject has no Check questions yet."
- Section error: "This section could not be drawn. The rest of the page still works." followed by the error message, with "Try again"; "Reload the page" instead for a load failure (R85).
- Figure error: "The figure could not be drawn. The text below still explains this step." ("above" where the figure sits above its text, as in Intuition), with "Try again", or "Reload the page" for a load failure.
- Stepper: "Step 2 of 4", with buttons "Back" and "Next".
- Check verdicts: "Correct" and "Not correct"; summary "3 of 5 correct". Topic quiz result: "7 of 10 correct".
- Checker: "Correct: within ±0.001." and "Not yet: #2 is off by more than 0.001."
- Progress: "3 of 11 subjects studied" per unit (Home), "3 of 94 subjects studied" overall (sidebar and Home). Feedback: "Marked as studied", "Unmarked". Home: "Continue where you left off", "Not built yet", "Built".
- Not migrated: "Open this subject in the current site".
- Reduced motion note beside the switch: "Reduced: every figure shows each step at once. Use Back and Next to move through it." Built (R84); shown only while reduced motion is on, whether from the site switch or the operating system. When the system is the cause a second sentence says so: "Your device asks for reduced motion, so this stays on." The shorter note under the See-it controls, "Play is off while reduced motion is on. Use Back and Next.", is built.

## 9. Rejected patterns

- **Tab panels for a subject.** The sections are one scrolling page with pinned jump tabs that scroll to them; hiding sections behind panels was rejected because it hides the order of the material.
- **Gradients, glow and neon.** The mockup's blue-to-purple gradient on the active tab is dropped, because gradients imply a meaning that colour reserves for concepts. "Glowing concept colours" means concept colours drawn light and luminous on dark; no blurred glow, pulsing halo or drop shadow is used.
- **Decorative or ambient motion** of any kind, and any motion on arrival, scroll or route change.
- **Gamification** (streaks, badges, confetti, XP bars, praise copy). Progress is the student's own studied mark and a plain count.
- **Gated progress.** Any subject opens at any time.
- **Hiding steps.** Work it out never collapses or gates its steps behind buttons.
- **Theory or "why" inside a figure.**
- **References to class materials** anywhere visible.
- **A second hue for an existing concept,** or a concept colour reused for another meaning, including `--c-ok` and `--c-bad` inside figures.
- **Coloured text on a tint** and **coloured side stripes** on callouts or cards.
- **Hover-only reveals** and any information visible only while something moves.
- **Per-unit accent colours,** which the old site used and which would blur the concept colours.
- **CDN assets and web-font downloads.** The site works offline.
- **Cards inside cards** and identical card grids; groups use spacing and surfaces.
- **Emoji or glyph characters as icons.** Icons are authored SVG at one stroke weight. Exception as built: small text glyphs generated by CSS `::before` content exist for the sidebar group toggles ("+" and "−", `shell.css`), the disclosure triangles ("▸" and "▾", `exam.css` and `figures.css`) and the check and cross marks of the Exam checker (`exam.css`). They are decorative, carry no meaning alone (the toggle has `aria-expanded`, the verdict has its word), and are listed as a deviation in Section 11.1.

## 10. Workflow

1. Read this file completely, then the golden pages: the mockup `.superpowers/brainstorm/84027-1797145578/content/design-v2.html` and, once built, the pilot subject `#/u4-2-2`.
2. Identify the archetype and its motion budget: a subject page, topic quiz or mock exam is product UI, so L0 and L1 only (Section 5).
3. Write a short plan: the page's job, its real content, a wireframe, the variables used (Section 3), and where concept motion occurs.
4. Check the plan against Sections 3, 5 and 9; revise anything generic.
5. Build using only tokens from `tokens.css` and existing components. Report a missing token or primitive with its proposal (name, value, reason, contrast numbers) instead of inventing it. Dispatch UI building to `global-memory:frontend-ux-designer` with the skills named in the project instructions.
6. Screenshot at 1440px, 768px and 375px in both themes and critique the three weakest moments. Then run the behaviours, not only pictures: walk the page by keyboard alone, jump through every tab, step through See it with Back, Next and the arrow keys, answer a Check question, open and close a MathPanel, and repeat with reduced motion on. Run `node --test tests/design/contrast.test.js` and the axe checks of the end-to-end suite. Record which of these were run and which were not.
7. Append a log entry to Section 11. Before the work is called done, run `global-memory:frontend-ux-reviewer`.

Token discipline greps for review (replace `tokens.css` path as needed): colour literals `#[0-9a-fA-F]{3,8}`, `rgb(`, `hsl(`, `oklch(` outside the token files; pixel sizes other than `1px` hairlines and breakpoints; `cubic-bezier(` and numeric durations outside the token files; radius and shadow literals; and `style={{` frequency, allowed only for dynamic values. A match is a signal to inspect, not automatically a defect.

Section 1 is approved by the user before any UI task begins. Scaffolding, the frozen fixtures, the content schema and content authoring may proceed in parallel with that wait.

## 11. Decision log

| Date | Surface | Decision | Reason and evidence | Owning section |
|---|---|---|---|---|
| 2026-12-13 | Whole site | Dark studio direction drafted; awaiting Section 1 approval. Old DESIGN.md archived to `docs/archive/DESIGN-plain-js-2026-12.md`. | Spec `docs/superpowers/specs/2026-12-13-react-redesign-design.md`; mockup `design-v2.html` with the agreed changes (Theory first, Work it out as a continuous solution, Check as a mock test). | 1 |
| 2026-12-13 | Tokens | First palette for both themes written and verified by script: every text pair at least 6.9:1 in dark and 6.5:1 in light (floor 4.5:1), every concept and semantic colour at least 4.8:1 on all three surfaces (test floor 3:1), every pair of the four core concept colours at least 23.9 CIEDE2000 (floor 20). Accent set to teal-cyan to stay away from Q blue and weight purple. Neutral focus ring. | Appendix A; script `/tmp` throwaway, to be replaced by `tests/design/contrast.test.js` in the token step. | 2, 4.4 |
| 2026-12-13 | Section 1 | Section 1 approved by the user, with the four choices in 1.10 confirmed: teal-cyan accent with no gradient; neutral focus ring; instant jumps to a section (no smooth scroll); all five Check questions on the page together. | The user answered the approval question in session on 2026-12-13 (all four recommended options chosen). | 1.10 |
| 2026-12-14 | Shared fixes | Checker hint and thousands note; MathPanel heading only while open; Practise alert only with a message; Check strip brackets lists and takes `compute.labels`; Flow keeps the lit box in view with a text cue; every Exam checker has its own name and status region; jump tabs scroll in a named group; rules for number boxes, drag announcements and pause-based announcements written as 6.11; unit-page reference line and h1 rule written in 6.10. | Found in the Unit 1 to 4 verification passes (Checker.jsx, MathPanel.jsx, Practise.jsx, Check.jsx, Flow.jsx, JumpTabs.jsx); tests in the matching `*.test.jsx` files and `app/src/figures/useDebouncedAnnounce.test.jsx`. | 6.2, 6.6 to 6.11, 7.1 |
| 2026-12-15 | See it, Flow | R71: every model and algorithm figure animates its example data through each stage, not only box names. Flow gains box lines and grids, box state (idle, active, done), loop and skip edges on any side, repeat groups and sr-only edge words; StageFlow and StepData remove the repeated authoring code. Existing Flow figures are unchanged (straight edges, 64 px boxes). | Audit of 51 subjects (19 yes, 18 partial, 7 no, 7 n/a) found the gaps in Flow (plain-text boxes, fixed straight edges, no loops or groups, "reached" logic copied into about 35 figures). Code in `app/src/figures/Flow.jsx`, `flowGeometry.js`, `StageFlow.jsx`, `StepData.jsx`; tests in `flow-extension.test.jsx`. | 6.6, 7.3 |
| 2026-12-15 | See it | D1: See it gets a Play button ("Play steps" and "Pause steps") and a Speed select next to Back and Next. The earlier rule "no autoplay, no Play control" is replaced by: playback is started by the student only, never on load; it can be paused, slowed and stops at the last step; it is off under reduced motion with a visible reason. The `motion` package claim in Section 5 is corrected: CSS keyframes and `offset-path` animate figures. | The user chose Play and Pause with speed on 2026-12-15 (WCAG 2.2.2 pause, stop, hide). Checked in Chromium at 375 and 1280: Play advances, Pause holds, Next pauses, the last step stops and leaves focus on the button, Space and Enter work, the focus ring shows; reduced motion shows the button disabled with its reason. Tests in `app/src/sections/seeit.test.jsx`. | 1.8, 5, 6.6 |
| 2026-12-15 | Flow | D2: React Flow's on-screen attribution link is hidden (`proOptions.hideAttribution` on every ReactFlow). The MIT copyright notice and licence text move to `THIRD-PARTY-LICENSES.md` at the repo root, with the other bundled packages. | The user chose to hide it on 2026-12-15; the MIT licence allows it if the notice is kept. Test: no `reactflow.dev` or xyflow link in a rendered Flow or Network, and the licence file names the xyflow copyright. React Flow's development build logs a console notice that hiding the attribution is meant for Pro subscribers; it does not appear in production. | 7.3 |
| 2026-12-15 (reconciliation) | Subject page, jump tabs | R26: scroll-spy reads a moving reading line. p = scrollY / (scrollHeight - innerHeight), clamped; line = top + p (innerHeight - top), top = bars + a third of the rest. The last section whose heading is at or above the line is active. The band rule and IntersectionObserver are gone; a click pins the tab until the next input. | Ledger R26 (Task 14 docs): the band rule missed the last sections on short pages. Code `app/src/subject/useScrollSpy.js`. | 6.2 |
| 2026-12-15 (reconciliation) | Check | R31: selecting only selects; each question has "Check answer" (aria-disabled until selected); locking, verdict, why-reveal and focus move happen there. "Start again" after all five. | Ledger R31: native radio arrows commit on one press, so keyboard and screen-reader users could not browse the options. Code `app/src/sections/Check.jsx`. | 6.7 |
| 2026-12-15 (reconciliation) | Error states | R34: error boxes use a neutral border (`--ink-muted`), not a concept or verdict colour; words and `role="alert"` carry the meaning. `.figure-error` and `.section-error` follow it. | Ledger R34: `--c-bad` is reserved for verdicts (2.3). | 2.3, 6.1 |
| 2026-12-15 (reconciliation) | Motion dependency | R35: the `motion` package is removed from the dependencies. `useReduced` is a plain `matchMedia` hook with a live listener and a `data-motion` observer. Section 5 corrected. | Ledger R35 and the R34 accepted minors: the snapshot and dev-console warning came from the package; the decision on the package was deferred to the reconciliation pass. | 5 |
| 2026-12-15 (reconciliation) | Subject h1, content | R58: the subject page h1 and labels use the curriculum title (`pageById`), so they match the sidebar and breadcrumb. The validator keeps exactly one compute question per subject; walk subjects get a natural counting or arithmetic compute question; `values.s.<k>` display strings are allowed for joined word lists and tags. | Ledger R58 (Unit 1 and 2 research questions). Code `SubjectView.jsx`, `tests/content/validate.js`. | 6.1, 7.1 |
| 2026-12-15 (reconciliation) | Exam content | R63: four missing Exam sections were restored from the old problems, as text, bind and a guard test (`tests/content/curriculum-parts.test.js`); the exam assertions are added by the tester. Unit 2.5.2 is not tested until its Exam exists. | Ledger R63; the first dispatch was denied by the auto-mode check, so the writer's scope was narrowed. | 6.8 |
| 2026-12-15 (reconciliation) | Content, negative sampling | R65: the "k = 5 to 20 small, 2 to 5 large" claim in u2-4-3 stays unchanged. | Ledger R65: matches Mikolov et al. 2013. | 7.1 |
| 2026-12-15 (reconciliation) | Timeline | R66: `Timeline` throws on an empty events array. `FigureBoundary` catches it as an authoring error, which matches the other figures. | Ledger R66: the brief's "render nothing" wording was wrong. | 7.3 |
| 2026-12-15 (reconciliation) | Control names | R67: spoken maths inside `role="math"` nodes is accepted. The plain-words rule applies to control names (sliders, number boxes, checkers, fieldsets). | Ledger R67. | 6.7, 6.11 |
| 2026-12-15 (reconciliation) | Pointer announce | R68: one shared hook, `usePointerAnnounce` (`app/src/figures/usePointerAnnounce.js`), for every slider figure. A drag is silent until release. A press on another control does not speak at the press or at the blur. A real-browser regression test covers the drag. | Ledger R68 (the G4 D1 defect). | 6.11 |
| 2026-12-15 (reconciliation) | Check options | R69: option text is formatted per option. Whole numbers print plain; other numbers print at four decimal places. Negative zero prints "0". This replaces the all-integers rule of R60. | Ledger R69: fixes "4.0000" beside "0.0156" in u2-2-4 and mixed styles in u2-4-4. Code `Check.jsx` `optionText`. | 6.7 |
| 2026-12-15 (reconciliation) | Content, entity counts | R70: the u1-4-2 live summary follows the theory's strict rule. An entity starts at a B tag (`strictEntities`); an orphan I tag is reported by the Problem line only. | Ledger R70. | 6.6 |
| 2026-12-15 (reconciliation) | Registry, lazy bind | R72: the registry has no static bind imports. `load()` resolves `{ subject, bind }` for each subject, so the calculation code loads with the subject. Entry chunk: 679,116 bytes raw, 205,796 gzip (was 787,295 and 249 kB). Ceilings in `tests/scripts/bundle.test.js`: 700,000 raw and 215,000 gzip. The 29 per-subject wiring tests became `expectRegistryWired(id)`. | Ledger R72 DONE. | 6.1, 7.1 |
| 2026-12-15 (reconciliation) | Flow node click | Ledger D1: a click on a Flow box opens its MathPanel. xyflow sets `pointer-events: none` on nodes that are not selectable or draggable, so the box button gets `pointer-events: auto`. Enter and Space already worked. | Ledger D1 (Task 9): real Chromium clicks open every node. Note: this is the ledger's defect D1, not this log's 2026-12-15 D1 (See it Play). | 6.6, 7.3 |
| 2026-12-15 | Important tags | R77 Important tags (student priority list): 27 subjects, and the 16 topics that hold one, carry a static "Important" pill in the sidebar, the unit overview lists, next to the subject h1 and next to the topic Check title. Data in `js/importance.js`; component `ImportantTag` (7.3). Colour: no new token. The existing `--c-note` (gold, the one "attention" hue that stays apart from Q blue, K orange, V green, weight purple and the ok and bad pair) is used as a 14% tint and border, with the word in `--ink`; measured ratios in A.6. No filter this time. Follow-up, 2026-12-16: an Important only filter was added later (see the 2026-12-16 Important only row); this sentence describes the 2026-12-15 build only. | The user asked for an important tag on each topic of the exam focus list (2026-12-15). The word is visible and, in a control, in its name ("2.3.2 TF-IDF, Important"), so colour is never alone and there is no second tab stop. Tests: `tests/content/importance.test.js`, `tests/design/contrast.test.js`, `app/src/shell/important.test.jsx`, `app/src/pages/important.test.jsx`. | 2.3, 7.3 |
| 2026-12-15 | Topic reference lines | R76: each topic heading on the unit overview topic list and the topic Check `<h1>` carries a line "Reference: <file>, <locator>; ..." (6.10). Data in `js/topicMaterials.js` (every curriculum topic is a key; at most 4 entries, best first; an empty array shows nothing); component `app/src/pages/TopicRef.jsx`, a plain paragraph (class `topic-ref`, the same tokens as the unit line, no link, no tab stop). Locator formats are fixed: "p. N", "pp. N-M", "slide N", "slides N-M", "image", "section: <heading>". Rulings: R78 `AI_Hallunication.jpg` is listed on u6-3 (locator "image") and stays in the unit 9 line; R79 the Transformer lecture deck is cited as the PDF only (the PDF and the PPTX both have 26 pages in the same order, so page and slide numbers agree) and the unit 4 line drops the PPTX copy; R80 unit 7 has no dedicated file, so its two topics carry thin general references and its unit line stays empty. Topic u8-2 (explainability) has no material and shows no line. | The user asked for the class-material reference with page numbers under each topic (2026-12-15). Only unit and topic pages may show it (R61, R76), so subject pages, the sidebar and Check, Exam and Practise content stay free of class-material wording. Tests: `tests/content/topicMaterials.test.js` (ids, files exist, locator format, caps, PDF page counts), `app/src/pages/topicref.test.jsx`. | 6.10 |
| 2026-12-15 (reconciliation) | MathPanel focus | Ledger D2 to D4: Tab and Shift+Tab are trapped inside MathPanel; a backdrop close needs pointerdown and click both on the dialog; the packet label moves off the dot's path. | Ledger D2, D3, D4 (Task 9): real Chromium Tab and Shift+Tab wrap. Note: this is the ledger's defect D2, not this log's 2026-12-15 D2 (hideAttribution). | 6.6 |
| 2026-12-15 | Section retry | R85: `SectionBoundary` offers "Try again" (reset and re-render); a load failure keeps "Reload the page" only. Focus goes to the section heading on success and stays on the button, with a status, when it fails again. `FigureBoundary` gets the same focus and status on a failed retry. Strings follow Section 8: "This section could not be drawn. The rest of the page still works." and "The figure could not be drawn." | Built features from 11.1. |
| 2026-12-15 | Matrix label colour | R86: `fillLabel` in `app/src/figures/heat.js` picks `--ink` or `--surface` per filled Matrix cell and per theme for 4.5:1 on the mixed fill, lowering the mix below the 50% cap when needed; `tests/design/contrast.test.js` checks a grid of mixes for each concept colour in both themes. | Built features from 11.1. |
| 2026-12-15 | Studied marks | R81: the Studied checkbox ("Mark this subject as studied") sits at the foot of each subject page, with a visible polite "Marked as studied" or "Unmarked" note; the sidebar shows a tick and ", studied" in the link name, and "n of 94 subjects studied" above the tree. Storage reuses the old site's keys (`nlp.progress`, `nlp.progress.v` "2", `nlp.last`) so marks carry over; reading never writes; a `storage` event updates other tabs. Store `app/src/state/progress.js`. | The user asked for the unbuilt features (2026-12-15). Carry-over is tested against the real old module `js/ui/progress.js` in both directions. Tests: `app/src/state/progress.test.js`, `app/src/shell/studied.test.jsx`, `tests/app-e2e/studied.spec.js` (reload, two tabs, old marks). | 4.1, 4.3, 7.2, 8 |
| 2026-12-15 | Sidebar keyboard | R82: Hierarchy keyboard model. One tab stop (roving tabindex), Arrow Up and Down, Right (open or step in), Left (close or step to parent), Home, End, Enter, Space. Buttons and links keep their names; the drawer's Tab trap cycles through three stops (Close contents, the "Important only" switch, and the one tree stop). The old Tab-per-link pin in `shell.test.jsx` was changed on purpose (the focusable-in-drawer helper skips `tabindex="-1"`, and the wrap test expects two stops). | The first draft's Hierarchy row asked for arrow keys; as built, 90-odd links were Tab stops. Tests: `app/src/shell/sidebar-keys.test.jsx` (19), `tests/app-e2e/studied.spec.js` (real Tab and arrows, drawer). | 7.3 |
| 2026-12-15 | Home | R83: the home page is an overview: Continue link (last opened subject, `nlp.last`), overall progress, Exam focus entry (`#/focus`), and nine unit cards with hours, topic count, studied count and an honest build state ("Built", "Not built yet", "k of m subjects built") from the registry. | DESIGN 1.2 and 6.10 asked for it; the stub had one link. Tests: `app/src/pages/home.test.jsx`; the e2e spec runs axe, one h1 and no sideways scroll on Home at 320, 375 and 1280 (dark) and 1280 and 320 (light), with and without stored marks. | 6.10 |
| 2026-12-15 | Reduced motion | R84: the reduced-motion note (Section 8 text, exact) shows while reduced motion is on, as the switch's `aria-describedby` description on its own row under the top bar. The switch reads the OS setting when the student has not chosen (a final-gates run saw "off" while the media query matched): reduced = OS or switch. With the OS as the cause the switch is on, `aria-disabled` and focusable, a second sentence says why, and a click announces that the system setting stays on. The switch can still only add reduction. | A pressed switch that could be turned off while the OS still reduced motion would lie. Tests: `app/src/shell/motionnote.test.jsx` (7), `tests/app-e2e/studied.spec.js` (OS emulation). | 4.1, 5, 8 |
| 2026-12-15 | Exam focus pages | R87: the Exam focus pages are built in the React app (overview, group, topic, papers list and timed paper pages; 6.10). Data is reused as is through `js/focus/` (pure re-exports plus new score, storage and format helpers; allowlist entry `js/focus/` in `tests/scripts/imports.test.js`). Numeric parts use the shared `Checker`; model answers, marking scheme and mistakes are closed disclosures; a paper keeps its three phases, pause, saved attempt and self-marking, on the old storage keys. The sidebar gets one closing "Exam focus" link. Differences from the old page: the live-value panel is headed "Computed live from the question's numbers" (the old heading named a source folder), the confirm dialog and marks box follow 6.11, and a `$...$` in a topic's reason or skill text now renders as maths. Not built: jump tabs on these pages (the question headings are real `<h2>`s with ids `q1`, `q2`, ...). | The user asked to build the unbuilt features (2026-12-15); the focus row of 11.1 is removed. Tests: `app/src/pages/focus/*.test.*` (data, pages, routes, dialog), `tests/app-e2e/focus.spec.js` (written, not run in this task); real-browser pass on all 32 focus ids at 320, 375 and 1280 (dark and light) with zero axe violations and no overflow. | 6.10, 11.1 |
| 2026-12-15 | Mock exam | R88: the mock exam is built at `#/focus-mock` (6.10). Decision: the F4 practice papers already are the mock-exam sheet (90-minute timer, pause, skip rule, saved attempt, review and self-marking, best five of six), so the mock exam reuses that sheet (`PaperSheet`) and adds what the old mock exam had and the papers lacked: a drawn paper from a typed or random paper number (old core `buildPaper`, three explain-and-compute then three theory, six topics, Important topics twice as likely), a pace line and a once-per-slot 18-minute message (old core `pacing`, DESIGN time-up text), and "Where you lost marks" in every review (old core `weakTopics`). Not carried over from the old module: the module-problem pools and the forced attention and LSTM questions (the focus bank has no such module), the weak-topic retry paper (the weak-topic list links to each topic page instead), the sample paper mode (the three fixed papers are that), and the step-through of the draw. `#/mock-exam` redirects. The sidebar "Exam focus" link is now current on every focus page. | The user asked to build the unbuilt features (2026-12-15); the mock row of 11.1 is removed. Tests: `app/src/pages/focus/mock.data.test.js`, `mock.test.jsx`, `tests/app-e2e/mock.spec.js` (real browser, fake clock: timer, pause, slot note once, 90-minute alert once, reload, confirms; axe and overflow at 320, 375, 1280). | 1.2, 4.3, 6.10, 11.1 |
| 2026-12-15 | Entry-size budget | R89: the entry chunk fell from 698,046 bytes raw / 213,440 gzip to 358,268 raw / 112,978 gzip, so Unit 5 and later fit with about 340 kB to spare against the unchanged ceilings (700,000 / 215,000). The subject page and the topic Check page are lazy: `SubjectRoute` loads `SubjectEntry.jsx` (the registry, `SubjectView` and the sections) and `TopicQuiz.jsx` as chunks that share one set of dependencies (KaTeX, the section code, `js/core/answers.js`). The shell, Home and the sidebar need none of those. Home and `SubjectRoute` decide "built" from `MIGRATED_SUBJECTS` (`js/units/migrated.js`), which `subjectview.test.jsx` keeps equal to the registry keys. While the chunk loads the page shows its own h1 (the same text and Important pill) and "Loading…" ("Loading questions…" on Check pages); if that h1 held focus, the real h1 takes it (`PageLoading.jsx`, `takeCarry` in `unitFocus.js`). Cost: a subject page now waits for one more request (the page chunk) before its text chunk; the build is static and offline-capable, so this is a local file fetch. | The ledger NEXT note asked for the entry to leave the 2 kB headroom. KaTeX (about a third of the entry) and the sections were used only by lazy pages. Tests: `bundle.test.js` (no KaTeX, registry, sections, `SubjectView`, `TopicQuiz`, focus pages or `js/focus` data in the entry; KaTeX once in dist, in a lazy chunk), `lazyfocus.test.jsx`. | 6.1, 7.1 |
| 2026-12-15 | Multi-colour highlighting | R90 (plan `.claude/plans/multi-colour-highlighting.plan.md`, approved by the user with all recommended options): principle 1.4 #2 is rewritten ("Concept colour is the only colour inside figures. Chrome uses gold for importance and five family colours for units; file-type colours only on reference chips."). New tokens `--c-imp`, `--on-imp`, `--fam-classical`, `--fam-neural`, `--fam-llm`, `--fam-apps`, `--fam-responsible`, `--ft-pdf`, `--ft-slides`, `--ft-doc`, `--ft-image`. `--c-note` moves from gold to teal; gold now means Important only. Unit to family map: u1 and u2 classical, u3 and u4 neural, u5 and u6 LLM, u7 and u8 applications, u9 responsible (`app/src/styles/families.js`, with `fileType()`). The family and file-type colours are 3:1 shapes, never text, never inside figures, and always sit beside a printed label. Dark theme meets CIEDE2000 >= 20 from every concept, semantic, accent and gold colour and from each other. Light theme cannot: its 3:1 window is narrow and the existing hues fill the circle, so the new light hues sit 17.8 to 18.6 from five fixed colours (the search found no six-hue light set above 17.8, so the shortfall is structural). The test floor is 20 in dark and 17 in light; exact numbers are in A.7. Callout tag: the Note tag word moves from `--tone` to `--ink`. | The user asked for multi-colour highlighting of what matters and for the reference files on each topic (2026-12-15). Values were found by an OKLCH search in a temporary script, then verified with `contrastRatio` and `deltaE2000`. Tests: `tests/design/contrast.test.js` (R90 checks), `tests/design/families.test.js`. Component restyling follows in later steps and is not part of this entry. | 1.4, 2.1, 2.3, 2.6, A.7 |
| 2026-12-15 | Importance and family colour applied | R91 (step 2 and 3 of the multi-colour plan): the Important pill is a filled `--c-imp` pill with `--on-imp` word. Important rows and cards get a round gold dot and a faint gold tint (`--imp-tint` 12%, via `data-important`) in the sidebar and the unit overview lists (map and stub pages) and, as a dot, beside headings (`TitleRow`). Later change: the focus topic cards lost their tint and dot (every focus topic is important, so it marked all of them); the pill stays. Home gets the "Start with the important topics" strip (the 16 topics, studied progress, links) and a two-part progress bar with printed numbers (6.10). Unit family colours (`familyStyle` in `app/src/styles/families.js` sets `--fam`): a square marker on Home unit cards and sidebar unit buttons, a 3rem by 0.25rem rule under the unit page h1 (also on its loading h1) and under focus group headings (overview h2 and group page h1). Family and gold colours never appear in `figures/`, `sections/`, `math/`, `subjects/` or `subject.css` (a test scans them). The studied tick stays `--accent`. Gold dot and family square differ in shape (circle, square) so colour is not the only cue; teal and gold bar parts are close in lightness (1.26 dark, 1.53 light), so the bar has a divider and a numbered legend. | The user approved the plan with all recommended options (2026-12-15). Measured: accent on the 12% tint 4.71 and 5.12 (light, bg and surface), above 4.5; the gold dot on its own tint is 3.08 and 3.35 in light, above 3. Tests: `app/src/shell/colour.test.jsx`, `app/src/pages/home.test.jsx`, `tests/design/contrast.test.js` (R91 block and the 14% tint guard), `tests/design/families.test.js`. Real-browser screenshots at 375 and 1280, dark and light. | 4.1, 6.10, 7.3 |
| 2026-12-15 | Reference chips | R92: the topic reference line becomes a list of chips (6.10). `TopicRef` renders a `<ul aria-label="Reference files">` under the visible "Reference:" label; each `<li>` chip holds the type word (from `fileType()`) in `--ink` next to a 0.75em square in `--ft-pdf`, `--ft-slides`, `--ft-doc` or `--ft-image` (shape only, no new text colour), then file name and locator. `SourceCount` adds a muted "n sources" to each topic heading (unit overview, stub, topic Check); it is `aria-hidden` because heading names are pinned and the list holds the same facts; topics with no material show nothing. Subject pages stay free of file names. | Plan section 3 of the multi-colour plan, approved by the user. Colours were measured in R90; nothing new to measure here (ink and ink-muted on `--surface`). Tests: `app/src/pages/topicref.test.jsx`. | 6.10 |
| 2026-12-16 | Sub-topic numbers | R93: Theory sub-topic `<h3>`s on Unit 1 to 4 subject pages lead with a muted tabular numeral "n.m" (section position, item position), a `.sub-no` span inside the heading so it is in the accessible name. Decision: the short scheme, not the full path "4.2.1.1.1". Five dotted levels wrap at 320px and bury the label; the subject number is already in the sidebar and breadcrumb, so only the local levels are shown. Section numerals count rendered sections only (no gaps). Derived from the page at render time (`app/src/subject/numbering.js`), gated to `u1`..`u4` ids; Unit 5 renders unchanged. Exam problems keep "Problem n"; Practise headings are fixed labels, not numbered. | The user asked to separate topics into numbered sub-topics inside each subject page (2026-12-16). Tests: `app/src/subject/subject.test.jsx` (N1 to N4). | 6.2 |
| 2026-12-16 | Formula symbols | R94: a Theory item with a formula may carry `symbols: [{ sym, means }]`. `Formula` shows it under the "In words:" line as a muted "Where:" label and a `<dl>` (symbol in `dt`, meaning in `dd`, pairs wrap whole at 320px). Both fields use `fill` and the maths path; absent or empty renders nothing, so Unit 5 is unchanged. Rules: non-empty `sym` and `means`, `means` at most 20 words, no source wording (`tests/content/validate.js`). Pilot: u4-2-1; other Units 1 to 4 follow in content batches. | The user asked for the symbols of each equation to be explained. Existing tokens only (`--ink-muted`, `--fs-s`). | 6.2, 7.1 |
| 2026-12-16 | Unit 5, Foundation Models and LLMs | R95: Unit 5 is migrated. The registry has 61 subjects, units 1 to 5 are on the React app, and units 6 to 9 (33 subjects) still link to the old site. Unit 5 has ten subjects (5.1.1 to 5.3.3), a concept map at `#/u5` (ten nodes, eleven edges), and three topic quizzes: `u5-1-check` (20 questions), `u5-2-check` (15) and `u5-3-check` (15). Four shared figure components serve it (7.3: MaskGrid, LoraFlow, FamilyFlow, RlhfFlow). Counted parameter figures are the worked answers, and the published figure sits beside each in its own sentence (108,375,552 and "about 110 million"; 123,532,032 and "about 124 million"; 222,855,168 and "about 220 million"; 6,738,149,376 and "about 6.7 billion"). Check options print whole numbers plain (R69). Losses in 5.1.1, 5.1.2 and 5.2.2 come from the printed four-decimal probabilities; 5.3.2 uses the unrounded sigmoid, as recorded in DECISIONS.md D14. The entry chunk is 361,000 bytes raw and 113,743 gzipped, under the unchanged ceilings. The four components have the accessibility notes in 7.3. The Unit 5 pages have no sub-topic numbers or symbol lists (11.1). | Plan `docs/superpowers/plans/2026-12-15-unit5-migration.md`; ledger `.superpowers/sdd/2026-12-15-unit5-migration/progress.md`; rulings and deferred items in `PROGRESS.md` (Unit 5 section) and `DECISIONS.md` D14 to D20. Tests: `app/src/subjects/u5-*.test.js`, `app/src/figures/u5/*-figures.test.jsx`, `tests/content`, `app/src/pages/unitmaps.test.jsx`, `tests/scripts/bundle.test.js`. | 6.2, 6.7, 6.8, 7.1, 7.3, 11.1 |
| 2026-12-16 | Shell, sidebar, unit overviews | Important only: a switch at the top of the sidebar and of the narrow-screen drawer, not in the top bar (4.1, 7.2). When on, the sidebar shows important topics and their important subjects, plus the current page's unit, topic and subject; every unit overview (units 1 to 9) lists important topics and subjects with a count line and an empty state. The concept map, Home, the topic Check pages and the subject pages are not filtered; the map carries a note. Stored as `nlp.important` (`full` default, `important`). Each change is announced in the polite status region with the topic count. | The top bar placement measured 169px tall at 320px, so the switch moved into the sidebar. Filtering the map would drop nodes and misstate which subject feeds which, so the map stays whole. Home already has its own important strip. Code: `app/src/shell/useImportantMode.js`, `Layout.jsx`, `Sidebar.jsx`, `ThemeToggle.jsx` (`ImportantToggle`), `app/src/pages/unitImportant.jsx`, `UnitOverview.jsx`, `UnitOverviewStub.jsx`, `js/importance.js`. Tests: `app/src/shell/important-mode.test.jsx`, `app/src/pages/important-stub.test.jsx`. Decision D21 in `DECISIONS.md`. Open items in 11.1 (drawer `aside` role, no cross-tab sync). | 4.1, 7.2, 11.1 |
| 2026-12-16 | Unit overview stub titles | Stub topic titles on units 6 to 9 are `h3` headings at the same font size as the Topics `h2` heading, so hierarchy comes from link colour only. A deliberate minor. | Kept on purpose; the stub list is not given a smaller size. |
| 2026-12-16 | Shell, collapsed unit rail | On screens above 768px the Contents button toggles between the full sidebar and a 3.5rem rail of the nine unit numbers (`--w-rail`). The rail is `<nav aria-label="Units">` (or "Units, important only", with a 44px "Show all" button while that mode is on), with links named "Unit N, Title" at 44px, plain tab order, Expand contents first, no width animation. `nlp.rail` keeps its key and changes meaning on purpose: `rail` now shows the rail (it meant hidden before); `open` still shows the full sidebar, and stored values from before keep working. Exam focus is not in the rail. The rail refits through a `ResizeObserver` on the nav, not a window resize listener, so a top bar height change (such as the Reduce motion note wrapping) refits it too. Its scroll padding is the tap size plus a gap, so a focused link is never hidden under the sticky Expand contents button (WCAG 2.4.11). Only Expand is sticky. | Built for the unit rail request (2026-12-16). Code: `app/src/shell/UnitRail.jsx`, `Layout.jsx` (`showRail`, `data-rail`, Expand focus handoff), `Sidebar.jsx` (`railUnits`), `shell.css` (`.unit-rail`, `.rail-*`, forced colours). Tests: `app/src/shell/unit-rail.test.jsx`, `tests/app-e2e/unit-rail.spec.js`. Decision D22 in `DECISIONS.md`. | 2.5, 4.1, 4.2, 4.5, 11.1 |

### 11.1 Specified, not yet built

These features are in the design above, and the build does not have them yet. Each is listed with the line number where the design states it in the file as it stood before the 2026-12-15 reconciliation, so nothing is struck from the design. Each needs a build decision (build it, or strike it with a log entry) before the next UI pass.

| Feature | Where the design specifies it (line in this file) | As built now |
|---|---|---|
| Callout tag word in `--ink` | 131 (2.3), 369 (7.2) | Different. The Pitfall tag uses the callout colour (`--tone`); since R90 the Note tag is `--ink` (the teal note is a 3:1 shape). Open question for the user: keep the built tag colour (the ledger's contrast figures pass) or change it to `--ink`. |
| Icons as authored SVG, one stroke weight | 426 (Section 9) | Different. CSS text glyphs: "+" and "−" (`shell.css`), "▸" and "▾" (`exam.css`, `figures.css`), "✓" and "✗" (`exam.css`). Open question for the user: keep the glyphs or move to SVG. |
| `<figure>` for every figure with a `<figcaption>` | 380 (7.3) | Different. Only the See-it stepper is a `<figure>`; see 7.3 for the semantic roots as built. |
| React Flow `hideAttribution` licence decision | 7.3 (Flow row); Section 11, 2026-12-15 (D2) | Hidden on Flow and Network, with the notice in `THIRD-PARTY-LICENSES.md`. Open for the owner: React Flow's development build logs a notice that hiding the attribution is meant for Pro subscribers. Production does not log it. Confirm the MIT route, or restore the link. The notice appears on Unit 1 to 5 See-it pages in development. |
| Exam and Practise reveal prints whole numbers at four decimals | 6.8, 6.9 | Open. `fmtAny` (`js/ui/format.js`, used by `app/src/sections/Checker.jsx:115`) prints the reveal's "Answer" line as, for example, `[1048576.0000, 8192.0000]`. Two `it.fails` pins (u5-1-2 and u5-1-4) will flip when it is fixed. |
| MaskGrid has no width limit | 7.3 (MaskGrid row) | Open. The `.mgrid-wrap` wrapper has no width limit, so a MaskGrid in an auto grid track can widen the page. Unit 5 patches each subject (5.2.1 and 5.2.2 use `minmax(0, 1fr)`). One shared CSS fix in `mask-grid.css` would replace the per-subject patches. |
| Headed-browser check of See-it arrow keys | 6.6 | Optional. ArrowRight and ArrowLeft on a focused flow box, and on Next and Back, step the figure; focus on the diagram scroller scrolls it. A headed Playwright Chromium gave the same results as headless, so the check is closed. A run in the user's own Chrome stays optional. |
| Sub-topic numbers and "Where:" symbol lists on Unit 5 pages | 6.2 (R93, R94) | Open. `app/src/subject/numbering.js` matches ids `u1` to `u4` only, and the Unit 5 text has no `symbols` fields, so Unit 5 pages show neither. The change belongs to the session that added R93 and R94; the numbering test N3 pins the current gate. |
| Drawer `aside` role on narrow screens | 4.1 (2026-12-16) | Open, minor. When the drawer is modal, `Sidebar.jsx` gives its `aside` `role="dialog"`. ARIA in HTML does not allow `dialog` on `aside`, so an axe `aria-allowed-role` check would likely flag it. It was not run in this pass. The drawer's focus trap, Escape and inert page still work. Fix: move the dialog role to a wrapper and re-run the drawer tests. |
| Important only is not synced across tabs | 4.1 (2026-12-16) | Open, minor. `nlp.important` is read once on mount, and no `storage` listener exists (the studied marks have one). A change in one tab reaches another open tab only after that tab reloads. Build it, or strike it with a log entry. |
| Status text inside the drawer | 4.1 (2026-12-16) | Unverified. The status region sits outside the `aria-modal` drawer, so the Important only announcement may not be heard inside the open drawer. Not checked with VoiceOver or TalkBack. Fix if confirmed: an sr-only status region inside the `aside`. |
| Drawer chrome height at 320x256 | 4.1 (2026-12-16) | Unmeasured. The drawer chrome above the tree is estimated at about 156 to 182px at a 320 by 256 viewport. Measure it in a browser and decide whether the tree needs more room. |
| Unit rail roving focus | 4.1 (2026-12-16) | Not used, by choice. The rail's nine links are plain tab stops, unlike the sidebar tree, which is one roving stop. Adopt a roving pattern only if the rail grows, and then with its own arrow-key tests. |
| Unit rail scrollbar width | 4.1 (2026-12-16) | Open, minor. Classic Windows scrollbars can take up to about 17px inside the 3.5rem rail; the rail requests `scrollbar-width: thin`. A classic scrollbar narrows its content box and can crowd the unit numbers and the "Show all" button. Not measured on Windows. Fix if confirmed: check the inner width at 320px with a classic scrollbar, then widen the rail or reserve the scrollbar gutter. |
| Unit rail state not synced across tabs | 4.1 (2026-12-16) | Open, minor. `nlp.rail` is read once on mount and has no `storage` listener, the same as `nlp.important`. A change in one tab reaches another open tab only after a reload. |
| Unit rail forced colours | 4.1 (2026-12-16) | Unverified. The `forced-colors` rules in `shell.css` (every unit link's 2px `Canvas` border, the current unit's `Highlight` border, and the base focus ring) have not been checked in a browser under forced colours. |
| Unit rail pinned Expand focus ring | 4.1, 4.4 (2026-12-16) | Unverified. The focus ring on the pinned, sticky Expand contents button may be clipped at its top edge when the rail is scrolled. Needs a screenshot at a short viewport to confirm or clear. |
| Unit rail refit flash | 4.1 (2026-12-16) | Accepted, one frame. The refit runs in `useEffect`, not `useLayoutEffect`, on purpose: layout effects run before the top bar height is published, so a layout-effect fit would measure a stale top. The cost is a one-frame flash of the old scroll position on a refit. |

Open questions for the user, not decided here: the callout tag colour; the glyph icons; whether the items above are built or struck.

## Appendix A. Contrast and colour-distance record

Method: WCAG 2.x relative luminance and contrast ratio on sRGB hex values; CIEDE2000 colour difference on CIELAB under D65 (kL, kC and kH equal to 1). The values were computed with a throwaway Node script on 2026-12-13. The automated test `tests/design/contrast.test.js` repeats the required checks with `contrastRatio` and `deltaE2000` from `app/src/styles/color.js`. Ratios are rounded to two decimals; the required floor is in the heading of each table.

### A.1 Text on surfaces (floor 4.5:1)

| Pair | Dark | Light |
|---|---|---|
| `--ink` on `--bg` | 15.50 | 16.28 |
| `--ink` on `--surface` | 14.27 | 17.77 |
| `--ink` on `--surface-2` | 12.58 | 15.10 |
| `--ink-muted` on `--bg` | 8.50 | 7.04 |
| `--ink-muted` on `--surface` | 7.83 | 7.69 |
| `--ink-muted` on `--surface-2` | 6.90 | 6.53 |
| `--on-accent` on `--accent` | 10.06 | 5.87 |

### A.2 Concept and semantic colours as graphical objects (test floor 3:1 on `--surface`; design target 4.5:1 on all three surfaces)

Each cell is bg / surface / surface-2.

| Colour | Dark | Light |
|---|---|---|
| `--c-q` | 8.16 / 7.51 / 6.62 | 5.45 / 5.95 / 5.06 |
| `--c-k` | 9.40 / 8.65 / 7.63 | 5.34 / 5.83 / 4.95 |
| `--c-v` | 9.67 / 8.90 / 7.84 | 5.99 / 6.54 / 5.56 |
| `--c-w` | 7.35 / 6.77 / 5.97 | 6.16 / 6.73 / 5.72 |
| `--c-gate-lo` | 6.76 / 6.23 / 5.49 | 5.99 / 6.54 / 5.56 |
| `--c-gate-hi` | 12.04 / 11.09 / 9.77 | 5.27 / 5.75 / 4.89 |
| `--c-pitfall` | 8.24 / 7.59 / 6.69 | 6.08 / 6.64 / 5.64 |
| `--c-note` | 4.81 / 4.43 / 3.90 | 3.23 / 3.53 / 3.00 |
| `--c-ok` | 10.50 / 9.67 / 8.52 | 5.92 / 6.46 / 5.50 |
| `--c-bad` | 6.83 / 6.29 / 5.54 | 6.18 / 6.74 / 5.73 |
| `--accent` | 10.06 / 9.26 / 8.16 | 5.38 / 5.87 / 4.99 |

### A.3 Focus ring (floor 3:1 on `--bg`)

| Pair | Dark | Light |
|---|---|---|
| `--focus` on `--bg` | 18.75 | 17.69 |
| `--focus` on `--surface` | 17.26 | 19.31 |
| `--focus` on `--surface-2` | 15.21 | 16.42 |

### A.4 Core concept colour distance, CIEDE2000 (floor 20)

| Pair | Dark | Light |
|---|---|---|
| Q and K | 48.8 | 47.0 |
| Q and V | 44.1 | 43.8 |
| Q and W | 25.0 | 23.9 |
| K and V | 47.6 | 47.2 |
| K and W | 50.6 | 46.6 |
| V and W | 49.1 | 46.9 |

### A.5 Informational distances (no floor; not tested)

| Pair | Dark | Light | Note |
|---|---|---|---|
| `--accent` and Q, K, V, W | 22.1, 46.6, 24.9, 37.1 | 20.8, 43.5, 24.4, 29.7 | The accent keeps its distance from the four core colours. |
| `--c-gate-hi` and V | 18.9 | 14.1 | Gate-hi is a yellow-green; gates always print their number. |
| `--c-gate-lo` and K | 22.4 | 13.5 | Light is the closest pair; gates and Key do not share a figure. |
| `--c-ok` and V | 7.7 | 8.5 | Close by design; verdicts only, never in figures, always with words and a glyph. |
| `--c-pitfall` and `--c-gate-lo` | 15.3 | 16.8 | Callouts carry a tag word. |
| `--c-note` and `--c-ok` | 21.4 | 17.8 | Both teal-leaning. Note is a callout border, Ok a verdict surface; both carry words. Light misses 20 (A.7). |

`--line` is decorative (1.38:1 on `--surface` in dark, 1.41:1 in light) and is never the only boundary of a control; control borders use `--ink-muted`.

### A.6 Important pill, first version (superseded by A.7 on 2026-12-15)

This table measured the R77 pill, which used `--c-note` as a tint. `--c-note` is now teal and the pill uses `--c-imp` and `--on-imp`; see A.7.

The pill is `--ink` text on a 14% `--c-note` tint over the surface it sits on, with a `--c-note` border. Measured 2026-12-15 with the sRGB blend that `color-mix(in srgb, var(--c-note) 14%, transparent)` gives; `tests/design/contrast.test.js` repeats the check. Each cell is bg / surface / surface-2.

| Pair | Dark | Light |
|---|---|---|
| `--ink` on the tinted surface | 11.76 / 10.65 / 9.23 | 13.43 / 14.59 / 12.53 |
| `--c-note` border on the surface | 10.64 / 9.80 / 8.63 | 5.55 / 6.06 / 5.15 |

### A.7 Gold, teal note, five unit families and file types (R90, measured 2026-12-15)

Method as in the appendix opening. Values found by an OKLCH search (a throwaway script in a temporary directory), then re-measured with `contrastRatio` and `deltaE2000`; `tests/design/contrast.test.js` repeats the checks. "Fixed" means the six concept colours, `--c-pitfall`, `--c-ok`, `--c-bad` and `--accent`. Each ratio cell is bg / surface / surface-2.

Why the hues are mid-tone shapes and not text: ten fixed hues already cover the hue circle at the lightness that gives 4.5:1 text, so no chromatic colour there is 20 or more from all of them (search result: only near-grey or near-white tints qualified). The new hues sit at a different lightness (dark theme about 0.55 in OKLCH, against 0.71 to 0.84 for the fixed set) and are therefore 3:1 shapes; their words are printed in `--ink`. The two exceptions are the light navy and plum, which are 10:1 or more and could carry text, but are used as shapes like the rest.

**Contrast as shapes (floor 3:1 on every surface) and the gold word**

| Token | Dark | Light |
|---|---|---|
| `--c-imp` | 12.63 / 11.63 / 10.25 | 3.52 / 3.84 / 3.26 |
| `--c-note` | 4.81 / 4.43 / 3.90 | 3.23 / 3.53 / 3.00 |
| `--fam-classical` | 4.02 / 3.70 / 3.26 | 3.39 / 3.70 / 3.14 |
| `--fam-neural` | 3.72 / 3.42 / 3.02 | 11.16 / 12.18 / 10.36 |
| `--fam-llm` | 3.95 / 3.64 / 3.21 | 14.31 / 15.62 / 13.27 |
| `--fam-apps` | 3.83 / 3.53 / 3.11 | 3.26 / 3.56 / 3.03 |
| `--fam-responsible` | 4.02 / 3.70 / 3.26 | 3.25 / 3.55 / 3.01 |
| `--on-imp` on `--c-imp` (floor 4.5) | 12.63 | 4.63 |
| `--ink` on a 14% gold tint over the surface (row tint, floor 4.5) | 11.58 / 10.39 / 9.00 | 14.00 / 15.10 / 13.04 |
| `--ink-muted` on a 14% gold tint (floor 4.5) | 6.35 / 5.70 / 4.94 | 6.05 / 6.53 / 5.64 |
| `--ink` on a 12% note tint (callout body and tag, floor 4.5) | 13.76 / 12.51 / 10.96 | 14.25 / 15.48 / 13.30 |

The file-type tokens equal four family values, so their ratios are those rows.

**CIEDE2000 from each fixed colour (dark / light; target 20)**

| Colour | Q | K | V | W | gate-lo | gate-hi | pitfall | ok | bad | accent |
|---|---|---|---|---|---|---|---|---|---|---|
| `--c-imp` | 64.9 / 53.8 | 20.6 / 20.8 | 35.6 / 35.8 | 67.6 / 61.4 | 42.7 / 33.7 | 20.8 / 25.9 | 53.7 / 46.6 | 38.4 / 37.9 | 51.1 / 40.6 | 44.7 / 41.8 |
| `--c-note` | 31.4 / 34.5 | 47.9 / 50.2 | 23.2 / 22.4 | 40.4 / 44.5 | 55.5 / 59.4 | 36.9 / 29.8 | 58.5 / 65.2 | 21.4 / **17.8** | 61.4 / 62.7 | 20.9 / **18.1** |
| `--fam-classical` | 50.2 / 39.1 | 23.6 / **18.0** | 43.9 / 41.9 | 54.0 / 38.9 | 28.9 / 21.4 | 39.1 / 36.5 | 41.7 / 26.1 | 46.2 / 41.6 | 36.2 / 23.4 | 47.4 / 38.5 |
| `--fam-neural` | 27.9 / **18.6** | 50.0 / 48.8 | 48.8 / 46.6 | 20.9 / **18.5** | 37.5 / 43.2 | 61.3 / 59.2 | 33.8 / 35.0 | 46.3 / 39.6 | 35.7 / 38.4 | 39.6 / 29.1 |
| `--fam-llm` | 45.9 / 37.8 | 50.3 / 41.6 | 80.0 / 62.3 | 23.3 / 24.1 | 29.0 / 33.0 | 79.9 / 64.1 | 22.5 / 23.1 | 58.1 / 46.0 | 23.7 / 26.7 | 58.3 / 46.6 |
| `--fam-apps` | 21.7 / **18.0** | 52.4 / 50.7 | 43.7 / 41.9 | 31.4 / 37.5 | 52.8 / 54.8 | 58.0 / 53.2 | 54.9 / 56.2 | 38.7 / 32.3 | 56.1 / 55.6 | 27.9 / **18.7** |
| `--fam-responsible` | 55.0 / 57.0 | 46.0 / 55.5 | 24.8 / 20.0 | 54.2 / 58.0 | 58.0 / 70.5 | 29.4 / **17.9** | 66.1 / 79.3 | 29.4 / 24.7 | 65.2 / 75.5 | 38.9 / 37.1 |

Dark meets 20 everywhere (smallest 20.6, `--c-imp` and K). Light has eight shortfalls, shown in bold, the worst 17.8. A search over every hue at any allowed lightness found no light set of six hues above 17.8 against the fixed colours at 3:1, so this is a limit of the light window and not of the chosen values. The pairs involved are chrome against a concept or verdict colour that never shares a surface with it; the family swatch always has "Unit n" printed beside it and the note callout has its tag word.

**CIEDE2000 among gold, note and the five families (floor 20 in both themes)**

| Pair | Dark | Light |
|---|---|---|
| gold and note | 45.8 | 38.9 |
| gold and classical | 31.8 | 20.2 |
| gold and neural | 62.7 | 61.3 |
| gold and LLM | 70.1 | 57.9 |
| gold and apps | 60.0 | 52.3 |
| gold and responsible | 39.5 | 35.1 |
| note and classical | 38.0 | 40.3 |
| note and neural | 33.0 | 46.3 |
| note and LLM | 47.4 | 58.9 |
| note and apps | 21.0 | 23.0 |
| note and responsible | 21.8 | 23.5 |
| classical and neural | 43.4 | 45.5 |
| classical and LLM | 47.2 | 41.6 |
| classical and apps | 44.2 | 39.3 |
| classical and responsible | 30.3 | 45.5 |
| neural and LLM | 21.5 | 23.2 |
| neural and apps | 21.0 | 35.6 |
| neural and responsible | 45.9 | 62.3 |
| LLM and apps | 46.2 | 56.5 |
| LLM and responsible | 71.2 | 79.6 |
| apps and responsible | 42.7 | 50.4 |

The four file-type colours are four of these five family values, so their pairwise distances are among these rows.

**Colour-blind check.** Machado et al. (2009) matrices at full severity for deuteranopia and protanopia, then CIEDE2000 on the simulated colours. Pairs that fall under 12 (new colour involved) are allowed only because every use prints its meaning in words (the unit number, the file-type word, the tag word, "Important"):

- Dark, deuteranopia: gold and K (8.3), gold and gate-hi (5.3), note and LLM (7.2), classical and responsible (4.7), neural and LLM (8.5), neural and apps (0.8), LLM and apps (8.8).
- Dark, protanopia: gold and K (11.3), gold and gate-hi (2.1), note and pitfall (10.4), note and bad (4.4), classical and responsible (3.9), neural and LLM (3.8), neural and apps (4.0), LLM and apps (7.2).
- Light, deuteranopia: gold and responsible (4.3), gold and K (10.4), classical and responsible (9.9), responsible and K (9.4), responsible and gate-lo (10.9).
- Light, protanopia: gold and responsible (7.0), gold and gate-hi (8.2), classical and ok (11.8), neural and W (11.2).

The gold pill also differs from every other chrome shape by its filled style and its word. In a unit list, the family swatch and "Unit n" label appear together, so neural against apps in dark (0.8 under deuteranopia) is told apart by the label.
