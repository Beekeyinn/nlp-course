import { act, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

// Browser order, press on B while A has focus: pointerdown B, A blur, B focus, THEN B value change, pointerup. user.pointer fires it; fireEvent.change = thumb move.

const live = () => document.querySelector('[aria-live="polite"]');
const regions = () => [...document.querySelectorAll('[aria-live="polite"]')];
// every = true: the figure has one live region per control, so watch them all (opt-in; default is the first region).
let every = false;
const text = () => (every ? regions().map((r) => r.textContent).join(" | ") : live().textContent);

// Control A (keyboard focus) and control B (pressed): two ranges, else the number box and the range.
function controls() {
  const ranges = [...document.querySelectorAll('input[type="range"]')];
  const numbers = [...document.querySelectorAll('input[type="number"]')];
  return ranges.length > 1 ? { a: ranges[0], b: ranges[1] } : { a: numbers[0] ?? ranges[0], b: ranges[0] };
}

// New value, not the current one and not in avoid; read back through a probe so the control's own rounding counts.
function bump(el, ...avoid) {
  const lo = Number(el.min);
  const hi = Number(el.max);
  const step = Number(el.step);
  const onStep = (v) => (step > 0 ? Number((lo + Math.round((v - lo) / step) * step).toFixed(6)) : v);
  const taken = new Set([Number(el.value), ...avoid]);
  const probe = el.cloneNode();
  for (const v of [lo, hi, (lo + hi) / 2, lo + (hi - lo) / 4, lo + (3 * (hi - lo)) / 4]) {
    probe.value = String(onStep(v));
    if (taken.has(Number(probe.value))) continue;
    fireEvent.change(el, { target: { value: probe.value } });
    return Number(probe.value);
  }
  throw new Error("no fresh value to set");
}

// Keyboard change: a key press, then the value moves.
function keyBump(el, ...avoid) {
  fireEvent.keyDown(el, { key: "ArrowRight" });
  return bump(el, ...avoid);
}

// Counts text changes of the live region, so "speaks once" is a number.
function watch() {
  let n = 0;
  const seen = new MutationObserver((records) => {
    n += records.length;
  });
  for (const el of every ? regions() : [live()]) seen.observe(el, { childList: true, characterData: true, subtree: true });
  const count = () => {
    n += seen.takeRecords().length;
    const out = n;
    n = 0;
    return out;
  };
  return { count, stop: () => seen.disconnect() };
}

/**
 * Shared live-region contract of a figure with range controls.
 * renderFigure(): renders the figure (called once per test).
 * options.every: one live region per control; all of them are read and watched.
 */
export function pointerAnnounceSuite(renderFigure, { every: all = false } = {}) {
  describe("live region around a pointer press", () => {
    beforeEach(() => {
      every = all;
    });
    afterAll(() => {
      every = false;
    });
    const press = (user, target) => user.pointer({ keys: "[MouseLeft>]", target });
    const release = (user) => user.pointer({ keys: "[/MouseLeft]" });
    // The press on B, with B's first value change before or after the focus moves from A (Chrome moves the thumb first).
    const ORDERS = ["focus moves, then the value changes", "value changes, then focus moves"];
    const startPress = async (user, order, a, b, base) => {
      if (order === ORDERS[0]) {
        await press(user, b);
        expect(b).toHaveFocus();
        bump(b, base);
      } else {
        fireEvent.pointerDown(b);
        fireEvent.mouseDown(b);
        bump(b, base);
        act(() => {
          a.blur();
          b.focus();
        });
      }
    };
    const endPress = async (user, order, b) => {
      if (order === ORDERS[0]) await release(user);
      else {
        fireEvent.pointerUp(b);
        fireEvent.mouseUp(b);
      }
    };

    it("a keyboard change on one control speaks at once", () => {
      renderFigure();
      const { a } = controls();
      const first = text();
      a.focus();
      keyBump(a);
      expect(text()).not.toBe(first);
    });

    for (const order of ORDERS) {
      it(`focus on A, press on B (${order}): silent from the press until pointerup, then once`, async () => {
        const user = userEvent.setup();
        renderFigure();
        const { a, b } = controls();
        a.focus();
        keyBump(a);
        const settled = text();
        const base = Number(b.value); // the value the spoken text stands for
        const w = watch();
        await startPress(user, order, a, b, base);
        expect(text()).toBe(settled);
        bump(b, base);
        expect(text()).toBe(settled);
        expect(w.count()).toBe(0);
        await endPress(user, order, b);
        expect(text()).not.toBe(settled);
        expect(w.count()).toBe(1);
        const final = text();
        fireEvent.blur(b);
        expect(text()).toBe(final);
        expect(w.count()).toBe(0);
        w.stop();
      });

      it(`pointercancel ends the press and speaks once (${order})`, async () => {
        const user = userEvent.setup();
        renderFigure();
        const { a, b } = controls();
        a.focus();
        keyBump(a);
        const settled = text();
        const w = watch();
        await startPress(user, order, a, b, Number(b.value));
        expect(text()).toBe(settled);
        fireEvent.pointerCancel(b);
        expect(text()).not.toBe(settled);
        expect(w.count()).toBe(1);
        w.stop();
      });
    }

    it("blur of the focused control never speaks while a pointer is down", async () => {
      const user = userEvent.setup();
      renderFigure();
      const { a, b } = controls();
      a.focus();
      keyBump(a);
      const settled = text();
      await press(user, b);
      fireEvent.blur(a);
      fireEvent.blur(b);
      expect(text()).toBe(settled);
      bump(b);
      fireEvent.blur(b);
      expect(text()).toBe(settled);
      await release(user);
      expect(text()).not.toBe(settled);
    });

    it("a release outside the figure (window pointerup) speaks", async () => {
      const user = userEvent.setup();
      renderFigure();
      const { b } = controls();
      const settled = text();
      await press(user, b);
      bump(b);
      expect(text()).toBe(settled);
      fireEvent.pointerUp(document.body);
      expect(text()).not.toBe(settled);
    });

    it("a press with no value change stays silent through the release", async () => {
      const user = userEvent.setup();
      renderFigure();
      const { b } = controls();
      const settled = text();
      const w = watch();
      await press(user, b);
      await release(user);
      expect(text()).toBe(settled);
      expect(w.count()).toBe(0);
      w.stop();
    });

    it("a keyboard change on B after the release speaks at once", async () => {
      const user = userEvent.setup();
      renderFigure();
      const { a, b } = controls();
      a.focus();
      keyBump(a);
      await press(user, b);
      bump(b);
      await release(user);
      const afterRelease = text();
      keyBump(b);
      expect(text()).not.toBe(afterRelease);
    });

    it("a key press during a held press ends it: the next change speaks at once", async () => {
      const user = userEvent.setup();
      renderFigure();
      const { b } = controls();
      const settled = text();
      await press(user, b);
      bump(b);
      expect(text()).toBe(settled);
      fireEvent.keyDown(b, { key: "ArrowRight" });
      const afterKey = text();
      bump(b);
      expect(text()).not.toBe(afterKey);
    });

    it("window blur (focus leaves the page mid-drag) speaks the held change", async () => {
      const user = userEvent.setup();
      renderFigure();
      const { b } = controls();
      const settled = text();
      await press(user, b);
      bump(b);
      expect(text()).toBe(settled);
      fireEvent.blur(window);
      expect(text()).not.toBe(settled);
    });
  });
}
