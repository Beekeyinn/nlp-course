// useScrollEnd: true at the right end (or when nothing scrolls), re-read on scroll and on resize.
import { act, fireEvent, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useScrollEnd } from "./useScrollEnd.js";

// A scroller stub: scrollWidth, clientWidth and scrollLeft are plain fields jsdom does not lay out.
function scroller({ scrollWidth = 400, clientWidth = 200, scrollLeft = 0 } = {}) {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const put = (k, v) => Object.defineProperty(el, k, { configurable: true, get: () => v });
  el.setGeo = (g) => {
    if (g.scrollWidth !== undefined) put("scrollWidth", g.scrollWidth);
    if (g.clientWidth !== undefined) put("clientWidth", g.clientWidth);
    if (g.scrollLeft !== undefined) put("scrollLeft", g.scrollLeft);
  };
  el.setGeo({ scrollWidth, clientWidth, scrollLeft });
  return el;
}

const renderEnd = (el, dep = 0) => renderHook(({ d }) => useScrollEnd({ current: el }, d), { initialProps: { d: dep } });
const fireResize = () =>
  act(() => {
    for (const ro of ResizeObserver.instances) ro.trigger();
  });

describe("useScrollEnd", () => {
  it("is false while more lies to the right (scrollLeft + clientWidth short of scrollWidth): the fade shows", () => {
    const el = scroller({ scrollWidth: 400, clientWidth: 200, scrollLeft: 0 });
    const { result } = renderEnd(el);
    expect(result.current).toBe(false);
  });

  it("is true at the right end, with 1px of rounding allowed", () => {
    const el = scroller({ scrollWidth: 400, clientWidth: 200, scrollLeft: 199 });
    expect(renderEnd(el).result.current).toBe(true);
  });

  it("is true when the content does not scroll at all", () => {
    const el = scroller({ scrollWidth: 200, clientWidth: 200, scrollLeft: 0 });
    expect(renderEnd(el).result.current).toBe(true);
  });

  it("is false when scrollLeft is short of the end by more than the rounding", () => {
    const el = scroller({ scrollWidth: 400, clientWidth: 200, scrollLeft: 190 });
    expect(renderEnd(el).result.current).toBe(false);
  });

  it("updates on a scroll event: false, then true once the learner reaches the end", () => {
    const el = scroller({ scrollWidth: 400, clientWidth: 200, scrollLeft: 0 });
    const { result } = renderEnd(el);
    expect(result.current).toBe(false);
    el.setGeo({ scrollLeft: 200 });
    fireEvent.scroll(el);
    expect(result.current).toBe(true);
    el.setGeo({ scrollLeft: 0 });
    fireEvent.scroll(el);
    expect(result.current).toBe(false);
  });

  it("updates on a ResizeObserver callback: a wider box makes the content fit, so it is at the end", () => {
    const el = scroller({ scrollWidth: 400, clientWidth: 200, scrollLeft: 0 });
    const { result } = renderEnd(el);
    expect(result.current).toBe(false);
    el.setGeo({ clientWidth: 400 });
    fireResize();
    expect(result.current).toBe(true);
  });

  it("re-reads when dep changes", () => {
    const el = scroller({ scrollWidth: 400, clientWidth: 200, scrollLeft: 0 });
    const { result, rerender } = renderEnd(el, 1);
    expect(result.current).toBe(false);
    el.setGeo({ scrollWidth: 200 });
    rerender({ d: 2 });
    expect(result.current).toBe(true);
  });

  it("cleanup on unmount removes the scroll listener and disconnects its observer", () => {
    const el = scroller({ scrollWidth: 400, clientWidth: 200, scrollLeft: 0 });
    const before = ResizeObserver.instances.size;
    const removed = [];
    const real = el.removeEventListener.bind(el);
    el.removeEventListener = (type, fn, opts) => {
      removed.push(type);
      return real(type, fn, opts);
    };
    const { unmount } = renderEnd(el);
    expect(ResizeObserver.instances.size).toBe(before + 1);
    unmount();
    expect(removed).toContain("scroll");
    expect(ResizeObserver.instances.size).toBe(before);
  });

  it("with no element yet it reports the end (nothing to show a fade for)", () => {
    const { result } = renderHook(() => useScrollEnd({ current: null }, 0));
    expect(result.current).toBe(true);
  });
});
