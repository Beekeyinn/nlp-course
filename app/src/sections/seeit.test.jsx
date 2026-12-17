import { lazy } from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SectionBoundary } from "../subject/SectionBoundary.jsx";
import { FigureBoundary } from "../figures/FigureBoundary.jsx";
import { Flow } from "../figures/Flow.jsx";
import { useReduced } from "../figures/useReduced.js";
import { Intuition } from "./Intuition.jsx";
import { SeeIt } from "./SeeIt.jsx";

// Must equal the query useReduced asks for, or setMedia never reaches it.
const OS_QUERY = "(prefers-reduced-motion: reduce)";
const values = { x: 2 };
const steps = [{ caption: "A {{x}}" }, { caption: "B {{x}}" }, { caption: "C" }, { caption: "D {{x}}" }];

// Stub figure: prints its step and motion flag; records props through the mock.
function makeFigure(view = ({ step, animate }) => <p>FIG {step} {String(animate)}</p>) {
  return vi.fn(view);
}
const lastProps = (Fig) => Fig.mock.calls.at(-1)[0];

let errorSpy;
beforeEach(() => {
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  setMedia(OS_QUERY, false);
  document.documentElement.removeAttribute("data-motion");
});
afterEach(() => {
  errorSpy.mockRestore();
  setMedia(OS_QUERY, false);
  document.documentElement.removeAttribute("data-motion");
});

const back = () => screen.getByRole("button", { name: "Back" });
const next = () => screen.getByRole("button", { name: "Next" });
const count = (text) => screen.getByText(text);

