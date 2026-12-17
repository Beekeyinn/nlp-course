// 2.5.1 figures through their real components: Intuition (angle and stretch sliders, number boxes, live table and meter) and See (five-stage Flow in SeeIt).
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u2-5-1.js";
import { subject } from "../../../../js/units/u2/text/u2-5-1.js";
import Intuition251 from "./u2-5-1-intuition.jsx";
import See251 from "./u2-5-1-see.jsx";

// The 3D pilot: three and fiber stay out (SceneCanvas is mocked, as in three/rotate3d.test.jsx), so jsdom never loads WebGL code.
// three records each render's props, so the 3D pilot's scene (vectors, axes, colours) can be checked.
const three = vi.hoisted(() => ({ calls: [] }));
vi.mock("../three/SceneCanvas.jsx", async () => {
  const { createElement } = await import("react");
  return {
    default: function SceneCanvasMock(props) {
      three.calls.push(props);
      return createElement("span", { "data-testid": "scene-canvas" });
    },
  };
});

const { values } = bind(subject);
const D = subject.data;

// Token sheet for the 3D pilot: Rotate3D reads --accent, --ink, --ink-muted and --font-sans from the computed style.
const tokens = document.createElement("style");
beforeAll(() => {
  tokens.textContent = ":root { --accent: #3b7bd9; --ink: #1a1a1a; --ink-muted: #555555; --font-sans: sans-serif; }";
  document.head.append(tokens);
});
afterAll(() => tokens.remove());

// Independent reference (plain Math): the figure's A is [3, 0], B starts as [4, 4] (length 5.6569) and turns by the angle.
const A = [3, 0];
const len = Math.sqrt(32);
const B_AT = (deg, k) => [len * k * Math.cos((deg * Math.PI) / 180), len * k * Math.sin((deg * Math.PI) / 180)];
const cosAt = (deg, k) => {
  const b = B_AT(deg, k);
  return (A[0] * b[0] + A[1] * b[1]) / (3 * Math.sqrt(b[0] * b[0] + b[1] * b[1]));
};

const angleSlider = () => screen.getByRole("slider", { name: "Angle between A and B" });
const angleNum = () => screen.getByRole("spinbutton", { name: "Angle between A and B as a number" });
const stretchSlider = () => screen.getByRole("slider", { name: "Stretch of B" });
const stretchNum = () => screen.getByRole("spinbutton", { name: "Stretch of B as a number" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const rows = (c) =>
  within(c.querySelector(".u251-table"))
    .getAllByRole("row")
    .slice(1)
    .map((tr) => [...tr.querySelectorAll("th,td")].map((cell) => cell.textContent));
const cellOf = (c, label) => rows(c).find((r) => r[0] === label)[1];
const threeDRows = (c) => [...c.querySelectorAll(".u251-3d-table tbody tr")].map((tr) => [...tr.querySelectorAll("th,td")].map((cell) => cell.textContent));

let consoleError;
let getContext;
beforeEach(() => {
  three.calls.length = 0;
  consoleError = vi.spyOn(console, "error");
  getContext = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ getExtension: () => null }); // WebGL2 "available"
});
afterEach(() => {
  expect(consoleError, "console.error").not.toHaveBeenCalled();
  consoleError.mockRestore();
  getContext.mockRestore();
});

