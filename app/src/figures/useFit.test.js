import { createElement, useRef } from "react";
import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FIT_MIN, fits, fitScale, useWidth } from "./useFit.js";

describe("fitScale", () => {
  it("is 1 when the diagram fits or the column is unknown", () => {
    expect(fitScale(500, 800)).toBe(1);
    expect(fitScale(800, 800)).toBe(1);
    expect(fitScale(1000, null)).toBe(1);
    expect(fitScale(1000, 0)).toBe(1);
  });

  it("scales a wider diagram down to the column width, rounded down to 0.001", () => {
    expect(fitScale(1000, 850)).toBe(0.85);
    expect(fitScale(1000, 900)).toBe(0.9);
    expect(fitScale(300, 290)).toBe(0.966); // 0.9666.. floors, not rounds
  });

  it("is 1 under FIT_MIN 0.85: a fit that small would scroll at natural size instead", () => {
    expect(FIT_MIN).toBe(0.85);
    expect(fitScale(1000, 600)).toBe(1);
    expect(fitScale(1000, 100)).toBe(1);
    expect(fitScale(1000, 840)).toBe(1); // 0.84 < FIT_MIN
  });
});

describe("fits", () => {
  it("is true when the diagram shows whole at natural size", () => {
    expect(fits(500, 800)).toBe(true);
    expect(fits(800, 800)).toBe(true);
  });

  it("is true when the column is unknown (nothing to measure against)", () => {
    expect(fits(1000, null)).toBe(true);
    expect(fits(1000, 0)).toBe(true);
  });

  it("is true when the scale needed is FIT_MIN or more", () => {
    expect(fits(1000, 900)).toBe(true); // 0.9
    expect(fits(1000, 850)).toBe(true); // 0.85
  });

  it("is false when the scale would fall under FIT_MIN: the caller wraps or lists instead", () => {
    expect(fits(1000, 840)).toBe(false);
    expect(fits(1000, 600)).toBe(false);
  });
});

describe("useWidth", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("returns null in jsdom, where nothing has layout (clientWidth is 0)", () => {
    const seen = [];
    function Probe() {
      const ref = useRef(null);
      const width = useWidth(ref);
      seen.push(width);
      return createElement("div", { ref, "data-testid": "probe" });
    }
    const { getByTestId } = render(createElement(Probe));
    expect(getByTestId("probe").clientWidth).toBe(0);
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.every((w) => w === null)).toBe(true);
  });

  it("re-measures when its element mounts after the first commit", () => {
    const observed = [];
    class FakeResizeObserver {
      constructor(cb) {
        this.cb = cb;
      }
      observe(el) {
        observed.push(el);
      }
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(320);

    const seen = [];
    // The ref target only appears on the second render, like a scroller behind a state change.
    function Late({ show }) {
      const ref = useRef(null);
      const width = useWidth(ref);
      seen.push(width);
      return show ? createElement("div", { ref, "data-testid": "late" }) : createElement("span", null, "waiting");
    }
    const { rerender, getByTestId } = render(createElement(Late, { show: false }));
    expect(seen[seen.length - 1]).toBeNull();
    rerender(createElement(Late, { show: true }));
    expect(getByTestId("late")).toBeInTheDocument();
    expect(seen[seen.length - 1]).toBe(320);
    expect(observed).toEqual([getByTestId("late")]);
  });

  it("keeps the last width on a zero read (hidden tab panel) and takes the next non-zero one", () => {
    const observers = [];
    class FakeResizeObserver {
      constructor(cb) {
        this.cb = cb;
        observers.push(this);
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    const clientWidth = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(320);

    const seen = [];
    function Probe() {
      const ref = useRef(null);
      seen.push(useWidth(ref));
      return createElement("div", { ref, "data-testid": "probe" });
    }
    render(createElement(Probe));
    expect(seen.at(-1)).toBe(320);

    clientWidth.mockReturnValue(0);
    act(() => observers.forEach((o) => o.cb([])));
    expect(seen.at(-1)).toBe(320);

    clientWidth.mockReturnValue(480);
    act(() => observers.forEach((o) => o.cb([])));
    expect(seen.at(-1)).toBe(480);
  });
});
