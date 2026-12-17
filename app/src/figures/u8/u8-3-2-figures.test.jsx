// 8.3.2 figures via real components: Intuition (threshold, base rate, two OutcomeTables, bars), See (4-stage flow, panels, SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u8/text/u8-3-2.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u8-3-2.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import Intuition832 from "./u8-3-2-intuition.jsx";
import See832 from "./u8-3-2-see.jsx";

const { values } = bind(subject);
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const vals = () => [...document.querySelectorAll(".vbars-visual .vbars-val")].map((el) => el.textContent);
const range = (name) => screen.getByRole("slider", { name: new RegExp(`^${name}`) });
const tables = () => [...document.querySelectorAll(".otable")];
const captions = () => tables().map((el) => el.querySelector("caption")?.textContent);

describe("Intuition: threshold over two groups, and base rate", () => {
  it("is a labelled group with two sliders, two outcome tables and no image", () => {
    const { container } = render(<Intuition832 values={values} />);
    expect(screen.getByRole("group", { name: /^Two groups scored at one threshold/ })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(screen.getAllByRole("slider")).toHaveLength(2);
    expect(range("Decision threshold")).toHaveValue("0.5");
    expect(range("Base rate of group B")).toHaveValue("0.6");
    expect(tables()).toHaveLength(2);
  });

  it("starts on the worked cut: A at 5, 2, 1, 2 and B at 2, 2, 2, 4, each table captioned with its own shading", () => {
    render(<Intuition832 values={values} />);
    const flat = (el) => [...el.querySelectorAll(".otable-name, .otable-count")].map((c) => c.textContent).join(" ");
    expect(flat(tables()[0])).toBe("TP 5 FN 1 FP 2 TN 2");
    expect(flat(tables()[1])).toBe("TP 2 FN 2 FP 2 TN 4");
    expect(captions()).toEqual(["Group A at threshold 0.50, shading scaled within this table", "Group B at threshold 0.50, shading scaled within this table"]);
  });

  it("prints the rates, gaps and verdicts at the start: selection 0.7 and 0.4, gap +0.3, outside 0.05", () => {
    render(<Intuition832 values={values} />);
    expect(vals()).toEqual([
      "0.7", "0.4", "+0.3, outside 0.05",
      "0.8333", "0.5", "+0.3333, outside 0.05",
      "0.5", "0.3333", "+0.1667, outside 0.05",
      "0.7143", "0.5", "+0.2143, outside 0.05",
      "0.0857", "0.3", "A minus B −0.2143",
    ]);
    expect(screen.getByText(/Equalised odds gap, the larger of the two rate gaps: 0.3333, outside 0.05\./)).toBeInTheDocument();
    expect(screen.getByText(/Four-fifths ratio, lower selection rate over higher: 0.5714, fails against 0.8\./)).toBeInTheDocument();
  });

  it("says the scores are illustrative and labels the base slider illustrative", () => {
    render(<Intuition832 values={values} />);
    expect(screen.getByText(/^Illustrative scores\./)).toBeInTheDocument();
    expect(screen.getByText("Base rate of group B (illustrative)")).toBeInTheDocument();
  });

  it("each control has its own live line, and the groups are plain groups, not landmarks", () => {
    const { container } = render(<Intuition832 values={values} />);
    expect(lives()).toEqual([
      "Threshold 0.5. Selection rates 0.7 and 0.4, gap 0.3. True positive rates 0.8333 and 0.5, gap 0.3333.",
      "Group B base rate 0.6: forced false positive rates 0.0857 and 0.3.",
    ]);
    expect(document.querySelectorAll('[aria-live="polite"]')).toHaveLength(2);
    expect(container.querySelectorAll("section")).toHaveLength(0);
    expect(screen.getByRole("group", { name: "Threshold over two groups" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Base rate of group B" })).toBeInTheDocument();
  });

  it("the people count in the note comes from the tables", () => {
    render(<Intuition832 values={values} />);
    expect(screen.getByText(/^Ten people in each group/)).toBeInTheDocument();
  });

  it("a high threshold shrinks both tables' yes columns: at 0.9, A is 2, 0, 4, 4 and B is 1, 0, 3, 6", () => {
    render(<Intuition832 values={values} />);
    fireEvent.change(range("Decision threshold"), { target: { value: "0.9" } });
    const flat = (el) => [...el.querySelectorAll(".otable-name, .otable-count")].map((c) => c.textContent).join(" ");
    expect(flat(tables()[0])).toBe("TP 2 FN 4 FP 0 TN 4");
    expect(flat(tables()[1])).toBe("TP 1 FN 3 FP 0 TN 6");
    expect(captions()[0]).toContain("threshold 0.90");
    // selection 0.2 and 0.1, TPR 0.3333 and 0.25, FPR 0 and 0, precision 1 and 1
    expect(vals().slice(0, 12)).toEqual([
      "0.2", "0.1", "+0.1, outside 0.05",
      "0.3333", "0.25", "+0.0833, outside 0.05",
      "0", "0", "0, within 0.05",
      "1", "1", "0, within 0.05",
    ]);
    expect(lives()[0]).toContain("Threshold 0.9. Selection rates 0.2 and 0.1");
  });

  it("a low threshold: at 0.1 nearly everyone is a yes, and nothing prints NaN", () => {
    render(<Intuition832 values={values} />);
    fireEvent.change(range("Decision threshold"), { target: { value: "0.1" } });
    // A: every score is 0.14 or more, so ten yes. B: 0.08 is below 0.1, so nine yes.
    expect(vals()[0]).toBe("1");
    expect(vals()[1]).toBe("0.9");
    expect(document.body.textContent).not.toMatch(/NaN|undefined|Infinity/);
  });

  it("moving the base rate of group B moves the forced rate and the gap, and group A stays at 0.3", () => {
    render(<Intuition832 values={values} />);
    fireEvent.change(range("Base rate of group B"), { target: { value: "0.3" } });
    expect(vals().slice(-3)).toEqual(["0.0857", "0.0857", "A minus B 0"]);
    fireEvent.change(range("Base rate of group B"), { target: { value: "0.8" } });
    expect(vals().slice(-3)).toEqual(["0.0857", "0.8", "A minus B −0.7143"]);
    expect(lives()[1]).toContain("Group B base rate 0.8: forced false positive rates 0.0857 and 0.8");
  });

  it("the gap shows a plus sign only when positive", () => {
    render(<Intuition832 values={values} />);
    fireEvent.change(range("Base rate of group B"), { target: { value: "0.2" } });
    expect(vals().at(-1)).toBe("A minus B +0.0357");
  });

  it("Shift with an arrow moves the threshold by a big step and announces it", async () => {
    const user = userEvent.setup();
    render(<Intuition832 values={values} />);
    range("Decision threshold").focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(range("Decision threshold")).toHaveValue("0.7");
    expect(lives()[0]).toContain("Threshold 0.7.");
  });

  it("every rate bar keeps one scale from 0 to 1, so a bar's length follows its rate", () => {
    render(<Intuition832 values={values} />);
    const scale = (i) => Number(/scaleX\(([^)]+)\)/.exec(document.querySelectorAll(".vbars-visual .vbars-fill")[i].getAttribute("style"))[1]);
    expect(scale(0)).toBeCloseTo(0.7, 12);
    expect(scale(1)).toBeCloseTo(0.4, 12);
    expect(scale(2)).toBeCloseTo(5 / 6, 12);
  });

  it("the figure prints only real numbers at every threshold and base rate, and its names are plain", () => {
    const { container } = render(<Intuition832 values={values} />);
    const check = (where) => {
      expect(numberProblems(container), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(/\{\{|\}\}|undefined|NaN|Infinity/);
      for (const l of lives()) expect(l, where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    for (const cut of ["0.1", "0.3", "0.55", "0.9"]) {
      for (const base of ["0.1", "0.45", "0.8"]) {
        fireEvent.change(range("Decision threshold"), { target: { value: cut } });
        fireEvent.change(range("Base rate of group B"), { target: { value: base } });
        check(`cut ${cut} base ${base}`);
      }
    }
  });

  it("the number boxes are named after their sliders", () => {
    render(<Intuition832 values={values} />);
    expect(screen.getByRole("spinbutton", { name: "Threshold as a number" })).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "Base rate of group B as a number" })).toBeInTheDocument();
  });

  it("no concept colour and no colour literal in the figure sources (R-U8-6)", () => {
    for (const f of ["u8-3-2-intuition.jsx", "u8-3-2-intuition.css", "u8-3-2-see.jsx", "outcome-table.jsx", "outcome-table.css"]) {
      const src = readFileSync(join(process.cwd(), "app/src/figures/u8", f), "utf8");
      expect(src, f).not.toMatch(/--c-(?:q|k|v|w)\b|--gate|#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/);
    }
  });
});

describe("See figure: four stages", () => {
  const STAGES = ["Two confusion tables", "Group rates", "Gaps A minus B", "Check tolerance"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
  const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
  const panelOn = () => [...document.querySelectorAll(".u832-panel")].findIndex((p) => p.hasAttribute("data-on"));
  const panel = (i) => document.querySelectorAll(".u832-panel")[i];

  it("draws the four stages in order under the flow's accessible name", () => {
    render(<See832 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: /Fairness criteria from two confusion tables/ })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
  });

  it("each step marks its own box current and lights the arrow into it", () => {
    const { rerender } = render(<See832 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See832 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([STAGES[step]]);
      expect(activeEdges(), `step ${step} arrows`).toBe(step === 0 ? 0 : 1);
    }
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See832 step={0} values={values} animate={false} />);
    expect(subs()[0]).toBe("100 and 100 people");
    expect(subs()[3]).toBe("compare each gap");
    rerender(<See832 step={1} values={values} animate={false} />);
    expect(subs()[1]).toBe("selection 0.4, 0.16");
    rerender(<See832 step={2} values={values} animate={false} />);
    expect(subs()[2]).toBe("DP 0.24, EO 0.2");
    rerender(<See832 step={3} values={values} animate={false} />);
    expect(subs()[3]).toBe("1 of 5 criteria pass");
  });

  it("one panel per step, so the panel in view follows the step, and the others are aria-hidden", () => {
    const { rerender } = render(<See832 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See832 step={step} values={values} animate={false} />);
      expect(panelOn(), `step ${step}`).toBe(step);
      const hidden = [...document.querySelectorAll(".u832-panel")].map((p) => p.getAttribute("aria-hidden"));
      expect(hidden, `step ${step}`).toEqual([0, 1, 2, 3].map((i) => (i === step ? null : "true")));
    }
  });

  it("the tables panel shows both worked tables, each with its own shading note", () => {
    render(<See832 step={0} values={values} animate={false} />);
    expect(panel(0).querySelectorAll(".otable")).toHaveLength(2);
    const flat = (el) => [...el.querySelectorAll(".otable-name, .otable-count")].map((c) => c.textContent).join(" ");
    expect(flat(panel(0).querySelectorAll(".otable")[0])).toBe("TP 30 FN 20 FP 10 TN 40");
    expect(flat(panel(0).querySelectorAll(".otable")[1])).toBe("TP 12 FN 18 FP 4 TN 66");
    expect(panel(0).textContent).toContain("shading scaled within this table");
  });

  it("the rates panel prints the four rates for both groups", () => {
    render(<See832 step={1} values={values} animate={false} />);
    const rows = [...panel(1).querySelectorAll("tbody tr")].map((r) => [...r.children].map((c) => c.textContent));
    expect(rows).toEqual([
      ["Selection rate", "0.4", "0.16"],
      ["True positive rate", "0.6", "0.4"],
      ["False positive rate", "0.2", "0.0571"],
      ["Precision", "0.75", "0.75"],
    ]);
  });

  it("the gaps panel prints each gap, A minus B", () => {
    render(<See832 step={2} values={values} animate={false} />);
    const v = [...panel(2).querySelectorAll(".vbars-visual .vbars-val")].map((e) => e.textContent);
    expect(v).toEqual(["+0.24", "+0.2", "+0.1429", "+0.2", "0"]);
  });

  it("the check panel says which criteria pass, in words and not by colour", () => {
    render(<See832 step={3} values={values} animate={false} />);
    const rows = [...panel(3).querySelectorAll("tbody tr")].map((r) => [...r.children].map((c) => c.textContent));
    expect(rows).toEqual([
      ["Demographic parity", "0.24", "within 0.05", "Fails"],
      ["Equal opportunity", "0.2", "within 0.05", "Fails"],
      ["Equalised odds", "0.2", "within 0.05", "Fails"],
      ["Predictive parity", "0", "within 0.05", "Passes"],
      ["Four-fifths ratio", "0.4", "at least 0.8", "Fails"],
    ]);
  });

  it("a box with values opens its dialog: Gaps shows the subtractions, Check shows the verdicts", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { rerender } = render(<See832 step={2} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Gaps A minus B\b/ }));
    const dialog = screen.getByRole("dialog", { name: "Gaps A minus B" });
    expect(dialog.textContent).toContain("Demographic parity: 0.4 - 0.16 = 0.24");
    expect(dialog.textContent).toContain("False positive rate: 0.2 - 0.0571 = 0.1429");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(<See832 step={3} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Check tolerance\b/ }));
    const d2 = screen.getByRole("dialog", { name: "Check tolerance" });
    expect(d2.textContent).toContain("Predictive parity 0: passes");
    expect(d2.textContent).toContain("Four-fifths ratio 0.4: fails");
    expect(d2.textContent).toContain("Tolerance: 0.05");
  });

  it("SeeIt walks four captions, each filled, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See832} values={values} label="Fairness criteria: step by step" />);
    const caps = [];
    for (let i = 0; i < 4; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 4`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      caps.push(document.querySelector(".seeit-caption").textContent);
      if (i < 3) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of caps) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(caps[0]).toContain("group A has TP 30, FP 10, FN 20, TN 40");
    expect(caps[3]).toContain("passing, predictive parity");
  });

  it("Play is idle on load: step 1 of 4, Play offered, Pause not shown", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See832} values={values} label="Fairness criteria: idle on load" />);
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("the panels keep one height: all four share a single grid cell", () => {
    render(<See832 step={0} values={values} animate={false} />);
    const cells = [...document.querySelectorAll(".u832-panel")];
    expect(cells).toHaveLength(4);
    expect(new Set(cells.map((c) => c.parentElement)).size).toBe(1);
  });

  it("numberProblems is clean at every step, and no box or group name speaks maths", () => {
    const { container, rerender } = render(<See832 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See832 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(/\{\{|\}\}|undefined|NaN|Infinity/);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });

  it("a step past the last clamps to the last stage", () => {
    render(<See832 step={9} values={values} animate={false} />);
    expect(current()).toEqual([STAGES[3]]);
    expect(panelOn()).toBe(3);
  });
});

describe("figure text: no slide, exam or placeholder words", () => {
  it("the Intuition and See figures print no slide, exam, placeholder or missing-value text", () => {
    const intuition = render(<Intuition832 values={values} />);
    for (const re of [SLIDE_REF, EXAM_REF, BLANK_TEXT]) expect(plainText(intuition.container)).not.toMatch(re);
    intuition.unmount();
    const see = render(<See832 step={3} values={values} animate={false} />);
    for (const re of [SLIDE_REF, EXAM_REF]) expect(plainText(see.container)).not.toMatch(re);
    expect(plainText(see.container)).not.toMatch(/\{\{|\}\}|undefined|NaN/);
  });
});

pointerAnnounceSuite(() => render(<Intuition832 values={values} />), { every: true });
emptyDraftSuite(() => render(<Intuition832 values={values} />));
