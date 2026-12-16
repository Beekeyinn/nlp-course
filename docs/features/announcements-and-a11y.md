# Announcements and accessibility

## Purpose

Every figure and form that the student changes must say what it did, once, at the right time. Drags must not chatter, typing must not be read letter by letter, and an emptied number box must not raise an alert. This file covers the shared hooks and controls that do that, and the floors the site keeps (`DESIGN.md` 4.3 and 6.11).

## Files

- `app/src/figures/usePointerAnnounce.js`: silent drags, spoken once on release.
- `app/src/figures/useDebouncedAnnounce.js`: a live text that waits for a typing pause (650 ms).
- `app/src/figures/NumberSlider.jsx` and `NumberSlider.css`: the shared range and number control.
- `app/src/figures/useReduced.js`: the reduced-motion state (OS setting or site switch).
- `app/src/figures/FigureBoundary.jsx`: figure errors that name what happened and offer a retry.
- `app/src/test/pointerAnnounce.js`: the shared contract suite (`pointerAnnounceSuite`).
- `app/src/shell/Layout.jsx`: the page-change announcement (the h1 text in the status region) and the Important only announcement (`setMode`, which states the new mode and the topic count).
- `tests/app-e2e/drag-announce.spec.js`: the real-browser check for drags.
- `tests/design/contrast.test.js`: the contrast and colour-distance floors.

## How pointer announcements work

A figure that changes with a pointer (a slider, a drag handle) must not speak for every change during a drag. `usePointerAnnounce(flush)` returns `{ ref, hold }`:

- Put `ref` on the figure's root element.
- In each change handler, call `hold()`. It returns true while a pointer is down inside the figure, and the change then waits.
- `flush()` speaks the current state. It reads refs, so it always speaks the latest values.
- The hook listens on the window for `pointerdown` (captured, and only inside the root), `pointerup`, `pointercancel` and the window's `blur`. A release outside the control still ends the drag. It flushes once, and only when a change was held.
- A key press inside the figure ends the press, so a keyboard change speaks at once.
- A press on one control does not speak at the press or at the blur. Chrome moves a thumb on the press and then blurs the control that had focus, so no blur handler may speak.

Figures use the hook and do not write their own drag flag or window listeners. About 25 intuition figures use it today.

## How debounced announcements work

`useDebouncedAnnounce(650)` returns `{ text, speakNow, schedule }`:

- `schedule(next)` restarts the wait. The text is spoken about 650 ms after the last change, so a typing burst is read once.
- `speakNow()` speaks the pending value at once and cancels the wait. Blur, Enter and any button press use it.
- Unmounting drops a pending announcement.

The figures that summarise a text box use it: at the time of writing these are the intuition figures `u1-1-2`, `u1-2-1`, `u1-2-3`, `u1-4-3`, `u2-1-1`, `u2-1-2`, `u2-3-1` and `u2-4-2` (files in `app/src/figures/u1` and `u2`).

## NumberSlider

`NumberSlider` is the one control for a number in a figure:

- A labelled range input, and a number box named "<name> as a number".
- Shift with an arrow moves by the larger step (the `big` prop).
- A typed value is a draft while the box is edited. A valid typed value updates the figure; an empty box is mid-edit and is never an alert.
- The `role="alert"` message appears only for a typed value that is present and invalid, and says "The figure keeps the last good value." Leaving the box restores the last good value.
- The message names the rule ("Use a whole number from 1 to 10 in steps of 1.").

Figures pass `onChange`, the value, the range and the rule; they do not write their own slider.

## Other live regions

- The See-it caption is `aria-live="polite"`. Finished is appended to it once.
- Check's per-question status and summary are `role="status"`. The Exam checker has its own `role="status"` per checker.
- The shell's status region (`Layout`) announces a theme change, a motion change, an Important only change and the new page's h1. The Important only text is "Contents and unit pages now show important topics only (N topics)" or "Contents and unit pages now show all topics". It is cleared and set after 60 ms, so a repeat is announced again.
- Practise's timer is `role="timer"` with `aria-live="off"`; its messages go to a separate status region.

## Floors the site keeps

- Contrast: text 4.5:1 or better in both themes; concept and semantic colours at least 3:1 on the surface, and in fact 4.8:1 on all three surfaces (`tests/design/contrast.test.js`, `DESIGN.md` Appendix A).
- Focus: every control is reachable and operable by keyboard, with a visible ring. Every overlay traps focus and returns it.
- Feedback: every mutation gives a visible and announced result.
- Colour: never the only carrier. Gates print their number, callouts carry a tag word, verdicts carry a word and a glyph.
- Reflow: no sideways page scroll at 320 px. Wide figures scroll inside a named region (`reflow-320.test.jsx`).

## Rules to keep

- Figures use `usePointerAnnounce` and `useDebouncedAnnounce`. They do not write their own timers or drag flags.
- Control names are plain words ("Recurrent weight as a number"), not maths.
- Motion: announcements do not depend on motion. Under reduced motion every figure still reads its end state.
- The alert in a number box is only for a typed, invalid value.

## Tests that guard it

- `app/src/figures/usePointerAnnounce.test.jsx`, `NumberSlider.test.jsx`, `useDebouncedAnnounce.test.jsx`: the hooks and the control.
- `app/src/test/pointerAnnounce.js`: the suite every slider figure runs.
- `app/src/figures/figure-numbers.test.js` (under `app/src/test/`): the number formats.
- `tests/app-e2e/drag-announce.spec.js`: a real drag speaks once, on release.
- `tests/design/contrast.test.js`: the contrast and colour-distance floors.
- `app/src/shell/shell.test.jsx`: the status region and the page-change announcement.
- `app/src/shell/important-mode.test.jsx`: the Important only announcement, with the topic count taken from `js/importance.js`.
