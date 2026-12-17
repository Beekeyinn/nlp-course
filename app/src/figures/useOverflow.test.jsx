import { createElement, useRef } from "react";
import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useOverflow } from "./useOverflow.js";

// dep: re-measure trigger.
function Probe({ dep }) {
  const ref = useRef(null);
  const over = useOverflow(ref, dep);
  return createElement("div", null, createElement("div", { ref, "data-testid": "box" }, createElement("span", null, "wide")), createElement("output", { "data-testid": "over" }, String(over)));
}

describe("useOverflow", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("is true while the box scrolls sideways, with 1 px of rounding tolerated", () => {
    const client = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100);
    const scroll = vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(101);
    const { getByTestId, rerender } = render(createElement(Probe, { dep: 1 }));
    expect(getByTestId("over").textContent).toBe("false");

    scroll.mockReturnValue(102);
    rerender(createElement(Probe, { dep: 2 }));
    expect(getByTestId("over").textContent).toBe("true");
    expect(client).toHaveBeenCalled();
  });

  it("a zero-width read (hidden tab panel) keeps the last value; the next real read updates it", () => {
    const client = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100);
    const scroll = vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(300);
    const { getByTestId, rerender } = render(createElement(Probe, { dep: 1 }));
    expect(getByTestId("over").textContent).toBe("true");

    client.mockReturnValue(0);
    scroll.mockReturnValue(0);
    rerender(createElement(Probe, { dep: 2 }));
    expect(getByTestId("over").textContent).toBe("true");

    client.mockReturnValue(100);
    scroll.mockReturnValue(100);
    rerender(createElement(Probe, { dep: 3 }));
    expect(getByTestId("over").textContent).toBe("false");
  });
});