describe("Intuition figure: angle and stretch controls", () => {
  it("renders with no console errors and starts at 45 degrees and stretch 1 (the pq angle, rounded)", () => {
    const { container } = render(<Intuition251 values={values} />);
    expect(container.querySelector(".u251")).not.toBeNull();
    expect(angleSlider()).toHaveAttribute("type", "range");
    expect(angleSlider()).toHaveAttribute("min", "0");
    expect(angleSlider()).toHaveAttribute("max", "180");
    expect(angleSlider()).toHaveValue("45");
    expect(angleNum()).toHaveValue(45);
    expect(stretchSlider()).toHaveAttribute("min", "0.5");
    expect(stretchSlider()).toHaveAttribute("max", "2");
    expect(stretchSlider()).toHaveAttribute("step", "0.1");
    expect(stretchSlider()).toHaveValue("1");
    expect(stretchNum()).toHaveValue(1);
  });

  it("the group is named for the figure and the SVG plot and meter are hidden from assistive tech", () => {
    const { container } = render(<Intuition251 values={values} />);
    expect(screen.getByRole("group", { name: "Angle and cosine of two vectors" })).toBeInTheDocument();
    for (const svg of container.querySelectorAll("svg")) expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  it("initial table values: A, B = [4, 4], dot 12, lengths 3 and 5.6569, cosine 0.7071, angle 45 degrees", () => {
    const { container } = render(<Intuition251 values={values} />);
    expect(cellOf(container, "Vector A")).toBe("[3.0000, 0.0000]");
    expect(cellOf(container, "Vector B")).toBe("[4.0000, 4.0000]");
    expect(cellOf(container, "Dot product")).toBe("12.0000");
    expect(cellOf(container, "Length of A")).toBe("3.0000");
    expect(cellOf(container, "Length of B")).toBe("5.6569");
    expect(cellOf(container, "Cosine")).toBe("0.7071");
    expect(cellOf(container, "Angle")).toBe("45.0000 degrees");
  });

  it("the angle slider and its number box stay in step, and the table follows the angle", () => {
    const { container } = render(<Intuition251 values={values} />);
    fireEvent.change(angleSlider(), { target: { value: "90" } });
    expect(angleNum()).toHaveValue(90);
    expect(cellOf(container, "Cosine")).toBe(cosAt(90, 1).toFixed(4));
    expect(cellOf(container, "Cosine")).toBe("0.0000");
    fireEvent.change(angleNum(), { target: { value: "120" } });
    expect(angleSlider()).toHaveValue("120");
    expect(cellOf(container, "Cosine")).toBe(cosAt(120, 1).toFixed(4));
    expect(cellOf(container, "Cosine")).toBe("-0.5000");
  });

  it("every control changes at least one printed value: stretch changes the lengths and the dot product, not the cosine", () => {
    const { container } = render(<Intuition251 values={values} />);
    const before = rows(container);
    fireEvent.change(stretchSlider(), { target: { value: "2" } });
    expect(stretchNum()).toHaveValue(2);
    expect(cellOf(container, "Length of B")).toBe((len * 2).toFixed(4));
    expect(cellOf(container, "Dot product")).toBe((12 * 2).toFixed(4));
    expect(cellOf(container, "Cosine")).toBe(before.find((r) => r[0] === "Cosine")[1]);
    expect(cellOf(container, "Cosine")).toBe(cosAt(45, 2).toFixed(4));
  });

  it("a slider changes angle by one degree with the keyboard, and Shift with an arrow moves it by 10 degrees", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition251 values={values} />);
    angleSlider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(angleNum()).toHaveValue(55);
    expect(angleSlider()).toHaveValue("55");
    expect(cellOf(container, "Cosine")).toBe(cosAt(55, 1).toFixed(4));
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(angleNum()).toHaveValue(45);
  });

  it("Shift with an arrow on the number box clamps the angle at 0 and 180 and the stretch at 0.5 and 2", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Intuition251 values={values} />);
    fireEvent.change(angleNum(), { target: { value: "5" } });
    angleNum().focus();
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(angleNum()).toHaveValue(0);
    fireEvent.change(angleNum(), { target: { value: "175" } });
    angleNum().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(angleNum()).toHaveValue(180);
    fireEvent.change(stretchNum(), { target: { value: "0.7" } });
    stretchNum().focus();
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(stretchNum()).toHaveValue(0.5);
    fireEvent.change(stretchNum(), { target: { value: "1.8" } });
    stretchNum().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(stretchNum()).toHaveValue(2);
  });

  it("extreme angles: 0 gives cosine 1 and 180 gives cosine -1, and the arc label is absent at 0", () => {
    const { container } = render(<Intuition251 values={values} />);
    fireEvent.change(angleNum(), { target: { value: "0" } });
    expect(cellOf(container, "Cosine")).toBe("1.0000");
    expect(container.querySelector(".u251-arc")).toBeNull();
    fireEvent.change(angleNum(), { target: { value: "180" } });
    expect(cellOf(container, "Cosine")).toBe("-1.0000");
    expect(container.querySelector(".u251-arc")).not.toBeNull();
    expect(container.querySelector(".u251-deg").textContent).toBe("180°");
  });

  it("an out-of-range or fractional angle shows an alert with aria-invalid and keeps the last good angle; blur restores the box", () => {
    const { container } = render(<Intuition251 values={values} />);
    fireEvent.change(angleNum(), { target: { value: "181" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a whole number from 0 to 180. The figure keeps the last good value.");
    expect(angleNum()).toHaveAttribute("aria-invalid", "true");
    expect(angleNum()).toHaveAccessibleDescription(/whole number from 0 to 180/);
    expect(angleSlider()).toHaveValue("45");
    expect(cellOf(container, "Angle")).toBe("45.0000 degrees");
    fireEvent.change(angleNum(), { target: { value: "45.5" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.blur(angleNum());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(angleNum()).toHaveValue(45);
  });

  it("an out-of-range or two-decimal stretch is invalid; a one-decimal value in range is accepted", () => {
    const { container } = render(<Intuition251 values={values} />);
    fireEvent.change(stretchNum(), { target: { value: "2.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a number from 0.5 to 2 with one decimal.");
    expect(stretchNum()).toHaveAttribute("aria-invalid", "true");
    fireEvent.change(stretchNum(), { target: { value: "1.25" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.change(stretchNum(), { target: { value: "1.5" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(stretchNum()).not.toHaveAttribute("aria-invalid");
    expect(cellOf(container, "Length of B")).toBe((len * 1.5).toFixed(4));
  });

  it("an emptied number box is mid-edit: no alert, figure keeps its last good value, blur restores the box", async () => {
    const user = userEvent.setup();
    render(<Intuition251 values={values} />);
    for (const [num, slider, good] of [
      [angleNum, angleSlider, "45"],
      [stretchNum, stretchSlider, "1"],
    ]) {
      await user.clear(num());
      expect(screen.queryByRole("alert")).toBeNull();
      expect(num()).not.toHaveAttribute("aria-invalid");
      expect(slider()).toHaveValue(good);
      fireEvent.blur(num());
      expect(num()).toHaveValue(Number(good));
    }
  });

  it("a typed bad value still alerts after the box was emptied", async () => {
    const user = userEvent.setup();
    render(<Intuition251 values={values} />);
    await user.clear(angleNum());
    await user.type(angleNum(), "181");
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 0 to 180");
  });
});

describe("Intuition figure: live region and pointer drag", () => {
  it("the polite live text speaks the angle, the stretch, B, the dot product and the cosine, and updates on keyboard input", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Intuition251 values={values} />);
    expect(liveText()).toMatch(/^Angle 45 degrees, stretch 1 times\. B is \[4\.0000, 4\.0000\]\. Dot product 12\.0000, cosine 0\.7071\.$/);
    expect(document.querySelector('[aria-live="polite"]')).toHaveClass("sr-only");
    angleSlider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(liveText()).toMatch(/^Angle 55 degrees, stretch 1 times\./);
    expect(liveText()).toContain(`cosine ${cosAt(55, 1).toFixed(4)}`);
  });

  it("typing in the number box updates the live text", () => {
    render(<Intuition251 values={values} />);
    fireEvent.change(stretchNum(), { target: { value: "2" } });
    expect(liveText()).toMatch(/^Angle 45 degrees, stretch 2 times\./);
  });

  it("during a pointer drag the live text waits for release; pointer up and pointer cancel both speak", () => {
    render(<Intuition251 values={values} />);
    const before = liveText();
    fireEvent.pointerDown(angleSlider());
    fireEvent.change(angleSlider(), { target: { value: "60" } });
    fireEvent.change(angleSlider(), { target: { value: "70" } });
    expect(angleNum()).toHaveValue(70);
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(angleSlider());
    expect(liveText()).toMatch(/^Angle 70 degrees, stretch 1 times\./);
    fireEvent.pointerDown(stretchSlider());
    fireEvent.change(stretchSlider(), { target: { value: "1.5" } });
    expect(liveText()).toMatch(/^Angle 70 degrees, stretch 1 times\./);
    fireEvent.pointerCancel(stretchSlider());
    expect(liveText()).toMatch(/^Angle 70 degrees, stretch 1\.5 times\./);
  });
});

describe("Intuition figure: table, meter and words", () => {
  it("keyboard focus on the angle slider, then a mouse drag of the stretch slider: silent until pointerup", () => {
    render(<Intuition251 values={values} />);
    angleSlider().focus();
    fireEvent.pointerDown(stretchSlider());
    fireEvent.blur(angleSlider()); // focus moves to the dragged slider on mousedown
    stretchSlider().focus();
    const before = liveText();
    fireEvent.change(stretchSlider(), { target: { value: "1.5" } });
    fireEvent.change(stretchSlider(), { target: { value: "1.8" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(stretchSlider());
    expect(liveText()).toMatch(/^Angle 45 degrees, stretch 1\.8 times\./);
  });

  it("keyboard focus on the stretch number box, then a mouse drag of the angle slider: silent until pointerup", () => {
    render(<Intuition251 values={values} />);
    stretchNum().focus();
    fireEvent.pointerDown(angleSlider());
    fireEvent.blur(stretchNum());
    angleSlider().focus();
    const before = liveText();
    fireEvent.change(angleSlider(), { target: { value: "100" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(angleSlider());
    expect(liveText()).toMatch(/^Angle 100 degrees, stretch 1 times\./);
  });

  it("the drag flag is per control: blurring the other slider mid-drag does not make the dragged one speak", () => {
    render(<Intuition251 values={values} />);
    fireEvent.pointerDown(angleSlider());
    fireEvent.pointerDown(stretchSlider());
    fireEvent.blur(angleSlider()); // angle's own blur settles angle only
    const before = liveText();
    fireEvent.change(stretchSlider(), { target: { value: "1.4" } });
    expect(liveText()).toBe(before); // still silent
    fireEvent.pointerUp(stretchSlider());
    expect(liveText()).toMatch(/stretch 1\.4 times/);
  });

  it("a key press on a slider ends its drag, so the next change speaks", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Intuition251 values={values} />);
    fireEvent.pointerDown(angleSlider());
    angleSlider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(liveText()).toMatch(/^Angle 55 degrees/);
    fireEvent.change(angleSlider(), { target: { value: "70" } });
    expect(liveText()).toMatch(/^Angle 70 degrees/);
    fireEvent.pointerUp(angleSlider());
  });

  it("every printed number is a real number string at the start and after each control change", () => {
    const { container } = render(<Intuition251 values={values} />);
    const check = (where) => {
      for (const [label, cell] of rows(container)) {
        const nums = cell.replace(/ degrees$/, "").split(/[\[\],\s]+/).filter(Boolean);
        expect(nums.length, `${where} ${label}`).toBeGreaterThan(0);
        for (const n of nums) expect(n, `${where} ${label}`).toMatch(/^-?\d+(\.\d+)?$/);
      }
      expect(container.textContent, where).not.toMatch(/NaN|undefined|null|Infinity|\{\{/);
      expect(liveText(), where).not.toMatch(/NaN|undefined|null|Infinity/);
      for (const t of container.querySelectorAll("svg text")) expect(t.textContent, where).toMatch(/^(-?\d+°?|A|B)$/);
    };
    check("start");
    for (const a of [0, 1, 90, 179, 180]) {
      fireEvent.change(angleSlider(), { target: { value: String(a) } });
      check(`angle ${a}`);
    }
    for (const k of [0.5, 1.3, 2]) {
      fireEvent.change(stretchSlider(), { target: { value: String(k) } });
      check(`stretch ${k}`);
    }
  });

  it("the readings are a real table with a sr-only caption, row and column headers, and no empty cell", () => {
    const { container } = render(<Intuition251 values={values} />);
    const table = container.querySelector("table.u251-table");
    expect(table).not.toBeNull();
    expect(table.querySelector("caption")).toHaveClass("sr-only");
    expect(table.querySelector("caption").textContent).toBe("Live readings for A and B");
    const heads = [...table.querySelectorAll("thead th")];
    expect(heads.every((th) => th.getAttribute("scope") === "col")).toBe(true);
    const rowHeads = [...table.querySelectorAll("tbody th")];
    expect(rowHeads.every((th) => th.getAttribute("scope") === "row")).toBe(true);
    expect(rowHeads.map((th) => th.textContent)).toEqual(["Vector A", "Vector B", "Dot product", "Length of A", "Length of B", "Cosine", "Angle"]);
    for (const td of table.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("the scroll region has no tabindex, role or name while the table fits", () => {
    const { container } = render(<Intuition251 values={values} />);
    const scroller = container.querySelector(".u251-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("the printed words name each quantity and the meter hint says -1 on the left and 1 on the right", () => {
    const { container } = render(<Intuition251 values={values} />);
    const text = container.textContent;
    for (const w of ["Angle between A and B", "Stretch of B", "Vector A", "Vector B", "Dot product", "Length of A", "Length of B", "Cosine", "Angle", "degrees", "times"]) {
      expect(text).toContain(w);
    }
    expect(text).toContain("The meter marks the cosine from -1 on the left to 1 on the right.");
    expect(text).toContain("Drag a slider or type a value.");
  });

  it("the meter needle sits on the cosine and no printed number is NaN", () => {
    const { container } = render(<Intuition251 values={values} />);
    fireEvent.change(angleNum(), { target: { value: "180" } });
    expect(container.textContent).not.toMatch(/NaN|undefined/);
    const needle = container.querySelector(".u251-needle");
    expect(needle).not.toBeNull();
    const pts = needle.getAttribute("points").split(" ").map((p) => Number(p.split(",")[0]));
    expect(pts.every(Number.isFinite)).toBe(true);
  });
});

describe("Intuition figure: readings scroller only while it overflows", () => {
  let sizes;
  let saved;
  beforeEach(() => {
    sizes = { scrollWidth: 0, clientWidth: 0 };
    saved = {
      scrollWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth"),
      clientWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth"),
    };
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => sizes.scrollWidth });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => sizes.clientWidth });
  });
  afterEach(() => {
    for (const key of ["scrollWidth", "clientWidth"]) {
      if (saved[key]) Object.defineProperty(HTMLElement.prototype, key, saved[key]);
      else delete HTMLElement.prototype[key];
    }
  });

  it("when the table overflows it is a named, focusable group that can be reached by Tab", () => {
    sizes = { scrollWidth: 600, clientWidth: 300 };
    const { container } = render(<Intuition251 values={values} />);
    const scroller = container.querySelector(".u251-scroll");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("role", "group");
    expect(scroller).toHaveAttribute("aria-label", "Readings (scrolls sideways)");
    scroller.focus();
    expect(document.activeElement).toBe(scroller);
  });

  it("the overflow state goes away again when the table fits", () => {
    sizes = { scrollWidth: 600, clientWidth: 300 };
    const { container } = render(<Intuition251 values={values} />);
    expect(container.querySelector(".u251-scroll")).toHaveAttribute("tabindex", "0");
    act(() => {
      sizes = { scrollWidth: 300, clientWidth: 300 };
      window.dispatchEvent(new Event("resize"));
    });
    fireEvent.change(angleNum(), { target: { value: "60" } });
    expect(container.querySelector(".u251-scroll")).not.toHaveAttribute("tabindex");
  });
});

describe("See figure: five-stage Flow", () => {
  const STAGES = ["Vectors", "Dot product", "Lengths", "Divide", "Cosine"];
  const PACKETS = ["A, B: 3 + 3", "A·B: 1 number", "A·B, |A|, |B|", "ratio: 1 number"];
  // Box and arrow lit at each step (step 0 lights only the first box).
  const ACTIVE_PACKET = [null, "A, B: 3 + 3", "A·B: 1 number", "A·B, |A|, |B|", "ratio: 1 number"];
  const OPS = ["A and B", "A · B", "|A| and |B|", "A · B ÷ lengths", "cosine, angle"];
  const OUTS = ["cat and dog", "0.7800", "0.9165 and 0.8660", "0.7800 ÷ 0.7937", "0.9827, 10.67°"];

  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
  const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;

  it("is a group named for the five stages, with the boxes left to right in order", () => {
    render(<See251 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Cosine similarity of cat and dog, five stages" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const xs = nodes.map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toHaveLength(5);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(5);
    expect(nodes.every((n) => n.style.width === "160px")).toBe(true);
  });

  it("draws the four packet labels in order and four arrows", () => {
    render(<See251 step={0} values={values} animate={false} />);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(4);
  });

  it("at each step the current box is aria-current and only the arrow into it lights with its packet", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See251 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual([STAGES[s]]);
      const lit = packets().filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent);
      expect(lit, `step ${s} packets`).toEqual(ACTIVE_PACKET[s] ? [ACTIVE_PACKET[s]] : []);
      expect(litEdges(), `step ${s} arrows`).toBe(s === 0 ? 0 : 1);
      unmount();
    }
  });

  it("a box shows its operation until its step is reached, then its live result", () => {
    render(<See251 step={2} values={values} animate={false} />);
    const all = subs();
    for (let i = 0; i < 5; i += 1) {
      const want = i <= 2 ? OUTS[i] : OPS[i];
      expect(all[i], `box ${i}`).toBe(want);
    }
  });

  it("no arrow dot at step 0, one dot from step 1 on", () => {
    const { rerender } = render(<See251 step={0} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(0);
    rerender(<See251 step={1} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(1);
  });

  it("animate=false draws the end state with no moving-dot class", () => {
    render(<See251 step={3} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot-move")).toHaveLength(0);
  });

  it("opening the Dot product box shows the live terms and the total; Escape closes it and returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See251 step={1} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Dot product/ });
    await user.click(box);
    const dialog = screen.getByRole("dialog", { name: "Dot product" });
    expect(dialog.textContent).toContain("cat · dog = 0.2000 + 0.0200 + 0.5600 = 0.7800");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("the Lengths dialog shows the squares under each root and the two lengths", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See251 step={2} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Lengths/ }));
    const dialog = screen.getByRole("dialog", { name: "Lengths" });
    expect(dialog.textContent).toContain("0.9165");
    expect(dialog.textContent).toContain("0.8660");
    await user.keyboard("{Escape}");
  });
});

describe("See figure in SeeIt: the five captions and Back/Next", () => {
  it("SeeIt walks the five captions, filled with the bound numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See251} values={values} label="Cosine similarity: step by step" />);
    const captions = [];
    for (let i = 0; i < 5; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 5`)).toBeInTheDocument();
      expect(document.querySelectorAll('.flow-box[aria-current="step"] .flow-label').length).toBe(1);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 4) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toBe("Start with cat = [0.4, 0.2, 0.8] and dog = [0.5, 0.1, 0.7].");
    expect(captions[1]).toBe("Pair up the entries, multiply and add: the dot product is 0.7800.");
    expect(captions[2]).toBe("Measure each vector: cat has length 0.9165 and dog has length 0.8660.");
    expect(captions[3]).toBe("Divide the dot product 0.7800 by the product of the two lengths, 0.7937.");
    expect(captions[4]).toBe("The quotient is the cosine, 0.9827, which is an angle of 10.67 degrees.");
  });

  it("SeeIt: Back and the arrow keys step the figure, and Back is disabled on the first step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See251} values={values} label="Cosine similarity: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(document.querySelector('.flow-box[aria-current="step"] .flow-label').textContent).toBe("Lengths");
    await user.keyboard("{ArrowLeft}");
    expect(document.querySelector('.flow-box[aria-current="step"] .flow-label').textContent).toBe("Dot product");
  });
});

describe("Intuition figure: 3D pilot after the 2D figure", () => {
  const { cat, dog, car } = D.pets;
  // Plain Math, no core: the cosine and the angle in degrees (rounded to 2 dp, as the table prints it).
  const dotPM = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
  const cosPM = (a, b) => dotPM(a, b) / (Math.sqrt(dotPM(a, a)) * Math.sqrt(dotPM(b, b)));
  const degPM = (a, b) => Math.round(((Math.acos(Math.max(-1, Math.min(1, cosPM(a, b)))) * 180) / Math.PI) * 100) / 100;

  // The flat table only mounts when there is no WebGL, and webglOk caches its probe per module: a fresh import probes again.
  async function renderWithoutWebGL() {
    getContext.mockReturnValue(null);
    vi.resetModules();
    const { default: Fresh } = await import("./u2-5-1-intuition.jsx");
    return render(<Fresh values={values} />);
  }

  it("the 3D group sits after .u251, outside it, and holds the named stage that takes focus", () => {
    const { container } = render(<Intuition251 values={values} />);
    const wrap = container.querySelector(".u251-3d");
    expect(wrap).not.toBeNull();
    expect(container.querySelector(".u251 + .u251-3d")).toBe(wrap);
    expect(wrap.closest(".u251")).toBeNull();
    const root = screen.getByRole("group", { name: "Cat, dog and car in 3-number space" });
    expect(wrap.contains(root)).toBe(true);
    expect(root.querySelector(".gfx-cap").tagName).toBe("P");
    expect(screen.getByRole("group", { name: "Cat, dog and car in 3-number space, 3D view" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByText("Turn the space to see which arrows point the same way.")).toBeInTheDocument();
  });

  it("the 3D words print the cosines and angles of cat with dog and car, from plain Math", () => {
    render(<Intuition251 values={values} />);
    const expected = `The cosine of cat and dog is ${cosPM(cat, dog).toFixed(4)}, an angle of ${degPM(cat, dog)} degrees. The cosine of cat and car is ${cosPM(cat, car).toFixed(4)}, an angle of ${degPM(cat, car)} degrees.`;
    expect(document.querySelector(".gfx-describe").textContent).toBe(expected);
    expect(values.f.cd.cos).toBe(cosPM(cat, dog).toFixed(4));
    expect(values.cd.angle2).toBe(degPM(cat, dog));
    expect(values.f.cc.cos).toBe(cosPM(cat, car).toFixed(4));
    expect(values.cc.angle2).toBe(degPM(cat, car));
  });

  it("the flat table numbers equal the values and plain Math, row by row", async () => {
    const { container } = await renderWithoutWebGL();
    expect(threeDRows(container)).toEqual([
      ["cat", "[0.4, 0.2, 0.8]", cosPM(cat, cat).toFixed(4), `${degPM(cat, cat)} degrees`],
      ["dog", "[0.5, 0.1, 0.7]", cosPM(cat, dog).toFixed(4), `${degPM(cat, dog)} degrees`],
      ["car", "[-0.7, 0.8, -0.2]", cosPM(cat, car).toFixed(4), `${degPM(cat, car)} degrees`],
    ]);
  });

  it("jsdom without WebGL renders the table: a note says so, the flat table is in place, and no scene or controls mount", async () => {
    const { container } = await renderWithoutWebGL();
    expect(screen.getByRole("note")).toHaveTextContent("The 3D view is not available here. A flat picture of the same values is shown.");
    expect(screen.getByRole("table", { name: "Cat, dog and car as 3-number vectors" })).toBeInTheDocument();
    expect(container.querySelector('[data-testid="scene-canvas"]')).toBeNull();
    expect(screen.queryByRole("button", { name: "Turn left" })).toBeNull();
  });

  it("the first polite region is still the 2D one (the only one with aria-atomic); the 3D status region comes after it", () => {
    const { container } = render(<Intuition251 values={values} />);
    const polite = [...document.querySelectorAll('[aria-live="polite"]')];
    expect(polite).toHaveLength(2);
    expect(polite[0].closest(".u251")).toBe(container.querySelector(".u251"));
    expect(polite[1].closest(".u251-3d")).not.toBeNull();
    expect(document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')).toHaveLength(1);
    expect(liveText()).toMatch(/^Angle 45 degrees, stretch 1 times\. B is \[4\.0000, 4\.0000\]\./);
  });

  it(".u251 keeps its group name and its readings caption, and the 3D view is not inside it", () => {
    const { container } = render(<Intuition251 values={values} />);
    const group = screen.getByRole("group", { name: "Angle and cosine of two vectors" });
    expect(group).toBe(container.querySelector(".u251"));
    expect(group.querySelector(".u251-table caption").textContent).toBe("Live readings for A and B");
    expect(group.contains(container.querySelector(".u251-3d"))).toBe(false);
  });
});

describe("Intuition figure: the 3D pilot's legend, axes and what the scene is given", () => {
  const { cat, dog, car } = D.pets;
  const sceneProps = async () => {
    await waitFor(() => expect(three.calls.length).toBeGreaterThan(0));
    return three.calls.at(-1);
  };

  it("the legend prints each vector's numbers, and the axes name entries 1, 2 and 3", () => {
    render(<Intuition251 values={values} />);
    const list = screen.getByRole("list", { name: "Cat, dog and car in 3-number space, values" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items[0]).toHaveTextContent("cat[0.4, 0.2, 0.8]");
    expect(items[1]).toHaveTextContent("dog[0.5, 0.1, 0.7]");
    expect(items[2]).toHaveTextContent("car[-0.7, 0.8, -0.2]");
    expect(items[3]).toHaveTextContent("Axesx axis entry 1, y axis entry 2, z axis entry 3");
  });

  it("the scene gets the three vectors in order, with their labels and colour tokens; dog and car keep their own colours", async () => {
    render(<Intuition251 values={values} />);
    const props = await sceneProps();
    expect(props.scene.vectors).toEqual([
      { to: cat, colour: "--accent", label: "cat" },
      { to: dog, colour: "--ink", label: "dog" },
      { to: car, colour: "--ink-muted", label: "car" },
    ]);
    expect(props.colours["--accent"]).toBe("#3b7bd9");
    expect(props.colours["--ink"]).toBe("#1a1a1a");
    expect(props.colours["--ink-muted"]).toBe("#555555");
  });

  it("the scene gets axes named entry 1, 2 and 3, the extent that fits the largest entry, no points, and the default view", async () => {
    render(<Intuition251 values={values} />);
    const props = await sceneProps();
    expect(props.scene.axes).toEqual({ x: "entry 1", y: "entry 2", z: "entry 3" });
    expect(props.scene.extent).toBe(Math.ceil(Math.max(...[cat, dog, car].flat().map(Math.abs))));
    expect(props.scene.extent).toBe(1);
    expect(props.scene.points).toEqual([]);
    expect(props.view).toEqual({ yaw: 30, pitch: 20 });
    expect(props.camera).toBe("persp");
  });

  it("the flat picture's cat row is angle 0 and cosine 1.0000, the cat with itself", async () => {
    getContext.mockReturnValue(null);
    vi.resetModules();
    const { default: Fresh } = await import("./u2-5-1-intuition.jsx");
    render(<Fresh values={values} />);
    const catRow = threeDRows(document).find((r) => r[0] === "cat");
    expect(catRow).toEqual(["cat", "[0.4, 0.2, 0.8]", "1.0000", "0 degrees"]);
  });
});

pointerAnnounceSuite(() => render(<Intuition251 values={values} />));
emptyDraftSuite(() => render(<Intuition251 values={values} />));