describe("See it stepper", () => {
  it("shows Step 1 of N, the first caption, and a polite caption region", () => {
    const Fig = makeFigure();
    render(<SeeIt steps={steps} Figure={Fig} values={values} />);
    expect(count("Step 1 of 4")).toBeInTheDocument();
    const caption = count("A 2");
    expect(caption.tagName).toBe("P");
    expect(caption).toHaveAttribute("aria-live", "polite");
    expect(screen.getByRole("figure", { name: "Step-by-step figure" })).toBeInTheDocument();
  });

  it("uses the label prop as the figure name", () => {
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} label="Attention steps" />);
    expect(screen.getByRole("figure", { name: "Attention steps" })).toBeInTheDocument();
  });

  it("the figure receives the step index, the values and the animate flag", () => {
    const Fig = makeFigure();
    render(<SeeIt steps={steps} Figure={Fig} values={values} />);
    expect(lastProps(Fig)).toMatchObject({ step: 0, values, animate: true });
  });

  it("Next advances and the figure receives the new step", async () => {
    const user = userEvent.setup();
    const Fig = makeFigure();
    render(<SeeIt steps={steps} Figure={Fig} values={values} />);
    await user.click(next());
    expect(count("Step 2 of 4")).toBeInTheDocument();
    expect(count("B 2")).toBeInTheDocument();
    expect(lastProps(Fig).step).toBe(1);
  });

  it("Back is aria-disabled (not disabled) on step 1; clicking it does nothing and keeps focus", async () => {
    const user = userEvent.setup();
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    expect(back()).toHaveAttribute("aria-disabled", "true");
    expect(back()).not.toBeDisabled();
    await user.click(back());
    expect(count("Step 1 of 4")).toBeInTheDocument();
    expect(document.activeElement).toBe(back());
  });

  it("Next is aria-disabled on the last step; clicking it does nothing and keeps focus", async () => {
    const user = userEvent.setup();
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    for (let k = 0; k < 3; k += 1) await user.click(next());
    expect(count("Step 4 of 4")).toBeInTheDocument();
    expect(next()).toHaveAttribute("aria-disabled", "true");
    expect(next()).not.toBeDisabled();
    await user.click(next());
    expect(count("Step 4 of 4")).toBeInTheDocument();
    expect(document.activeElement).toBe(next());
  });

  it("Back is enabled again after leaving step 1", async () => {
    const user = userEvent.setup();
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    await user.click(next());
    expect(back()).not.toHaveAttribute("aria-disabled");
    await user.click(back());
    expect(count("Step 1 of 4")).toBeInTheDocument();
  });

  it("ArrowRight and ArrowLeft move the step from inside the figure and call preventDefault", () => {
    render(<SeeIt steps={steps} Figure={makeFigure(() => <button type="button">inside</button>)} values={values} />);
    const inside = screen.getByRole("button", { name: "inside" });
    const right = fireEvent.keyDown(inside, { key: "ArrowRight" });
    expect(right).toBe(false); // fireEvent returns false when preventDefault was called
    expect(count("Step 2 of 4")).toBeInTheDocument();
    expect(fireEvent.keyDown(inside, { key: "ArrowLeft" })).toBe(false);
    expect(count("Step 1 of 4")).toBeInTheDocument();
  });

  it("arrow keys work with focus on the Back and Next buttons", async () => {
    const user = userEvent.setup();
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    next().focus();
    await user.keyboard("{ArrowRight}");
    expect(count("Step 2 of 4")).toBeInTheDocument();
    back().focus();
    await user.keyboard("{ArrowLeft}");
    expect(count("Step 1 of 4")).toBeInTheDocument();
  });

  it("arrow keys clamp at the ends", () => {
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    const fig = screen.getByRole("figure", { name: "Step-by-step figure" });
    fireEvent.keyDown(fig, { key: "ArrowLeft" });
    expect(count("Step 1 of 4")).toBeInTheDocument();
    for (let k = 0; k < 5; k += 1) fireEvent.keyDown(fig, { key: "ArrowRight" });
    expect(count("Step 4 of 4")).toBeInTheDocument();
  });

  describe("arrow keys leave the widget alone when meant for something else", () => {
    // Each case renders one inner control with a test id, so the key target is unambiguous.
    it.each([
      ["a dialog's contents", <dialog open key="d"><button type="button" data-testid="t">in dialog</button></dialog>],
      ["an input", <input key="i" data-testid="t" aria-label="field" />],
      ["a select", <select key="s" data-testid="t" aria-label="pick"><option>a</option></select>],
      ["a textarea", <textarea key="x" data-testid="t" aria-label="notes" />],
      ["a slider", <div key="l" role="slider" data-testid="t" aria-label="slide" tabIndex={0} aria-valuenow={1} />],
      ["a spinbutton", <div key="p" role="spinbutton" data-testid="t" aria-label="spin" tabIndex={0} aria-valuenow={1} />],
      ["a textbox", <div key="b" role="textbox" data-testid="t" aria-label="box" tabIndex={0} />],
      ["contenteditable", <div key="e" contentEditable suppressContentEditableWarning data-testid="t">x</div>],
    ])("ignores arrows from %s", (_, inner) => {
      render(<SeeIt steps={steps} Figure={makeFigure(() => inner)} values={values} />);
      fireEvent.keyDown(screen.getByTestId("t"), { key: "ArrowRight" });
      expect(count("Step 1 of 4")).toBeInTheDocument();
    });

    it.each(["shiftKey", "ctrlKey", "altKey", "metaKey"])("ignores arrows with %s held", (mod) => {
      const Fig = makeFigure(() => <button type="button">inside</button>);
      render(<SeeIt steps={steps} Figure={Fig} values={values} />);
      fireEvent.keyDown(screen.getByRole("button", { name: "inside" }), { key: "ArrowRight", [mod]: true });
      expect(count("Step 1 of 4")).toBeInTheDocument();
    });

    it("ignores arrow keys for a single-step figure", () => {
      render(<SeeIt steps={[{ caption: "only" }]} Figure={makeFigure()} values={values} />);
      fireEvent.keyDown(screen.getByRole("figure", { name: "Step-by-step figure" }), { key: "ArrowRight" });
      expect(count("only")).toBeInTheDocument();
      expect(screen.queryByText(/Step \d of \d/)).toBeNull();
    });
  });

  it("ignores an arrow the figure already handled (defaultPrevented) and an IME composition arrow", () => {
    const Fig = makeFigure(() => <button type="button" onKeyDown={(e) => e.preventDefault()}>inside</button>);
    render(<SeeIt steps={steps} Figure={Fig} values={values} />);
    const inside = screen.getByRole("button", { name: "inside" });
    fireEvent.keyDown(inside, { key: "ArrowRight" });
    expect(count("Step 1 of 4")).toBeInTheDocument();
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} label="Composing" />);
    fireEvent.keyDown(screen.getByRole("figure", { name: "Composing" }), { key: "ArrowRight", isComposing: true });
    expect(screen.getAllByText("Step 1 of 4")).toHaveLength(2);
  });

  it("with one step: caption shown, no Back, Next or count", () => {
    render(<SeeIt steps={[{ caption: "A {{x}}" }]} Figure={makeFigure()} values={values} />);
    expect(count("A 2")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    expect(screen.queryByText(/Step \d of \d/)).toBeNull();
    expect(document.querySelector(".seeit-progress")).toBeNull();
  });

  it("with no steps: no crash, no caption, no controls", () => {
    const { container } = render(<SeeIt steps={[]} Figure={makeFigure()} values={values} />);
    expect(container.querySelector(".seeit-caption")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("a length change resets to step 1; a clamped index never points past the end", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    await user.click(next());
    await user.click(next());
    await user.click(next());
    expect(count("Step 4 of 4")).toBeInTheDocument();
    rerender(<SeeIt steps={steps.slice(0, 3)} Figure={makeFigure()} values={values} />);
    expect(count("Step 1 of 3")).toBeInTheDocument();
  });

  it("progress row is aria-hidden with one span per step and data-on only on the current one", async () => {
    const user = userEvent.setup();
    const { container } = render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    const bar = container.querySelector(".seeit-progress");
    expect(bar).toHaveAttribute("aria-hidden", "true");
    expect(bar.children).toHaveLength(4);
    expect(bar.querySelectorAll("[data-on]")).toHaveLength(1);
    expect(bar.children[0]).toHaveAttribute("data-on");
    await user.click(next());
    expect(bar.children[1]).toHaveAttribute("data-on");
    expect(bar.querySelectorAll("[data-on]")).toHaveLength(1);
  });

  it("does not render a caption with a missing {{key}}: the error goes to the section boundary", () => {
    render(
      <SectionBoundary id="see">
        <SeeIt steps={[{ caption: "A {{nope}}" }]} Figure={makeFigure()} values={values} />
      </SectionBoundary>,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("This section could not be drawn. The rest of the page still works.");
    expect(alert).toHaveTextContent("missing value for {{nope}}");
    expect(screen.queryByRole("figure")).toBeNull();
  });
});

describe("Play steps (user-started playback)", () => {
  const play = () => screen.getByRole("button", { name: /^(Play|Pause) steps$/ });
  const speedSel = () => screen.getByRole("combobox", { name: "Speed" });
  const tick = (ms) => act(() => vi.advanceTimersByTime(ms));
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("has a Play button and a labelled Speed select (Slow, Normal, Fast; Normal by default)", () => {
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    expect(play()).toHaveAccessibleName("Play steps");
    expect(speedSel()).toHaveValue("normal");
    expect([...speedSel().options].map((o) => o.textContent)).toEqual(["Slow", "Normal", "Fast"]);
  });

  it("never autoplays on load", () => {
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    tick(20000);
    expect(count("Step 1 of 4")).toBeInTheDocument();
  });

  it("Play advances one step per tick at Normal (1.8 s) and the button flips to Pause steps, without aria-pressed", () => {
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    fireEvent.click(play());
    expect(play()).toHaveAccessibleName("Pause steps");
    expect(play()).not.toHaveAttribute("aria-pressed");
    tick(1799);
    expect(count("Step 1 of 4")).toBeInTheDocument();
    tick(1);
    expect(count("Step 2 of 4")).toBeInTheDocument();
    tick(1800);
    expect(count("Step 3 of 4")).toBeInTheDocument();
  });

  it("Pause holds the current step", () => {
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    fireEvent.click(play());
    tick(1800);
    fireEvent.click(play());
    expect(play()).toHaveAccessibleName("Play steps");
    tick(20000);
    expect(count("Step 2 of 4")).toBeInTheDocument();
  });

  it("Slow is 3 s and Fast is 1 s; a speed change applies to the next wait", () => {
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    fireEvent.change(speedSel(), { target: { value: "slow" } });
    fireEvent.click(play());
    tick(2999);
    expect(count("Step 1 of 4")).toBeInTheDocument();
    tick(1);
    expect(count("Step 2 of 4")).toBeInTheDocument();
    fireEvent.change(speedSel(), { target: { value: "fast" } });
    tick(1000);
    expect(count("Step 3 of 4")).toBeInTheDocument();
  });

  it("stops by itself at the last step: button back to Play, focus stays on it, Finished is read once in the caption region", () => {
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    play().focus();
    fireEvent.click(play());
    for (let k = 0; k < 3; k += 1) tick(1800);
    expect(count("Step 4 of 4")).toBeInTheDocument();
    expect(play()).toHaveAccessibleName("Play steps");
    expect(play()).toHaveFocus();
    const caption = screen.getByText("D 2").closest("p");
    expect(caption).toHaveAttribute("aria-live", "polite");
    expect(caption.textContent.match(/Finished/g)).toHaveLength(1);
    tick(20000);
    expect(count("Step 4 of 4")).toBeInTheDocument();
    expect(document.body.textContent.match(/Finished/g)).toHaveLength(1);
  });

  it("adds no second live region: the caption stays the only one", () => {
    const { container } = render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    expect(container.querySelectorAll('[aria-live], [role="status"], [role="alert"]')).toHaveLength(1);
    fireEvent.click(play());
    for (let k = 0; k < 3; k += 1) tick(1800);
    expect(container.querySelectorAll('[aria-live], [role="status"], [role="alert"]')).toHaveLength(1);
  });

  it("Play on the last step starts over from step 1", () => {
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    fireEvent.click(next());
    fireEvent.click(next());
    fireEvent.click(next());
    expect(count("Step 4 of 4")).toBeInTheDocument();
    fireEvent.click(play());
    expect(count("Step 1 of 4")).toBeInTheDocument();
    tick(1800);
    expect(count("Step 2 of 4")).toBeInTheDocument();
  });

  it("Next, Back and the arrow keys each pause playback", () => {
    const { container } = render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    const figure = container.querySelector("figure");
    for (const act1 of [() => fireEvent.click(next()), () => fireEvent.click(back()), () => fireEvent.keyDown(figure, { key: "ArrowRight" })]) {
      fireEvent.click(play());
      expect(play()).toHaveAccessibleName("Pause steps");
      tick(1800);
      act(() => act1());
      expect(play()).toHaveAccessibleName("Play steps");
      const at = screen.getByText(/^Step \d of 4$/).textContent;
      tick(20000);
      expect(screen.getByText(/^Step \d of 4$/).textContent).toBe(at);
    }
  });

  it("a click inside the figure (opening a box) pauses playback", () => {
    const Fig = makeFigure(() => <button type="button">Box</button>);
    render(<SeeIt steps={steps} Figure={Fig} values={values} />);
    fireEvent.click(play());
    fireEvent.click(screen.getByRole("button", { name: "Box" }));
    expect(play()).toHaveAccessibleName("Play steps");
  });

  it("Play is a native button, so Space and Enter operate it (real-browser check in the report)", () => {
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    expect(play().tagName).toBe("BUTTON");
    expect(play()).toHaveAttribute("type", "button");
  });

  it("a hidden page pauses playback", () => {
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    fireEvent.click(play());
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    try {
      act(() => document.dispatchEvent(new Event("visibilitychange")));
      expect(play()).toHaveAccessibleName("Play steps");
    } finally {
      delete document.hidden;
    }
  });

  it("a figure that scrolls out of view pauses playback", () => {
    const seen = [];
    const Real = globalThis.IntersectionObserver;
    globalThis.IntersectionObserver = class {
      constructor(cb) {
        seen.push(cb);
      }
      observe() {}
      disconnect() {}
    };
    try {
      render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
      fireEvent.click(play());
      act(() => seen.at(-1)([{ isIntersecting: false }]));
      expect(play()).toHaveAccessibleName("Play steps");
    } finally {
      globalThis.IntersectionObserver = Real;
    }
  });

  it("a figure with one step has no Play control", () => {
    render(<SeeIt steps={[{ caption: "A" }]} Figure={makeFigure()} values={values} />);
    expect(screen.queryByRole("button", { name: /play|pause/i })).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  describe("under reduced motion", () => {
    it("Play is aria-disabled with a visible reason, the select is disabled, and a click does nothing", () => {
      document.documentElement.dataset.motion = "reduced";
      render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
      expect(play()).toHaveAttribute("aria-disabled", "true");
      expect(play()).not.toBeDisabled();
      expect(speedSel()).toBeDisabled();
      const reason = screen.getByText(/Play is off while reduced motion is on/);
      expect(play()).toHaveAccessibleDescription(reason.textContent);
      fireEvent.click(play());
      tick(20000);
      expect(count("Step 1 of 4")).toBeInTheDocument();
      expect(play()).toHaveAccessibleName("Play steps");
    });

    it("the OS preference does the same", () => {
      setMedia(OS_QUERY, true);
      render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
      expect(play()).toHaveAttribute("aria-disabled", "true");
      expect(screen.getByText(/Play is off while reduced motion is on/)).toBeInTheDocument();
    });

    it("turning reduced motion on while playing stops playback", () => {
      render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
      expect(screen.queryByText(/Play is off/)).toBeNull();
      fireEvent.click(play());
      act(() => setMedia(OS_QUERY, true));
      expect(play()).toHaveAccessibleName("Play steps");
      tick(20000);
      expect(count("Step 1 of 4")).toBeInTheDocument();
    });
  });
});

describe("reduced motion", () => {
  it("OS preference (matchMedia) gives animate=false", () => {
    setMedia(OS_QUERY, true);
    const Fig = makeFigure();
    render(<SeeIt steps={steps} Figure={Fig} values={values} />);
    expect(lastProps(Fig).animate).toBe(false);
  });

  it("the site Motion switch (html data-motion=reduced) gives animate=false", () => {
    document.documentElement.dataset.motion = "reduced";
    const Fig = makeFigure();
    render(<SeeIt steps={steps} Figure={Fig} values={values} />);
    expect(lastProps(Fig).animate).toBe(false);
  });

  it("neither signal gives animate=true", () => {
    const Fig = makeFigure();
    render(<SeeIt steps={steps} Figure={Fig} values={values} />);
    expect(lastProps(Fig).animate).toBe(true);
  });

  it("the Motion switch flips live after mount, both ways", async () => {
    const Fig = makeFigure();
    render(<SeeIt steps={steps} Figure={Fig} values={values} />);
    expect(lastProps(Fig).animate).toBe(true);
    document.documentElement.dataset.motion = "reduced";
    await waitFor(() => expect(lastProps(Fig).animate).toBe(false));
    delete document.documentElement.dataset.motion;
    await waitFor(() => expect(lastProps(Fig).animate).toBe(true));
  });

  it("the OS preference flips live after mount, both ways", () => {
    const Fig = makeFigure();
    render(<SeeIt steps={steps} Figure={Fig} values={values} />);
    expect(lastProps(Fig).animate).toBe(true);
    act(() => setMedia(OS_QUERY, true));
    expect(lastProps(Fig).animate).toBe(false);
    act(() => setMedia(OS_QUERY, false));
    expect(lastProps(Fig).animate).toBe(true);
  });

  it("the same controls still work under reduced motion", async () => {
    const user = userEvent.setup();
    setMedia(OS_QUERY, true);
    render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    await user.click(next());
    expect(count("Step 2 of 4")).toBeInTheDocument();
  });
});

describe("figure loading and failure", () => {
  it("shows the Suspense fallback (role=status) until a lazy figure resolves", async () => {
    let resolveFig;
    const Lazy = lazy(
      () =>
        new Promise((r) => {
          resolveFig = () => r({ default: makeFigure(() => <p>LAZY ready</p>) });
        }),
    );
    render(<SeeIt steps={steps} Figure={Lazy} values={values} />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading figure…");
    await act(async () => resolveFig());
    expect(await screen.findByText("LAZY ready")).toBeInTheDocument();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("a throwing figure shows the alert with the step text, and logs once", () => {
    const Boom = () => {
      throw new Error("boom");
    };
    render(<SeeIt steps={steps} Figure={Boom} values={values} />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(
      "The figure could not be drawn. The text below still explains this step.",
    );
    expect(within(alert).getByRole("button", { name: "Try again" })).toBeInTheDocument();
    const figureLogs = errorSpy.mock.calls.filter((c) => String(c[0]).startsWith("Figure"));
    expect(figureLogs).toHaveLength(1);
    expect(count("A 2")).toBeInTheDocument(); // text still shown
  });

  it("Try again re-renders the child and recovers when it no longer throws", async () => {
    const user = userEvent.setup();
    let broken = true;
    const Flaky = () => {
      if (broken) throw new Error("flaky");
      return <p>FLAKY ok</p>;
    };
    render(<SeeIt steps={steps} Figure={Flaky} values={values} />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    broken = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("FLAKY ok")).toBeInTheDocument();
  });

  it("Next changes resetKey, so a boundary that failed on one step recovers on the next", async () => {
    const user = userEvent.setup();
    const OnlyFirstBroken = ({ step }) => {
      if (step === 0) throw new Error("step 0");
      return <p>STEP {step} drawn</p>;
    };
    render(<SeeIt steps={steps} Figure={OnlyFirstBroken} values={values} />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    await user.click(next());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("STEP 1 drawn")).toBeInTheDocument();
  });
});

describe("FigureBoundary and Intuition", () => {
  it("FigureBoundary keeps children when nothing throws", () => {
    render(
      <FigureBoundary label="x">
        <p>fine</p>
      </FigureBoundary>,
    );
    expect(screen.getByText("fine")).toBeInTheDocument();
  });

  it("Intuition: a throwing figure shows the alert with 'above' wording and the text stays visible", () => {
    const Boom = () => {
      throw new Error("boom");
    };
    render(<Intuition intuition={{ text: "Look {{x}}" }} values={values} Figure={Boom} />);
    expect(screen.getByText("Look 2")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The figure could not be drawn. The text above still explains this step.",
    );
    expect(screen.getByRole("figure", { name: "Intuition figure" })).toContainElement(screen.getByRole("alert"));
  });
});

describe("useReduced", () => {
  const probe = () => {
    let value;
    function Probe() {
      value = useReduced();
      return null;
    }
    return { Probe, read: () => value };
  };

  it("is false with neither signal", () => {
    const { Probe, read } = probe();
    render(<Probe />);
    expect(read()).toBe(false);
  });

  it("is true with the OS preference alone", () => {
    setMedia(OS_QUERY, true);
    const { Probe, read } = probe();
    render(<Probe />);
    expect(read()).toBe(true);
  });

  it("is true with the Motion switch alone", () => {
    document.documentElement.dataset.motion = "reduced";
    const { Probe, read } = probe();
    render(<Probe />);
    expect(read()).toBe(true);
  });

  it("is true from the first render when the OS preference already matches", () => {
    setMedia(OS_QUERY, true);
    const seen = [];
    function Probe() {
      seen.push(useReduced());
      return null;
    }
    render(<Probe />);
    expect(seen[0]).toBe(true);
  });

  it("flips live when the OS preference changes after mount, both ways", () => {
    const { Probe, read } = probe();
    render(<Probe />);
    expect(read()).toBe(false);
    act(() => setMedia(OS_QUERY, true));
    expect(read()).toBe(true);
    act(() => setMedia(OS_QUERY, false));
    expect(read()).toBe(false);
  });

  it("removes its change listener on unmount", () => {
    const real = window.matchMedia;
    const removed = [];
    window.matchMedia = (query) => {
      const mq = real(query);
      if (query === OS_QUERY) {
        const remove = mq.removeEventListener.bind(mq);
        mq.removeEventListener = (type, fn) => {
          removed.push([type, fn]);
          remove(type, fn);
        };
      }
      return mq;
    };
    try {
      const { Probe } = probe();
      const { unmount } = render(<Probe />);
      expect(removed).toHaveLength(0);
      unmount();
      expect(removed).toHaveLength(1);
      expect(removed[0][0]).toBe("change");
      expect(typeof removed[0][1]).toBe("function");
    } finally {
      window.matchMedia = real;
    }
  });

  it("does not warn when the Motion switch or the OS preference flips", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const { Probe } = probe();
      render(<Probe />);
      act(() => setMedia(OS_QUERY, true));
      act(() => {
        document.documentElement.dataset.motion = "reduced";
      });
      delete document.documentElement.dataset.motion;
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it("source: useReduced is a plain matchMedia hook with no motion/react import", () => {
    const src = readFileSync(join(__dirname, "../figures/useReduced.js"), "utf8");
    expect(src).not.toMatch(/motion\/react/);
    expect(src).toMatch(/addEventListener\("change"/);
  });

  it("disconnects the MutationObserver it made for html[data-motion] on unmount", () => {
    const Real = globalThis.MutationObserver;
    const made = [];
    // Record each observer's target and whether disconnect ran: a prototype spy cannot tell them apart.
    globalThis.MutationObserver = class extends Real {
      constructor(cb) {
        super(cb);
        this.watch = { target: null, disconnected: false };
        made.push(this);
      }
      observe(target, opts) {
        this.watch.target = target;
        return super.observe(target, opts);
      }
      disconnect() {
        this.watch.disconnected = true;
        return super.disconnect();
      }
    };
    try {
      const { Probe } = probe();
      const { unmount } = render(<Probe />);
      const mine = made.filter((o) => o.watch.target === document.documentElement);
      expect(mine.length).toBeGreaterThan(0);
      expect(mine.every((o) => !o.watch.disconnected)).toBe(true);
      unmount();
      expect(mine.every((o) => o.watch.disconnected)).toBe(true);
    } finally {
      globalThis.MutationObserver = Real;
    }
  });
});

describe("arrows and a sideways scroller", () => {
  // Stand-in for Flow's focusable overflow region: a scroller showing 200px of a 400px box.
  const scroller = (overflowX) => (
    <div className="flow-scroll" tabIndex={0} data-testid="t" style={{ overflowX }}>
      <button type="button">inside box</button>
    </div>
  );
  const widen = (el) => {
    Object.defineProperty(el, "scrollWidth", { configurable: true, value: 400 });
    Object.defineProperty(el, "clientWidth", { configurable: true, value: 200 });
  };

  it("on an overflowing scroller, ArrowRight and ArrowLeft scroll it: no step, no preventDefault", () => {
    render(<SeeIt steps={steps} Figure={makeFigure(() => scroller("auto"))} values={values} />);
    const el = screen.getByTestId("t");
    widen(el);
    expect(fireEvent.keyDown(el, { key: "ArrowRight" })).toBe(true);
    expect(fireEvent.keyDown(el, { key: "ArrowLeft" })).toBe(true);
    expect(count("Step 1 of 4")).toBeInTheDocument();
  });

  it("an overflowing target with overflow-x scroll also keeps the arrows", () => {
    render(<SeeIt steps={steps} Figure={makeFigure(() => scroller("scroll"))} values={values} />);
    const el = screen.getByTestId("t");
    widen(el);
    expect(fireEvent.keyDown(el, { key: "ArrowRight" })).toBe(true);
    expect(count("Step 1 of 4")).toBeInTheDocument();
  });

  it("an overflowing target with overflow-x visible still steps", () => {
    render(<SeeIt steps={steps} Figure={makeFigure(() => scroller("visible"))} values={values} />);
    const el = screen.getByTestId("t");
    widen(el);
    expect(fireEvent.keyDown(el, { key: "ArrowRight" })).toBe(false);
    expect(count("Step 2 of 4")).toBeInTheDocument();
  });

  it("a non-overflowing scroller still steps; so do Back, Next and a box inside the scroller", async () => {
    const user = userEvent.setup();
    render(<SeeIt steps={steps} Figure={makeFigure(() => scroller("auto"))} values={values} />);
    const el = screen.getByTestId("t");
    expect(fireEvent.keyDown(el, { key: "ArrowRight" })).toBe(false); // not widened: steps
    expect(count("Step 2 of 4")).toBeInTheDocument();
    expect(fireEvent.keyDown(screen.getByRole("button", { name: "inside box" }), { key: "ArrowRight" })).toBe(false);
    expect(count("Step 3 of 4")).toBeInTheDocument();
    next().focus();
    await user.keyboard("{ArrowRight}");
    expect(count("Step 4 of 4")).toBeInTheDocument();
    back().focus();
    await user.keyboard("{ArrowLeft}");
    expect(count("Step 3 of 4")).toBeInTheDocument();
  });

  it("with the real Flow scroller overflowing, arrows scroll it and the caption stays on its step", () => {
    const pipe = [
      { id: "a", label: "A", position: { x: 0, y: 0 }, math: { title: "A", content: <p>a</p> } },
      { id: "b", label: "B", position: { x: 400, y: 0 } },
    ];
    const edges = [{ id: "e1", source: "a", target: "b", packet: "[1]" }];
    const Pipe = ({ step, animate }) => (
      <Flow nodes={pipe} edges={edges} activeIds={["a"]} step={step} animate={animate} label="Pipeline" />
    );
    // Vitest skips CSS imports: inject figures.css so the scroller computes overflow-x:auto.
    const css = document.createElement("style");
    css.textContent = readFileSync(join(__dirname, "../figures/figures.css"), "utf8");
    document.head.appendChild(css);
    const real = Object.getOwnPropertyDescriptors(Element.prototype);
    const stub = (key, value) =>
      Object.defineProperty(Element.prototype, key, {
        configurable: true,
        get() {
          return this.classList?.contains("flow-scroll") ? value : 0;
        },
      });
    stub("scrollWidth", 400);
    stub("clientWidth", 200);
    try {
      const { container } = render(<SeeIt steps={steps} Figure={Pipe} values={values} label="Pipeline steps" />);
      const sc = container.querySelector(".flow-scroll");
      expect(sc).toHaveAttribute("tabindex", "0");
      expect(fireEvent.keyDown(sc, { key: "ArrowRight" })).toBe(true);
      expect(count("Step 1 of 4")).toBeInTheDocument();
    } finally {
      for (const key of ["scrollWidth", "clientWidth"]) {
        if (real[key]) Object.defineProperty(Element.prototype, key, real[key]);
        else delete Element.prototype[key];
      }
      css.remove();
    }
  });
});

describe("SeeIt label and the figure boundary", () => {
  it("passes the label to the figure boundary, so a failure logs with that name", () => {
    const Boom = () => {
      throw new Error("boom");
    };
    render(<SeeIt steps={steps} Figure={Boom} values={values} label="Attention steps" />);
    const logs = errorSpy.mock.calls.filter((c) => String(c[0]).startsWith('Figure "Attention steps" failed:'));
    expect(logs).toHaveLength(1);
  });
});

describe("figures.css error styling", () => {
  const css = readFileSync(join(__dirname, "../figures/figures.css"), "utf8");

  it("the figure error box border is the neutral --ink-muted, not the verdict colour", () => {
    const block = /\.figure-error\s*\{([^}]*)\}/.exec(css)[1];
    expect(block).toMatch(/border:\s*1px solid var\(--ink-muted\)/);
    expect(css).not.toMatch(/--c-bad/);
  });
});

describe("See it bar (pinned controls, caption, progress)", () => {
  const css = readFileSync(join(__dirname, "../figures/figures.css"), "utf8");

  it("wraps the controls, caption and progress in one .seeit-bar inside the figure", () => {
    const { container } = render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    const figure = screen.getByRole("figure", { name: "Step-by-step figure" });
    const bar = container.querySelector(".seeit-bar");
    expect(bar).not.toBeNull();
    expect(figure).toContainElement(bar);
    expect(bar.querySelector(".seeit-controls")).toContainElement(back());
    expect(bar.querySelector(".seeit-controls")).toContainElement(next());
    expect(bar).toContainElement(count("A 2"));
    expect(bar.querySelector(".seeit-caption")).toBe(count("A 2"));
    expect(bar.querySelector(".seeit-progress")).not.toBeNull();
    expect(container.querySelector(".seeit-stage")).not.toContainElement(bar);
  });

  it("the reduced-motion note sits in the bar too", () => {
    setMedia(OS_QUERY, true);
    const { container } = render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    const note = container.querySelector(".seeit-note");
    expect(note).toHaveTextContent("Play is off while reduced motion is on.");
    expect(container.querySelector(".seeit-bar")).toContainElement(note);
  });

  it("no bar when there are no steps", () => {
    const { container } = render(<SeeIt steps={[]} Figure={makeFigure()} values={values} />);
    expect(container.querySelector(".seeit-bar")).toBeNull();
  });

  it("publishes its height as --seeit-bar-h on the figure, and republishes when the bar resizes", () => {
    const { container } = render(<SeeIt steps={steps} Figure={makeFigure()} values={values} />);
    const figure = screen.getByRole("figure", { name: "Step-by-step figure" });
    const bar = container.querySelector(".seeit-bar");
    expect(figure.style.getPropertyValue("--seeit-bar-h")).toBe("0px"); // jsdom: no layout
    Object.defineProperty(bar, "offsetHeight", { configurable: true, get: () => 72 });
    act(() => {
      for (const ro of ResizeObserver.instances) ro.trigger();
    });
    expect(figure.style.getPropertyValue("--seeit-bar-h")).toBe("72px");
  });

  it("the bar is opaque and sticks to the bottom only on tall screens; the stage is isolated under it", () => {
    const sticky = /@media \(min-height:\s*40rem\)\s*\{[^}]*\.seeit-bar\s*\{[^}]*position:\s*sticky;\s*bottom:\s*0/.test(css.replace(/\n/g, " "));
    expect(sticky).toBe(true);
    expect(css).toMatch(/\.seeit-bar\s*\{[^}]*background:\s*var\(--surface\)/);
    expect(css).toMatch(/\.seeit-stage\s*\{[^}]*isolation:\s*isolate/);
  });
});
