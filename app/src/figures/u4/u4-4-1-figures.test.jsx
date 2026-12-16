// 4.4.1 figures through their real components: Intuition (sub-layer strength slider, number box, Add & Norm table, live summary) and See (five-stage Flow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { decoderLayer, encoderLayer } from "../../../../js/core/attention.js";
import { fmt } from "../../../../js/ui/format.js";
import { subject } from "../../../../js/units/u4/text/u4-4-1.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { BLANK_TEXT, PLAIN_NAME, notReal, plainText } from "../../test/figure-numbers.js";
import { bind } from "../../subjects/u4-4-1.js";
import Intuition441 from "./u4-4-1-intuition.jsx";
import See441 from "./u4-4-1-see.jsx";

const { values } = bind(subject);
const NUM = /^-?\d+(\.\d+)?$/;

// Printed form of a number as the figure shows it: integers plain, others to 4 dp. Reference, not the app's helper.
const show = (n) => (Number.isInteger(n) ? String(n) : fmt(n));
const avg = (a) => a.reduce((t, x) => t + x, 0) / a.length;
const listOf = (a) => `[${a.map(show).join(", ")}]`;
// Grid cells of a row, as the figure prints them (integers plain, others 4 dp).
const listOfCells = (a) => a.map(show);

// Hand reference for the strength slider: sum = x + k * sub, then layer norm (eps 1e-5).
const norm = (row) => {
  const m = avg(row);
  const v = avg(row.map((x) => (x - m) ** 2));
  return row.map((x) => (x - m) / Math.sqrt(v + 1e-5));
};

