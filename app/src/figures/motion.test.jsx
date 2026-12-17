import { act, render, renderHook, waitFor } from "@testing-library/react";
import { useContext } from "react";
import { MotionConfigContext, motion } from "motion/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { m, Motion, still, useMotionOk, useStepTransition } from "./motion.js";

const QUERY = "(prefers-reduced-motion: reduce)";
const root = document.documentElement;

// Tokens are read from the computed style of <html>. Set them inline, as the theme CSS would.
const setTokens = (dur, ease) => {
  root.style.setProperty("--dur-step", dur);
  root.style.setProperty("--ease-out", ease);
};

beforeEach(() => {
  setTokens("320ms", "cubic-bezier(0.2, 0.7, 0.2, 1)");
});
afterEach(() => {
  act(() => setMedia(QUERY, false));
  root.removeAttribute("data-motion");
  root.style.removeProperty("--dur-step");
  root.style.removeProperty("--ease-out");
  vi.restoreAllMocks();
});

describe("useMotionOk", () => {
  it("is true when the OS and the site both allow motion", () => {
    expect(renderHook(() => useMotionOk()).result.current).toBe(true);
  });

  it("turns false when the OS asks for reduced motion, and back when it stops asking", () => {
    const { result } = renderHook(() => useMotionOk());
    act(() => setMedia(QUERY, true));
    expect(result.current).toBe(false);
    act(() => setMedia(QUERY, false));
    expect(result.current).toBe(true);
  });

  it("turns false when the site Motion switch is reduced, live", async () => {
    const { result } = renderHook(() => useMotionOk());
    root.dataset.motion = "reduced";
    await waitFor(() => expect(result.current).toBe(false));
    root.removeAttribute("data-motion");
    await waitFor(() => expect(result.current).toBe(true));
  });
});

describe("useStepTransition", () => {
  it("reads --dur-step (ms or s) and the cubic-bezier of --ease-out", () => {
    const { result } = renderHook(() => useStepTransition());
    expect(result.current.duration).toBeCloseTo(0.32, 6);
    expect(result.current.ease).toEqual([0.2, 0.7, 0.2, 1]);
  });

  it("reads a duration given in seconds the same way", () => {
    setTokens("0.25s", "cubic-bezier(0, 0, 0.2, 1)");
    const { result } = renderHook(() => useStepTransition());
    expect(result.current).toEqual({ duration: 0.25, ease: [0, 0, 0.2, 1] });
  });

  it("leaves ease out when --ease-out is a keyword rather than a cubic-bezier", () => {
    setTokens("320ms", "ease-out");
    const { result } = renderHook(() => useStepTransition());
    expect(result.current).toEqual({ duration: 0.32 });
  });

  it("collapses to duration 0 with no ease under reduced motion", () => {
    const { result } = renderHook(() => useStepTransition());
    act(() => setMedia(QUERY, true));
    expect(result.current).toEqual({ duration: 0 });
  });

  it("reads the tokens again when motion turns back on", () => {
    const { result } = renderHook(() => useStepTransition());
    act(() => setMedia(QUERY, true));
    expect(result.current.duration).toBe(0);
    setTokens("500ms", "cubic-bezier(0.1, 0.2, 0.3, 0.4)");
    act(() => setMedia(QUERY, false));
    expect(result.current).toEqual({ duration: 0.5, ease: [0.1, 0.2, 0.3, 0.4] });
  });

  it("returns the same object while motion stays on, so animate props do not churn", () => {
    const { result, rerender } = renderHook(() => useStepTransition());
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});

describe("Motion wrapper (LazyMotion, strict)", () => {
  it("an m.* child animates: it starts short of its target and lands on it", async () => {
    const { getByTestId } = render(
      <Motion>
        <m.div data-testid="step" animate={{ x: 10 }} transition={{ duration: 0.2 }} />
      </Motion>,
    );
    expect(getByTestId("step").style.transform).not.toMatch(/10px/);
    await waitFor(() => expect(getByTestId("step").style.transform).toMatch(/translateX\(10px\)|10px/));
  });

  it("strict: a bare motion.* element inside the wrapper throws", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <Motion>
          <motion.div />
        </Motion>,
      ),
    ).toThrow();
  });

  it("under reduced motion the wrapper sets its default transition to duration 0 (non-transform values snap too)", () => {
    act(() => setMedia(QUERY, true));
    let seen = null;
    const Probe = () => {
      seen = useContext(MotionConfigContext);
      return null;
    };
    render(
      <Motion>
        <Probe />
      </Motion>,
    );
    expect(seen.reducedMotion).toBe("always");
    expect(seen.transition).toEqual({ duration: 0 });
  });

  it("with motion allowed the wrapper sets no default transition, so the step token governs", () => {
    let seen = null;
    const Probe = () => {
      seen = useContext(MotionConfigContext);
      return null;
    };
    render(
      <Motion>
        <Probe />
      </Motion>,
    );
    expect(seen.reducedMotion).toBe("never");
    expect(seen.transition).toBeUndefined();
  });

  it("under reduced motion a transition-less opacity change lands at once, not on motion's own default timing", async () => {
    root.style.setProperty("--dur-step", "5s"); // a long token: if the wrapper's duration 0 were missing, this would be slow
    act(() => setMedia(QUERY, true));
    const { getByTestId } = render(
      <Motion>
        <m.div data-testid="fade" style={{ opacity: 1 }} animate={{ opacity: 0.2 }} />
      </Motion>,
    );
    await waitFor(() => expect(getByTestId("fade").style.opacity).toBe("0.2"), { timeout: 300 });
  });
});

