import { useRef, useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import NumberSlider from "./NumberSlider.jsx";
import { usePointerAnnounce } from "./usePointerAnnounce.js";
import { emptyDraftSuite } from "../test/emptyDraft.js";
import { pointerAnnounceSuite } from "../test/pointerAnnounce.js";

// Probe figure: two sliders and a live region, wired as every figure wires it (hold in onChange).
function Probe({ extra = {} }) {
  const [v, setV] = useState({ a: 2, b: 5 });
  const [heard, setHeard] = useState(v);
  const now = useRef(v);
  const pa = usePointerAnnounce(() => setHeard(now.current));
  const set = (key) => (n) => {
    now.current = { ...now.current, [key]: n };
    setV(now.current);
    if (!pa.hold()) setHeard(now.current);
  };
  return (
    <div ref={pa.ref}>
      <NumberSlider label="First" name="First" value={v.a} onChange={set("a")} min={0} max={10} step={1} whole big={5} {...extra} />
      <NumberSlider label="Second" name="Second" value={v.b} onChange={set("b")} min={0} max={10} step={1} whole big={5} />
      <p aria-live="polite">{`First ${heard.a}, second ${heard.b}`}</p>
      <output data-testid="now">{`${v.a},${v.b}`}</output>
    </div>
  );
}

const box = (name) => screen.getByRole("spinbutton", { name: `${name} as a number` });
const range = (name) => screen.getByRole("slider", { name });

pointerAnnounceSuite(() => render(<Probe />));
emptyDraftSuite(() => render(<Probe />));

describe("NumberSlider", () => {
  it("names: label names the slider, '{name} as a number' names the box", () => {
    render(<Probe />);
    expect(range("First")).toHaveValue("2");
    expect(box("First")).toHaveValue(2);
  });

  it("a typed invalid value alerts with the rule and the keep line, links the box, marks it invalid; blur clears it", async () => {
    const user = userEvent.setup();
    render(<Probe />);
    await user.clear(box("First"));
    await user.paste("11");
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a whole number from 0 to 10. The figure keeps the last good value.");
    expect(box("First")).toHaveAttribute("aria-invalid", "true");
    expect(box("First")).toHaveAccessibleDescription(/whole number from 0 to 10/);
    expect(screen.getByTestId("now")).toHaveTextContent("2,5");
    fireEvent.blur(box("First"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(box("First")).toHaveValue(2);
  });

  it("a fraction is invalid when whole is set", async () => {
    const user = userEvent.setup();
    render(<Probe />);
    await user.clear(box("First"));
    await user.paste("2.5");
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("a valid typed value applies and the figure follows", async () => {
    const user = userEvent.setup();
    render(<Probe />);
    await user.clear(box("First"));
    await user.paste("7");
    expect(screen.getByTestId("now")).toHaveTextContent("7,5");
    expect(range("First")).toHaveValue("7");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Shift + arrow moves by big, clamped, in box and slider; a plain arrow is left alone", () => {
    render(<Probe />);
    fireEvent.keyDown(range("First"), { key: "ArrowRight", shiftKey: true });
    expect(screen.getByTestId("now")).toHaveTextContent("7,5");
    fireEvent.keyDown(box("First"), { key: "ArrowRight", shiftKey: true });
    expect(screen.getByTestId("now")).toHaveTextContent("10,5");
    fireEvent.keyDown(box("First"), { key: "ArrowLeft" });
    expect(screen.getByTestId("now")).toHaveTextContent("10,5");
  });

  it("when the figure moves the value elsewhere (Reset), a typed draft gives way to the new value", async () => {
    const user = userEvent.setup();
    function Reset() {
      const [v, setV] = useState(2);
      return (
        <>
          <NumberSlider label="First" name="First" value={v} onChange={setV} min={0} max={10} whole />
          <button type="button" onClick={() => setV(2)}>
            Reset
          </button>
        </>
      );
    }
    render(<Reset />);
    fireEvent.change(box("First"), { target: { value: "9" } });
    expect(box("First")).toHaveValue(9);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(box("First")).toHaveValue(2);
    await user.clear(box("First"));
    expect(box("First")).toHaveValue(null);
  });

  it("partial text is not flagged; parse and format let the box use other units; named prefixes the alert; hint renders", async () => {
    const user = userEvent.setup();
    render(
      <>
        <NumberSlider label="P" name="P" value={50} onChange={() => {}} min={5} max={100} step={5} boxMin={0.05} boxMax={1} boxStep={0.05} parse={(t) => (Number(t) >= 0.05 && Number(t) <= 1 ? Number(t) * 100 : null)} format={(v) => String(v / 100)} partial={(t) => t === "0" || t === "0."} named hint="A hint." rule="a probability from 0.05 to 1" />
      </>,
    );
    expect(screen.getByText("A hint.")).toBeInTheDocument();
    expect(box("P")).toHaveValue(0.5);
    await user.clear(box("P"));
    await user.type(box("P"), "0.");
    expect(screen.queryByRole("alert")).toBeNull();
    await user.type(box("P"), "0");
    expect(screen.getByRole("alert")).toHaveTextContent("P: use a probability from 0.05 to 1. The figure keeps the last good value.");
  });

  it("a slider on another scale maps through from(); custom key maps replace Shift + arrow", () => {
    let last = null;
    render(<NumberSlider label="N" name="N" rangeName="N" value={4} onChange={(n) => (last = n)} min={1} max={64} whole slider={{ min: 0, max: 6, step: "any", value: 2, from: (r) => Math.round(2 ** r) }} rangeKey={(e) => (e.key === "Home" ? 1 : undefined)} />);
    fireEvent.change(range("N"), { target: { value: "5" } });
    expect(last).toBe(32);
    fireEvent.keyDown(range("N"), { key: "Home" });
    expect(last).toBe(1);
  });
});