const slider = () => screen.getByRole("slider", { name: "Sub-layer strength" });
const number = () => screen.getByRole("spinbutton", { name: "Sub-layer strength as a number" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const table = (c) => c.querySelector("table.u441-table");
// Body rows of the table: [number, input, scaled, sum, after norm] as printed.
const bodyRows = (c) => within(table(c)).getAllByRole("row").slice(1).map((tr) => [...tr.querySelectorAll("th,td")].map((cell) => cell.textContent));
const statLines = (c) => [...c.querySelectorAll("p.u441-stat")].map((p) => p.textContent);
const printedNumbers = (c) => [...c.querySelectorAll("td span.u441-val, td.u441-n, p.u441-stat .u441-num-out")].map((el) => el.textContent);

describe("Intuition figure: sub-layer strength slider and number box", () => {
  it("the slider is named Sub-layer strength, runs 0 to 4, and starts at 1; the number box has its own name", () => {
    render(<Intuition441 values={values} />);
    expect(slider()).toHaveAttribute("type", "range");
    expect(slider()).toHaveAttribute("min", "0");
    expect(slider()).toHaveAttribute("max", "4");
    expect(slider()).toHaveValue("1");
    expect(number()).toHaveValue(1);
  });

  it("the group is labelled Add and Norm on one token and carries no SLIDE or EXAM wording", () => {
    const { container } = render(<Intuition441 values={values} />);
    expect(screen.getByRole("group", { name: "Add and Norm on one token" })).toBeInTheDocument();
    expect(container.textContent).not.toMatch(SLIDE_REF);
    expect(container.textContent).not.toMatch(EXAM_REF);
  });

  it("initial table at strength 1 matches the hand values: sum [2,4,4,2], normalised [-1,1,1,-1]", () => {
    const { container } = render(<Intuition441 values={values} />);
    expect(bodyRows(container)).toEqual([
      ["1", "1", "1", "2", "-1.0000"],
      ["2", "2", "2", "4", "1.0000"],
      ["3", "3", "1", "4", "1.0000"],
      ["4", "2", "0", "2", "-1.0000"],
    ]);
    const headers = within(table(container)).getAllByRole("columnheader").map((th) => th.textContent);
    expect(headers).toEqual(["Number", "Input", "Sub-layer output × 1", "Sum", "After Norm"]);
  });

  it("the stat lines at strength 1: sum mean 3.0000 variance 1.0000; after norm mean 0.0000 variance 1.0000", () => {
    const { container } = render(<Intuition441 values={values} />);
    const [sum, after] = statLines(container);
    expect(sum).toBe("Sum: mean 3.0000, variance 1.0000");
    expect(after).toBe("After Norm: mean 0.0000, variance 1.0000");
  });

  it("initial live summary speaks the sum and the normalised row at strength 1", () => {
    const { container } = render(<Intuition441 values={values} />);
    expect(liveText()).toMatch(/^Sub-layer strength 1\. Sum \[2, 4, 4, 2\], mean 3\.0000, variance 1\.0000\. After Norm \[-1\.0000, 1\.0000, 1\.0000, -1\.0000\], mean /);
    expect(container.querySelector(".u441-hint").textContent).toContain("Strength 1 is the worked example.");
  });

  it("table has real th scope headers and no empty cell; the scroll region is not a tab stop while it fits", () => {
    const { container } = render(<Intuition441 values={values} />);
    expect(table(container).querySelectorAll('th[scope="col"]')).toHaveLength(5);
    expect(table(container).querySelectorAll('th[scope="row"]')).toHaveLength(4);
    for (const td of table(container).querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
    const scroller = container.querySelector(".u441-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("Shift with an arrow key moves the strength by 2 and clamps at 0 and 4 (keyboard on the slider)", async () => {
    const user = userEvent.setup();
    render(<Intuition441 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("3");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("4");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("4");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("0");
    expect(number()).toHaveValue(0);
  });

  it("Shift with an arrow key also works from the number box", async () => {
    const user = userEvent.setup();
    render(<Intuition441 values={values} />);
    number().focus();
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(number()).toHaveValue(0);
    expect(slider()).toHaveValue("0");
  });

  it("strength 3 by typing: sub-layer × 3 is [3,6,3,0], sum [4,8,6,2], normalised [-0.4472,1.3416,0.4472,-1.3416]", () => {
    const { container } = render(<Intuition441 values={values} />);
    fireEvent.change(number(), { target: { value: "3" } });
    expect(slider()).toHaveValue("3");
    expect(bodyRows(container)).toEqual([
      ["1", "1", "3", "4", "-0.4472"],
      ["2", "2", "6", "8", "1.3416"],
      ["3", "3", "3", "6", "0.4472"],
      ["4", "2", "0", "2", "-1.3416"],
    ]);
    expect(statLines(container)[0]).toBe("Sum: mean 5.0000, variance 5.0000");
    expect(statLines(container)[1]).toMatch(/variance 1\.0000$/);
    expect(liveText()).toContain("Sub-layer strength 3. Sum [4, 8, 6, 2], mean 5.0000, variance 5.0000.");
    expect(liveText()).toContain("After Norm [-0.4472, 1.3416, 0.4472, -1.3416]");
  });

  it("the table headers follow the strength: Sub-layer output × 3 after typing 3", () => {
    const { container } = render(<Intuition441 values={values} />);
    fireEvent.change(slider(), { target: { value: "3" } });
    const headers = within(table(container)).getAllByRole("columnheader").map((th) => th.textContent);
    expect(headers[2]).toBe("Sub-layer output × 3");
  });

  it("every printed number is a real number string at strength 0 to 4, and the reference table agrees", () => {
    const { container } = render(<Intuition441 values={values} />);
    const x = values.lnX;
    const sub = values.lnSub;
    for (let k = 0; k <= 4; k += 1) {
      fireEvent.change(slider(), { target: { value: String(k) } });
      const z = x.map((v, i) => v + k * sub[i]);
      const out = norm(z);
      const rows = bodyRows(container);
      expect(rows.map((r) => r[3]), `sum at ${k}`).toEqual(z.map(show));
      // The normalised column is always 4 dp, an exact 0 included.
      rows.forEach((r, i) => {
        expect(r[4], `norm at ${k}, row ${i + 1}`).toMatch(/^-?\d+\.\d{4}$/);
        expect(Number(r[4]), `norm at ${k}, row ${i + 1}`).toBeCloseTo(out[i], 4);
      });
      for (const t of statLines(container)) expect(t.match(/-?\d+(\.\d+)?/g).every((n) => /^-?\d+\.\d{4}$/.test(n)), `stats at ${k}`).toBe(true);
      for (const t of printedNumbers(container)) {
        expect(t, `k=${k}`).toMatch(NUM);
      }
      expect(liveText(), `k=${k}`).not.toMatch(/—|NaN|undefined|Infinity/);
      expect(container.textContent, `k=${k}`).not.toMatch(/—|NaN|undefined|∞/);
    }
  });

  it("every control changes at least one printed value: the slider, the number box and Shift+Arrow", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition441 values={values} />);
    const before = container.textContent;
    fireEvent.change(slider(), { target: { value: "2" } });
    expect(container.textContent).not.toBe(before);
    fireEvent.change(number(), { target: { value: "0" } });
    expect(bodyRows(container)[0][2]).toBe("0");
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(bodyRows(container)[0][2]).toBe("2");
  });

  it("a value outside 0 to 4 shows an alert, keeps the last good value, and blur restores the box", () => {
    const { container } = render(<Intuition441 values={values} />);
    fireEvent.change(number(), { target: { value: "5" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a whole number from 0 to 4. The figure keeps the last good value.");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/whole number from 0 to 4/);
    expect(slider()).toHaveValue("1");
    expect(bodyRows(container)[0][3]).toBe("2");

    fireEvent.blur(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).toHaveValue(1);
  });

  it("a fraction, a negative number and a letter-free bad entry are invalid; the last good value stays", () => {
    render(<Intuition441 values={values} />);
    fireEvent.change(number(), { target: { value: "1.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 0 to 4");
    fireEvent.change(number(), { target: { value: "-1" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 0 to 4");
    expect(slider()).toHaveValue("1");
  });

  it("an emptied number box shows no alert (blank is not an error while typing)", async () => {
    const user = userEvent.setup();
    render(<Intuition441 values={values} />);
    await user.clear(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid");
    expect(slider()).toHaveValue("1");
  });

  it("during a pointer drag the live summary waits for pointer release", () => {
    render(<Intuition441 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "3" } });
    expect(number()).toHaveValue(3);
    expect(liveText()).toContain("Sub-layer strength 1.");
    fireEvent.pointerUp(slider());
    expect(liveText()).toContain("Sub-layer strength 3.");
  });

  it("focus on the number box, then a pointer drag of the slider: the live region stays silent until pointer release", () => {
    render(<Intuition441 values={values} />);
    number().focus();
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "4" } });
    expect(liveText()).toContain("Sub-layer strength 1.");
    fireEvent.pointerUp(slider());
    expect(liveText()).toContain("Sub-layer strength 4.");
  });

  it("pointer cancel and a window blur release a drag and speak the last value; a slider blur alone does not", () => {
    render(<Intuition441 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "2" } });
    fireEvent.pointerCancel(slider());
    expect(liveText()).toContain("Sub-layer strength 2.");
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "3" } });
    fireEvent.blur(slider());
    expect(liveText()).toContain("Sub-layer strength 2.");
    fireEvent.blur(window);
    expect(liveText()).toContain("Sub-layer strength 3.");
  });
});

describe("See figure: encoder layer then decoder layer, with skip edges and head lanes", () => {
  const ENC = ["Token row", "Self-attention, head 1", "Self-attention, head 2", "Concat + output matrix", "Add & Norm 1", "Widen + ReLU", "Narrow", "Add & Norm 2"];
  const DEC = ["Target token", "Masked self-attention", "Add & Norm 1", "Cross-attention", "Add & Norm 2", "Widen + ReLU", "Narrow", "Add & Norm 3", "Encoder output"];

  // Reference: the core runs the toy encoder and decoder on the same inputs, row 0 as the figure does.
  const toy = subject.data.examples.toy;
  const enc = encoderLayer(toy.X, toy.enc);
  const dec = decoderLayer(toy.Y, enc.output, toy.dec);
  const x0 = toy.X[0];
  const attn = enc.mh.output[0];
  const sum1 = x0.map((v, i) => v + attn[i]);
  const an1 = enc.an1[0];
  const ffnOut = enc.ffn.output[0];
  const sum2 = an1.map((v, i) => v + ffnOut[i]);
  const y0 = toy.Y[0];
  const dSum1 = y0.map((v, i) => v + dec.msa.output[0][i]);

  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const box = (name) => [...document.querySelectorAll(".flow-box")].find((b) => b.querySelector(".flow-label").textContent === name);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const cells = (name) => [...box(name).querySelectorAll(".flow-cell")].map((c) => c.textContent);
  const subOf = (name) => box(name).querySelector(".flow-sub").textContent;
  const litEdges = () => [...document.querySelectorAll(".flow-edge[data-active]")];
  const edgeWords = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
  const nodeXY = (name) => {
    const n = [...document.querySelectorAll(".react-flow__node")].find((el) => el.querySelector(".flow-label")?.textContent === name);
    const m = /translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/.exec(n.style.transform);
    return { x: Number(m[1]), y: Number(m[2]) };
  };

  it("encoder canvas: a group named for the layer, eight boxes in order, and the repeat badge", () => {
    render(<See441 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Encoder layer: one source token, with skip connections" })).toBeInTheDocument();
    expect(labels()).toEqual(ENC);
    expect(document.querySelector(".flow-group-badge").textContent).toBe("× N layers");
    expect(edgeWords().some((t) => t.startsWith("× N layers: Self-attention, head 1"))).toBe(true);
  });

  it("the two heads are parallel lanes: same column, one above the other, both feeding Concat on the right", () => {
    render(<See441 step={0} values={values} animate={false} />);
    const h1 = nodeXY("Self-attention, head 1");
    const h2 = nodeXY("Self-attention, head 2");
    expect(h1.x).toBe(h2.x);
    expect(h2.y).toBeGreaterThan(h1.y);
    expect(nodeXY("Token row").x).toBeLessThan(h1.x);
    expect(nodeXY("Concat + output matrix").x).toBeGreaterThan(h1.x);
    const words = edgeWords();
    expect(words).toContain("Self-attention, head 1 to Concat + output matrix: z: 1×2");
    expect(words).toContain("Self-attention, head 2 to Concat + output matrix: z: 1×2");
    expect(words).toContain("Token row to Self-attention, head 1: x: 1×4");
    expect(words).toContain("Token row to Self-attention, head 2: x: 1×4");
  });

  it("two skip edges are drawn and named: around self-attention and around the feed-forward network", () => {
    const { container } = render(<See441 step={0} values={values} animate={false} />);
    const skips = [...container.querySelectorAll('path.flow-edge[data-route="skip"]')];
    expect(skips).toHaveLength(2);
    const words = edgeWords();
    expect(words).toContain("Token row skips to Add & Norm 1: skip: 1×4");
    expect(words).toContain("Add & Norm 1 skips to Add & Norm 2: skip: 1×4");
  });

  it("at each encoder step the lit boxes are the ones that work now; both heads light together", () => {
    const expected = [
      ["Token row"],
      ["Self-attention, head 1", "Self-attention, head 2"],
      ["Concat + output matrix"],
      ["Add & Norm 1"],
      ["Widen + ReLU"],
      ["Narrow"],
      ["Add & Norm 2"],
    ];
    expected.forEach((names, s) => {
      const { unmount } = render(<See441 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual(names);
      unmount();
    });
  });

  it("the skip edges light only with the Add & Norm they feed, and the other edges with their target", () => {
    const lit = (s) => {
      const { unmount } = render(<See441 step={s} values={values} animate={false} />);
      const n = litEdges().map((e) => e.getAttribute("data-route") ?? "straight");
      unmount();
      return n;
    };
    expect(lit(0)).toEqual([]);
    expect(lit(1)).toEqual(["straight", "straight"]);
    expect(lit(2)).toEqual(["straight", "straight"]);
    expect(lit(3).sort()).toEqual(["skip", "straight"]);
    expect(lit(4)).toEqual(["straight"]);
    expect(lit(5)).toEqual(["straight"]);
    expect(lit(6).sort()).toEqual(["skip", "straight"]);
  });

  it("a box shows its operation until its step, then its live numbers from the core", () => {
    const { unmount } = render(<See441 step={0} values={values} animate={false} />);
    expect(subOf("Concat + output matrix")).toBe("join, then multiply");
    expect(cells("Token row")).toEqual(listOfCells(x0));
    expect(box("Concat + output matrix").querySelector(".flow-cell")).toBeNull();
    unmount();
    render(<See441 step={2} values={values} animate={false} />);
    expect(subOf("Concat + output matrix")).toBe("2 × 2 = 4");
    expect(cells("Concat + output matrix")).toEqual(listOfCells(attn));
    expect(cells("Self-attention, head 1")).toEqual(listOfCells(enc.mh.heads[0].weights[0]));
    expect(cells("Self-attention, head 2")).toEqual(listOfCells(enc.mh.heads[1].weights[0]));
    expect(subOf("Self-attention, head 1")).toBe(`out ${listOf(enc.mh.heads[0].output[0])}`);
  });

  it("the largest attention weight of each head is marked", () => {
    render(<See441 step={1} values={values} animate={false} />);
    for (const [name, h] of [["Self-attention, head 1", 0], ["Self-attention, head 2", 1]]) {
      const w = enc.mh.heads[h].weights[0];
      const marked = [...box(name).querySelectorAll(".flow-cell")].findIndex((c) => c.hasAttribute("data-hi"));
      expect(marked).toBe(w.indexOf(Math.max(...w)));
    }
  });

  it("Add & Norm 1 shows the sum, variance and normalised row; the feed-forward boxes show 8 numbers with zeros, then 4", () => {
    render(<See441 step={6} values={values} animate={false} />);
    const lines = (name) => [...box(name).querySelectorAll(".flow-line")].map((l) => l.textContent);
    expect(lines("Add & Norm 1")).toEqual([`sum ${listOf(sum1)}`, `variance ${show(avg(sum1.map((x) => (x - avg(sum1)) ** 2)))}`, `norm ${listOf(an1)}`]);
    expect(subOf("Add & Norm 1")).toBe(`mean ${show(avg(sum1))}`);
    expect(cells("Widen + ReLU")).toEqual(listOfCells(enc.ffn.hidden[0]));
    expect(cells("Widen + ReLU")).toHaveLength(8);
    expect(subOf("Widen + ReLU")).toBe(`${enc.ffn.hidden[0].filter((h) => h === 0).length} of 8 set to 0`);
    expect(cells("Narrow")).toEqual(listOfCells(ffnOut));
    expect(lines("Add & Norm 2")[0]).toBe(`sum ${listOf(sum2)}`);
    expect(lines("Add & Norm 2")[2]).toBe(`norm ${listOf(enc.output[0])}`);
  });

  it("decoder canvas from step 7: its own group, boxes in order, the K, V arrow from the encoder output, three skip edges", () => {
    const { container } = render(<See441 step={7} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Decoder layer: one target token, with skip connections" })).toBeInTheDocument();
    expect(labels()).toEqual(DEC);
    expect(container.querySelectorAll('path.flow-edge[data-route="skip"]')).toHaveLength(3);
    const words = edgeWords();
    expect(words).toContain("Encoder output to Cross-attention: K, V: 3×4");
    expect(words).toContain("Add & Norm 1 to Cross-attention: Q: 1×4");
    expect(words).toContain("Target token skips to Add & Norm 1: skip: 1×4");
    expect(words).toContain("Add & Norm 1 skips to Add & Norm 2: skip: 1×4");
    expect(words).toContain("Add & Norm 2 skips to Add & Norm 3: skip: 1×4");
    expect(cells("Encoder output")).toEqual(enc.output.flatMap((r) => listOfCells(r)));
    expect(current()).toEqual(["Target token"]);
  });

  it("decoder steps light one box each; cross-attention lights with the encoder output and both of its arrows", () => {
    const names = ["Target token", "Masked self-attention", "Add & Norm 1", "Cross-attention", "Add & Norm 2", "Widen + ReLU", "Narrow", "Add & Norm 3"];
    names.forEach((n, i) => {
      const { unmount } = render(<See441 step={7 + i} values={values} animate={false} />);
      expect(current(), `step ${7 + i}`).toEqual(i === 3 ? ["Cross-attention", "Encoder output"] : [n]);
      unmount();
    });
    render(<See441 step={10} values={values} animate={false} />);
    expect(litEdges()).toHaveLength(2);
  });

  it("the masked self-attention box shows the causal mask at work: the later target token gets weight 0", () => {
    render(<See441 step={8} values={values} animate={false} />);
    const lines = [...box("Masked self-attention").querySelectorAll(".flow-line")].map((l) => l.textContent);
    expect(lines).toEqual([`head 1 weights ${listOf(dec.msa.heads[0].weights[0])}`, `head 2 weights ${listOf(dec.msa.heads[1].weights[0])}`]);
    expect(dec.msa.heads[0].weights[0]).toEqual([1, 0]);
    expect(subOf("Masked self-attention")).toBe("later tokens hidden: 1");
    expect(cells("Masked self-attention")).toEqual(listOfCells(dec.msa.output[0]));
  });

  it("the decoder numbers follow the core decoder row by row", () => {
    render(<See441 step={14} values={values} animate={false} />);
    expect(cells("Cross-attention")).toEqual(listOfCells(dec.cross.output[0]));
    expect(subOf("Add & Norm 1")).toBe(`mean ${show(avg(dSum1))}`);
    expect(cells("Widen + ReLU")).toEqual(listOfCells(dec.ffn.hidden[0]));
    expect(cells("Narrow")).toEqual(listOfCells(dec.ffn.output[0]));
    const last = [...box("Add & Norm 3").querySelectorAll(".flow-line")].map((l) => l.textContent);
    expect(last[2]).toBe(`norm ${listOf(dec.output[0])}`);
  });

  it("mutating the bound input changes what the boxes show", () => {
    const edited = structuredClone(subject);
    edited.data.examples.toy.X[0] = [0, 1, 1, 0];
    const v2 = bind(edited).values;
    const { unmount } = render(<See441 step={6} values={values} animate={false} />);
    const before = [cells("Token row"), cells("Self-attention, head 1"), cells("Narrow")];
    unmount();
    render(<See441 step={6} values={v2} animate={false} />);
    expect(cells("Token row")).toEqual(listOfCells([0, 1, 1, 0]));
    expect(cells("Token row")).not.toEqual(before[0]);
    expect(cells("Self-attention, head 1")).not.toEqual(before[1]);
    expect(cells("Narrow")).not.toEqual(before[2]);
  });

  it("every printed cell and sub is a real number or plain text at all fifteen steps", () => {
    for (let s = 0; s < 15; s += 1) {
      const { container, unmount } = render(<See441 step={s} values={values} animate={false} />);
      const bad = notReal(container, ".flow-cell");
      expect(bad, `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      unmount();
    }
  });

  it("the Self-attention heads' dialog shows the head weights over the 3 tokens and the head output row", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See441 step={1} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Self-attention, head 1/ }));
    const dialog = screen.getByRole("dialog", { name: "Self-attention, head 1" });
    const w1 = enc.mh.heads[0].weights[0];
    expect(dialog.textContent).toContain(`Head 1 weights over the 3 source tokens: [${w1.map((x) => fmt(x)).join(", ")}]`);
    expect(dialog.textContent).toContain(`Head 1 output row: ${listOf(enc.mh.heads[0].output[0])}`);
  });

  it("the Concat dialog shows both head outputs, the joined row and the row after the output matrix", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See441 step={2} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Concat/ }));
    const dialog = screen.getByRole("dialog", { name: "Concat + output matrix" });
    expect(dialog.textContent).toContain(`Joined: ${listOf([...enc.mh.heads[0].output[0], ...enc.mh.heads[1].output[0]])}`);
    expect(dialog.textContent).toContain(`After the output matrix: ${listOf(attn)}`);
  });

  it("the Widen + ReLU dialog shows the row before and after ReLU, and Narrow shows the narrowed row", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See441 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Widen/ }));
    const dialog = screen.getByRole("dialog", { name: "Widen + ReLU" });
    // Reference pre-activation: an1 times W1 plus b1, plain loops.
    const W1 = toy.enc.W1;
    const pre = W1[0].map((_, j) => an1.reduce((t, v, i) => t + v * W1[i][j], 0) + toy.enc.b1[j]);
    expect(pre).toHaveLength(8);
    expect(dialog.textContent).toContain(`= ${listOf(pre)}`);
    expect(dialog.textContent).toContain(`= ${listOf(enc.ffn.hidden[0])}`);
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: /Narrow/ }));
    expect(screen.getByRole("dialog", { name: "Narrow" }).textContent).toContain(`= ${listOf(ffnOut)}`);
  });

  it("the Add & Norm 1 dialog shows the sum with its mean and variance, and the normalised row", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See441 step={3} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Add & Norm 1/ }));
    const dialog = screen.getByRole("dialog", { name: "Add & Norm 1" });
    expect(dialog.textContent).toContain(`Mean ${show(avg(sum1))}, variance ${show(avg(sum1.map((x) => (x - avg(sum1)) ** 2)))}`);
    expect(dialog.textContent).toContain(`Normalise: ${listOf(an1)}`);
  });

  it("opening a box shows a dialog; Escape closes it and returns focus to the box", async () => {
    // jsdom does not load figures.css, where .flow-box re-enables pointer events over xyflow's inherited none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See441 step={0} values={values} animate={false} />);
    const b = screen.getByRole("button", { name: /Token row/ });
    await user.click(b);
    expect(screen.getByRole("dialog", { name: "Token row" }).textContent).toContain("Source token 1 of 3");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(b).toHaveFocus();
  });

  it("SeeIt walks the fifteen captions, filled with the core's numbers, and the lit boxes follow each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See441} values={values} label="Transformer block: step by step" />);
    const captions = [];
    for (let i = 0; i < 15; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 15`)).toBeInTheDocument();
      expect(current().length).toBeGreaterThan(0);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 14) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN|—/);
      expect(c.length).toBeGreaterThan(10);
      expect(c).not.toMatch(SLIDE_REF);
    }
    expect(captions[0]).toBe("One source token enters the layer as the row [1, 0, 1, 0].");
    expect(captions[2]).toContain(`self-attention returns the row ${listOf(attn)} for this token`);
    expect(captions[3]).toContain(`variance ${show(avg(sum1.map((x) => (x - avg(sum1)) ** 2)))}, and normalises it to ${listOf(an1)}`);
    expect(captions[5]).toBe(`The second weights narrow the row back to ${listOf(ffnOut)}.`);
    expect(captions[6]).toContain(`the output row is ${listOf(enc.output[0])}`);
    expect(captions[14]).toContain(`the output row is ${listOf(dec.output[0])}`);
    expect(screen.getByRole("group", { name: /Decoder layer/ })).toBeInTheDocument();
  });

  it("SeeIt: Back and the arrow keys step the figure, and Back is disabled on the first step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See441} values={values} label="Transformer block: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(current()).toEqual(["Concat + output matrix"]);
    await user.keyboard("{ArrowLeft}");
    expect(current()).toEqual(["Self-attention, head 1", "Self-attention, head 2"]);
  });

  it("reduced motion: with animate off no dot moves and the lit state is still marked", () => {
    const { container } = render(<See441 step={3} values={values} animate={false} />);
    expect(container.querySelector(".flow-dot-move")).toBeNull();
    expect(container.querySelectorAll(".flow-dot").length).toBe(2);
  });
});

describe("printed numbers, names and wording", () => {
  it("Intuition: every printed number is real at the start and after every strength set by slider and by number box", () => {
    const { container } = render(<Intuition441 values={values} />);
    const check = (where) => {
      for (const t of printedNumbers(container)) expect(t, where).toMatch(NUM);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      expect(liveText(), where).not.toMatch(BLANK_TEXT);
    };
    check("start");
    for (let k = 0; k <= 4; k += 1) {
      fireEvent.change(slider(), { target: { value: String(k) } });
      check(`slider ${k}`);
      fireEvent.change(number(), { target: { value: String((k + 2) % 5) } });
      check(`number ${(k + 2) % 5}`);
    }
  });

  it("See: every box line, packet label and dialog line is free of blank values at each of the fifteen steps", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    for (let s = 0; s < 15; s += 1) {
      const { container, unmount } = render(<See441 step={s} values={values} animate={false} />);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      await user.click(screen.getAllByRole("button")[s % 8]);
      const dialog = screen.getByRole("dialog");
      expect(plainText(dialog), `dialog ${s}`).not.toMatch(BLANK_TEXT);
      expect(dialog.textContent, `dialog ${s}`).toMatch(/\d/);
      await user.keyboard("{Escape}");
      unmount();
    }
  });

  it("the slider and the number box have plain names, and the table is named by the heading that sits outside the scroller", () => {
    const { container } = render(<Intuition441 values={values} />);
    expect(slider()).toHaveAccessibleName(PLAIN_NAME);
    expect(number()).toHaveAccessibleName(PLAIN_NAME);
    const heading = container.querySelector(".u441-caption");
    expect(heading).toHaveTextContent("One token: the sub-layer output is scaled, added to the input, then normalised");
    expect(container.querySelector(".u441-scroll").contains(heading)).toBe(false);
    expect(table(container)).toHaveAccessibleName(heading.textContent);
    expect(table(container).querySelector("caption")).toBeNull();
  });

  it("the Widen + ReLU dialog and the Add & Norm formula read with explicit operands, never a bare dot", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See441 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Widen/ }));
    const dialog = screen.getByRole("dialog", { name: "Widen + ReLU" });
    const spoken = [...dialog.querySelectorAll("[role='math']")].map((n) => n.getAttribute("aria-label"));
    expect(spoken).toContain("max (0, xW sub 1 + b sub 1 )");
    for (const t of spoken) expect(t).not.toMatch(/times/);
  });
});

