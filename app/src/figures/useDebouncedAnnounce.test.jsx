import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDebouncedAnnounce } from "./useDebouncedAnnounce.js";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const setup = (...args) => renderHook(() => useDebouncedAnnounce(...args));
const tick = (ms) => act(() => vi.advanceTimersByTime(ms));

describe("useDebouncedAnnounce", () => {
  it("starts with the initial text, empty by default", () => {
    expect(setup().result.current.text).toBe("");
    expect(setup(650, "start").result.current.text).toBe("start");
  });

  it("speaks a scheduled value only after the pause, not before", () => {
    const { result } = setup();
    act(() => result.current.schedule("a"));
    tick(649);
    expect(result.current.text).toBe("");
    tick(1);
    expect(result.current.text).toBe("a");
  });

  it("uses 650 ms by default and a custom pause when given", () => {
    const d = setup();
    act(() => d.result.current.schedule("x"));
    tick(650);
    expect(d.result.current.text).toBe("x");
    const c = setup(200);
    act(() => c.result.current.schedule("y"));
    tick(199);
    expect(c.result.current.text).toBe("");
    tick(1);
    expect(c.result.current.text).toBe("y");
  });

  it("a new schedule restarts the wait and only the last value is spoken (a typing burst speaks once)", () => {
    const { result } = setup();
    const seen = [];
    act(() => result.current.schedule("h"));
    tick(400);
    act(() => result.current.schedule("he"));
    tick(400);
    seen.push(result.current.text);
    act(() => result.current.schedule("hel"));
    tick(649);
    seen.push(result.current.text);
    tick(1);
    seen.push(result.current.text);
    expect(seen).toEqual(["", "", "hel"]);
  });

  it("speakNow(value) speaks at once and cancels the pending older value", () => {
    const { result } = setup();
    act(() => result.current.schedule("old"));
    act(() => result.current.speakNow("new"));
    expect(result.current.text).toBe("new");
    tick(2000);
    expect(result.current.text).toBe("new");
  });

  it("speakNow() with no argument flushes the pending value (blur, Enter)", () => {
    const { result } = setup();
    act(() => result.current.schedule("typed"));
    act(() => result.current.speakNow());
    expect(result.current.text).toBe("typed");
    tick(2000);
    expect(result.current.text).toBe("typed");
  });

  it("speakNow() with nothing pending leaves the text alone", () => {
    const { result } = setup(650, "kept");
    act(() => result.current.speakNow());
    expect(result.current.text).toBe("kept");
    act(() => result.current.schedule("a"));
    tick(650);
    act(() => result.current.speakNow());
    expect(result.current.text).toBe("a");
  });

  it("speakNow(undefined) is an explicit value, not a flush", () => {
    const { result } = setup(650, "x");
    act(() => result.current.schedule("p"));
    act(() => result.current.speakNow(undefined));
    expect(result.current.text).toBeUndefined();
  });

  it("holds any value, not only strings", () => {
    const { result } = setup(650, { n: 0 });
    act(() => result.current.schedule({ n: 2 }));
    tick(650);
    expect(result.current.text).toEqual({ n: 2 });
  });

  it("unmount cancels the pending value: no timer left, no state update after", () => {
    const { result, unmount } = setup();
    act(() => result.current.schedule("late"));
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("returns stable callbacks across renders, so they are safe in effect deps", () => {
    const { result, rerender } = setup();
    const { schedule, speakNow } = result.current;
    act(() => result.current.schedule("a"));
    tick(650);
    rerender();
    expect(result.current.schedule).toBe(schedule);
    expect(result.current.speakNow).toBe(speakNow);
  });

  it("works under StrictMode double effects", () => {
    const { result } = renderHook(() => useDebouncedAnnounce(100), { wrapper: StrictMode });
    act(() => result.current.schedule("s"));
    tick(100);
    expect(result.current.text).toBe("s");
  });
});
