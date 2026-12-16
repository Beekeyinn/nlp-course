import { StrictMode, useRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { usePointerAnnounce } from "./usePointerAnnounce.js";

// Probe: one root with a range inside, a button inside, and a button outside. holds[] logs each hold() answer.
function Probe({ flush, holds }) {
  const pa = usePointerAnnounce(flush);
  const seen = useRef(pa);
  return (
    <>
      <div ref={pa.ref} data-testid="root">
        <input type="range" aria-label="inside" onChange={() => holds.push(pa.hold())} />
        <button type="button">in</button>
      </div>
      <button type="button">out</button>
      <output data-testid="same">{String(seen.current === pa)}</output>
    </>
  );
}

const setup = (wrap = (x) => x) => {
  const flush = vi.fn();
  const holds = [];
  const ui = (f) => wrap(<Probe flush={f} holds={holds} />);
  const view = render(ui(flush));
  const range = screen.getByLabelText("inside");
  const move = (n) => fireEvent.change(range, { target: { value: String(n) } });
  return { flush, holds, range, move, view, ui };
};

describe("usePointerAnnounce", () => {
  it("hold is false with no pointer down, so a keyboard change speaks at once", () => {
    const { holds, move, flush } = setup();
    move(10);
    expect(holds).toEqual([false]);
    fireEvent.pointerUp(window);
    expect(flush).not.toHaveBeenCalled();
  });

  it("hold is true from a press inside the root until pointerup; the release flushes once", () => {
    const { holds, move, flush, range } = setup();
    fireEvent.pointerDown(range);
    move(10);
    move(20);
    move(30);
    expect(holds).toEqual([true, true, true]);
    expect(flush).not.toHaveBeenCalled();
    fireEvent.pointerUp(window);
    expect(flush).toHaveBeenCalledTimes(1);
    move(40);
    expect(holds).toEqual([true, true, true, false]);
    fireEvent.pointerUp(window);
    expect(flush).toHaveBeenCalledTimes(1);
  });

  it("the press on a second control flushes nothing: blur, focus and the value change all stay held", () => {
    const { holds, move, flush, range } = setup();
    const other = screen.getByRole("button", { name: "in" });
    other.focus();
    fireEvent.pointerDown(range);
    move(10);
    other.blur();
    range.focus();
    move(20);
    expect(holds).toEqual([true, true]);
    expect(flush).not.toHaveBeenCalled();
  });

  it("pointercancel flushes once", () => {
    const { move, flush, range } = setup();
    fireEvent.pointerDown(range);
    move(10);
    fireEvent.pointerCancel(window);
    expect(flush).toHaveBeenCalledTimes(1);
  });

  it("the window losing focus counts as a cancel", () => {
    const { move, flush, range } = setup();
    fireEvent.pointerDown(range);
    move(10);
    fireEvent.blur(window);
    expect(flush).toHaveBeenCalledTimes(1);
    move(20);
    fireEvent.pointerUp(window);
    expect(flush).toHaveBeenCalledTimes(1);
  });

  it("a blur of an element is not a release", () => {
    const { move, flush, range } = setup();
    fireEvent.pointerDown(range);
    move(10);
    fireEvent.blur(range);
    fireEvent.blur(screen.getByRole("button", { name: "in" }));
    expect(flush).not.toHaveBeenCalled();
  });

  it("a press with no deferred change does not flush on release", () => {
    const { flush, range } = setup();
    fireEvent.pointerDown(range);
    fireEvent.pointerUp(window);
    expect(flush).not.toHaveBeenCalled();
  });

  it("a press outside the root does not hold", () => {
    const { holds, move, flush } = setup();
    fireEvent.pointerDown(screen.getByRole("button", { name: "out" }));
    move(10);
    expect(holds).toEqual([false]);
    fireEvent.pointerUp(window);
    expect(flush).not.toHaveBeenCalled();
  });

  it("a press on the window or document itself is not inside the root", () => {
    const { holds, move } = setup();
    fireEvent.pointerDown(window);
    fireEvent.pointerDown(document.body);
    move(10);
    expect(holds).toEqual([false]);
  });

  it("a key press inside the root ends the press: the deferred change flushes and the next change is not held", () => {
    const { holds, move, flush, range } = setup();
    fireEvent.pointerDown(range);
    move(10);
    fireEvent.keyDown(range, { key: "ArrowRight" });
    expect(flush).toHaveBeenCalledTimes(1);
    move(20);
    expect(holds).toEqual([true, false]);
    fireEvent.pointerUp(window);
    expect(flush).toHaveBeenCalledTimes(1);
  });

  it("a key press outside the root does not end the press", () => {
    const { holds, move, flush, range } = setup();
    fireEvent.pointerDown(range);
    move(10);
    fireEvent.keyDown(screen.getByRole("button", { name: "out" }), { key: "a" });
    move(20);
    expect(holds).toEqual([true, true]);
    expect(flush).not.toHaveBeenCalled();
  });

  it("flush is the latest one passed, so a rerender never leaves a stale closure", () => {
    const { flush, move, range, view, ui } = setup();
    const next = vi.fn();
    view.rerender(ui(next));
    fireEvent.pointerDown(range);
    move(10);
    fireEvent.pointerUp(window);
    expect(flush).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("the returned object is the same across renders", () => {
    const { view, ui, flush } = setup();
    view.rerender(ui(flush));
    expect(screen.getByTestId("same")).toHaveTextContent("true");
  });

  it("under StrictMode (effects run twice) one release flushes once", () => {
    const { move, flush, range } = setup((x) => <StrictMode>{x}</StrictMode>);
    fireEvent.pointerDown(range);
    move(10);
    fireEvent.pointerUp(window);
    expect(flush).toHaveBeenCalledTimes(1);
  });

  it("unmount removes every window listener and drops a pending release", () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const { move, flush, range, view } = setup();
    const added = add.mock.calls.map(([type]) => type).sort();
    expect(added).toEqual(["blur", "keydown", "pointercancel", "pointerdown", "pointerup"]);
    fireEvent.pointerDown(range);
    move(10);
    view.unmount();
    const removed = remove.mock.calls.map(([type]) => type).sort();
    expect(removed).toEqual(added);
    for (const args of add.mock.calls) expect(remove).toHaveBeenCalledWith(...args);
    fireEvent.pointerUp(window);
    fireEvent.blur(window);
    expect(flush).not.toHaveBeenCalled();
    add.mockRestore();
    remove.mockRestore();
  });

  it("two figures are independent: a press in one never holds the other", () => {
    const f1 = vi.fn();
    const f2 = vi.fn();
    const h1 = [];
    const h2 = [];
    render(
      <>
        <Probe flush={f1} holds={h1} />
        <Probe flush={f2} holds={h2} />
      </>,
    );
    const [r1, r2] = screen.getAllByLabelText("inside");
    fireEvent.pointerDown(r1);
    fireEvent.change(r1, { target: { value: "10" } });
    fireEvent.change(r2, { target: { value: "10" } });
    expect(h1).toEqual([true]);
    expect(h2).toEqual([false]);
    fireEvent.pointerUp(window);
    expect(f1).toHaveBeenCalledTimes(1);
    expect(f2).not.toHaveBeenCalled();
  });
});