describe("pointer drag across controls", () => {
  it("keyboard focus on the number box, then a real press and drag on the slider: the live region stays silent until pointerup", async () => {
    const user = userEvent.setup();
    render(<Intuition441 values={values} />);
    const before = liveText();
    number().focus();
    await user.pointer({ keys: "[MouseLeft>]", target: slider() }); // pointerdown, number blur, slider focus
    expect(slider()).toHaveFocus();
    const far = slider().value === slider().max ? slider().min : slider().max;
    fireEvent.change(slider(), { target: { value: far } });
    expect(liveText()).toBe(before);
    await user.pointer({ keys: "[/MouseLeft]" });
    expect(liveText()).not.toBe(before);
  });

  it("a drag released or cancelled outside the slider still speaks (window pointer events)", () => {
    for (const end of ["pointerUp", "pointerCancel"]) {
      const { unmount } = render(<Intuition441 values={values} />);
      const before = liveText();
      fireEvent.pointerDown(slider());
      const far = slider().value === slider().max ? slider().min : slider().max;
      fireEvent.change(slider(), { target: { value: far } });
      expect(liveText(), end).toBe(before);
      fireEvent[end](document.body);
      expect(liveText(), end).not.toBe(before);
      unmount();
    }
  });

  it("a key press during a drag ends the drag: the next change speaks at once", () => {
    render(<Intuition441 values={values} />);
    const before = liveText();
    fireEvent.pointerDown(slider());
    const start = slider().value;
    const far = start === slider().max ? slider().min : slider().max;
    fireEvent.change(slider(), { target: { value: far } });
    expect(liveText()).toBe(before);
    fireEvent.keyDown(slider(), { key: "Shift" });
    const next = [slider().min, slider().max, String(Math.round((Number(slider().min) + Number(slider().max)) / 2))].find((v) => v !== start && v !== far);
    fireEvent.change(slider(), { target: { value: next } });
    expect(liveText()).not.toBe(before);
  });
});