describe("useStepTransition: a bad token never gives NaN", () => {
  it.each([["abc"], ["-100ms"], [""]])("--dur-step %j gives duration 0 and no ease", (raw) => {
    setTokens(raw, "cubic-bezier(0.2, 0.7, 0.2, 1)");
    const { result } = renderHook(() => useStepTransition());
    expect(result.current).toEqual({ duration: 0 });
  });

  it("a cubic-bezier with a non-number keeps the duration and drops the ease", () => {
    setTokens("320ms", "cubic-bezier(0.2, NaN, 0.2, 1)");
    const { result } = renderHook(() => useStepTransition());
    expect(result.current).toEqual({ duration: 0.32 });
  });
});

describe("still", () => {
  it("is initial false, frozen, so a spread cannot change it", () => {
    expect(still).toEqual({ initial: false });
    expect(Object.isFrozen(still)).toBe(true);
  });

  it("on an m.* element the first paint is the end state: nothing animates on arrival", () => {
    const { getByTestId } = render(
      <Motion>
        <m.div data-testid="step" {...still} style={{ width: 4 }} animate={{ x: 40 }} transition={{ duration: 5 }} />
      </Motion>,
    );
    expect(getByTestId("step").style.transform).toMatch(/40px|translateX\(40/);
  });
});

describe("Motion: the wrapper enforces reduced motion for every m.* element", () => {
  it("under the site Motion switch a transition-less m.* jumps to its end state", async () => {
    root.dataset.motion = "reduced";
    const { getByTestId } = render(
      <Motion>
        <m.div data-testid="step" style={{ width: 4 }} animate={{ x: 40 }} />
      </Motion>,
    );
    await waitFor(() => expect(getByTestId("step").style.transform).toMatch(/40px|translateX\(40/));
  });

  it("a long transition still snaps under the OS preference (the wrapper's own net)", async () => {
    act(() => setMedia(QUERY, true));
    const { getByTestId } = render(
      <Motion>
        <m.div data-testid="step" style={{ width: 4 }} animate={{ x: 40 }} transition={{ duration: 5 }} />
      </Motion>,
    );
    await waitFor(() => expect(getByTestId("step").style.transform).toMatch(/40px|translateX\(40/));
  });
});