pointerAnnounceSuite(() => render(<Intuition441 values={values} />));
emptyDraftSuite(() => render(<Intuition441 values={values} />));

describe("Intuition extra panels: layer norm against batch norm, comparison table, warm-up rates", () => {
  const panel = (name) => screen.getByRole("group", { name: new RegExp(name) });
  const cellsOf = (t) => [...t.querySelectorAll("tbody tr")].map((tr) => [...tr.querySelectorAll("th,td")].map((c) => c.textContent));

  it("the batch table starts in layer norm: one statistics column, token 1 reads mean 2, variance 0.6667", () => {
    render(<Intuition441 values={values} />);
    const g = panel("The same batch normalised two ways");
    expect(within(g).getByRole("radio", { name: "Layer norm: each token" })).toBeChecked();
    const t = within(g).getByRole("table");
    const rows = cellsOf(t);
    expect(rows).toHaveLength(2);
    expect(rows[0][0]).toBe("Token 1");
    expect(rows[0].slice(1, 4)).toEqual(["1 to -1.2247", "2 to 0.0000", "3 to 1.2247"]);
    expect(rows[0][4]).toBe("mean 2, variance 0.6667");
    expect(rows[1][4]).toBe("mean 3.3333, variance 2.8889");
    expect(g.querySelector("p[aria-live]").textContent).toBe("Layer norm: token 1 uses mean 2, variance 0.6667.");
  });

  it("choosing batch norm moves the statistics to a row under the table, one per feature, and the numbers follow the core", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Intuition441 values={values} />);
    const g = panel("The same batch normalised two ways");
    await user.click(within(g).getByRole("radio", { name: "Batch norm: each feature" }));
    const rows = cellsOf(within(g).getByRole("table"));
    expect(rows).toHaveLength(3);
    expect(rows[0].slice(1)).toEqual(["1 to -1.0000", "2 to -1.0000", "3 to 1.0000"]);
    expect(rows[1].slice(1)).toEqual(["5 to 1.0000", "4 to 1.0000", "1 to -1.0000"]);
    expect(rows[2]).toEqual(["Statistics", "mean 3, variance 4", "mean 3, variance 1", "mean 2, variance 1"]);
    expect(g.querySelector("p[aria-live]").textContent).toBe("Batch norm: feature 1 uses mean 3, variance 4.");
  });

  it("the two modes print different outputs for the same input, and no cell is blank, NaN or undefined", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition441 values={values} />);
    const g = panel("The same batch normalised two ways");
    const layer = cellsOf(within(g).getByRole("table"));
    await user.click(within(g).getByRole("radio", { name: "Batch norm: each feature" }));
    const batch = cellsOf(within(g).getByRole("table"));
    expect(layer[0][1]).not.toBe(batch[0][1]);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
  });

  it("the comparison table is a real table with a caption, column headers and printed batch numbers", () => {
    render(<Intuition441 values={values} />);
    const g = panel("Layer norm and batch norm side by side");
    const t = within(g).getByRole("table", { name: "Layer norm and batch norm compared" });
    expect(within(t).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Criterion", "Layer norm", "Batch norm"]);
    const rows = cellsOf(t);
    expect(rows[1]).toEqual(["On the batch above", "token 1: mean 2, variance 0.6667", "feature 1: mean 3, variance 4"]);
    expect(rows[2]).toEqual(["Needs a batch", "No", "Yes"]);
    for (const r of rows) for (const c of r) expect(c.trim()).not.toBe("");
  });

  it("the warm-up table lists the five steps with the core's rates and names the phase in words", () => {
    render(<Intuition441 values={values} />);
    const g = panel("Learning rate by step with 4 warm-up steps");
    const rows = cellsOf(within(g).getByRole("table"));
    expect(rows.map((r) => r[0])).toEqual(["1", "2", "4", "8", "16"]);
    expect(rows.map((r) => r[1])).toEqual(values.lrCurve.map((v) => fmt(v)));
    expect(rows.map((r) => r[2])).toEqual(["rising", "rising", "peak", "falling", "falling"]);
    expect(rows[2][1]).toBe("0.2500");
  });

  it("the extra panels carry no slide, lecture or sample-exam wording and have plain radio names", () => {
    const { container } = render(<Intuition441 values={values} />);
    expect(container.textContent).not.toMatch(SLIDE_REF);
    expect(container.textContent).not.toMatch(EXAM_REF);
    for (const r of screen.getAllByRole("radio")) expect(r).toHaveAccessibleName(PLAIN_NAME);
  });

  it("with no batch in the values the extra panels draw nothing and the main figure still renders", () => {
    const { batch, ...rest } = values;
    render(<Intuition441 values={rest} />);
    expect(screen.queryByRole("radio")).toBeNull();
    expect(slider()).toBeInTheDocument();
  });
});
