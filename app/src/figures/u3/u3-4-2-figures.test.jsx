// 3.4.2 figures through their real components: Intuition (hidden size and token sliders, number boxes, live summary) and See (encoder steps, context, decoder steps with feedback, in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { refHits } from "../../../../tests/lib/patterns.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { subject } from "../../../../js/units/u3/text/u3-4-2.js";
import { bind } from "../../subjects/u3-4-2.js";
// Context342 = the context-size panel alone; the beam panel has its own test file.
import { Context342 as Intuition342 } from "./u3-4-2-intuition.jsx";
import See342 from "./u3-4-2-see.jsx";
import { BLANK_TEXT, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";

const { values } = bind(subject);
const hiddenSlider = () => screen.getByRole("slider", { name: "Hidden size" });
const hiddenNumber = () => screen.getByRole("spinbutton", { name: "Hidden size as a number" });
const tokenSlider = () => screen.getByRole("slider", { name: "Input tokens" });
const tokenNumber = () => screen.getByRole("spinbutton", { name: "Input tokens as a number" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const sumText = (c) => c.querySelector(".u342-sum").textContent;
const barText = (c) => [...c.querySelectorAll(".u342-val")].map((el) => el.textContent);

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  expect(errors).not.toHaveBeenCalled();
  errors.mockRestore();
});

describe("Intuition figure: controls and printed values", () => {
  it("renders without console errors, with the two sliders at 4 and 50 and their number boxes", () => {
    render(<Intuition342 values={values} />);
    expect(hiddenSlider()).toHaveAttribute("type", "range");
    expect(hiddenSlider()).toHaveAttribute("min", "1");
    expect(hiddenSlider()).toHaveAttribute("max", "16");
    expect(hiddenSlider()).toHaveValue("4");
    expect(hiddenNumber()).toHaveValue(4);
    expect(tokenSlider()).toHaveAttribute("max", "100");
    expect(tokenSlider()).toHaveValue("50");
    expect(tokenNumber()).toHaveValue(50);
  });

  it("the initial sums: 4 + 4 = 8 numbers, 6.25 tokens per context number, bars 50 tokens and 8 numbers", () => {
    const { container } = render(<Intuition342 values={values} />);
    expect(sumText(container)).toBe("Context numbers: 4 + 4 = 8. Tokens per context number: 6.25.");
    expect(barText(container)).toEqual(["50 tokens", "8 numbers"]);
  });

  it("the hidden state and cell state rows name their counts in words, not colour alone", () => {
    const { container } = render(<Intuition342 values={values} />);
    expect(container.textContent).toMatch(/Hidden state .*: 4 numbers/);
    expect(container.textContent).toMatch(/Cell state .*: 4 numbers/);
    expect(container.querySelectorAll(".u342-slot-h")).toHaveLength(4);
    expect(container.querySelectorAll(".u342-slot-c")).toHaveLength(4);
  });

  it("the SVG bars and slot rows are hidden from AT; the bar list is a named list, with no table", () => {
    const { container } = render(<Intuition342 values={values} />);
    expect(container.querySelector("svg.u342-svg")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll('.u342-row[aria-hidden="true"]')).toHaveLength(2);
    expect(screen.getByRole("list", { name: "Sizes drawn on one scale" })).toBeInTheDocument();
    expect(container.querySelector("table")).toBeNull();
    expect(container.querySelectorAll("td")).toHaveLength(0);
  });

  it("no element carries a tabindex; the controls are the only focus stops", () => {
    const { container } = render(<Intuition342 values={values} />);
    expect(container.querySelectorAll("[tabindex]")).toHaveLength(0);
  });

  it("every printed number is a real number string at the start and after changing each control", () => {
    const { container } = render(<Intuition342 values={values} />);
    const check = (when) => {
      const bars = barText(container);
      expect(bars, when).toHaveLength(2);
      for (const t of bars) expect(t.trim(), `${when}: ${t}`).toMatch(/^\d+ (tokens|numbers)$/);
      expect(sumText(container), when).toMatch(/^Context numbers: \d+ \+ \d+ = \d+\. Tokens per context number: \d+\.\d{2}\.$/);
      expect(plainText(container), when).not.toMatch(BLANK_TEXT);
      expect(liveText(), when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    for (const [num, v] of [[hiddenNumber, "1"], [hiddenNumber, "16"], [tokenNumber, "1"], [tokenNumber, "100"], [tokenNumber, "37"]]) {
      fireEvent.change(num(), { target: { value: v } });
      check(`${v}`);
    }
    fireEvent.change(hiddenSlider(), { target: { value: "7" } });
    check("hidden slider");
    fireEvent.change(tokenSlider(), { target: { value: "63" } });
    check("token slider");
  });

  it("sliders and number boxes have plain accessible names: no spoken maths, no raw TeX", () => {
    render(<Intuition342 values={values} />);
    for (const el of [...screen.getAllByRole("slider"), ...screen.getAllByRole("spinbutton")]) expect(el).toHaveAccessibleName(PLAIN_NAME);
  });

  it("mutating the hidden size changes the context count, the slot rows and the bars", () => {
    const { container } = render(<Intuition342 values={values} />);
    fireEvent.change(hiddenNumber(), { target: { value: "8" } });
    expect(hiddenSlider()).toHaveValue("8");
    expect(sumText(container)).toBe("Context numbers: 8 + 8 = 16. Tokens per context number: 3.13.");
    expect(barText(container)).toEqual(["50 tokens", "16 numbers"]);
    expect(container.querySelectorAll(".u342-slot-h")).toHaveLength(8);
    expect(container.textContent).toMatch(/Hidden state .*: 8 numbers/);
  });

  it("mutating the token count changes the input bar and the tokens per context number", () => {
    const { container } = render(<Intuition342 values={values} />);
    fireEvent.change(tokenNumber(), { target: { value: "20" } });
    expect(tokenSlider()).toHaveValue("20");
    expect(sumText(container)).toBe("Context numbers: 4 + 4 = 8. Tokens per context number: 2.50.");
    expect(barText(container)).toEqual(["20 tokens", "8 numbers"]);
  });

  it("the context count does not depend on the token count: 1 token and 100 tokens both give 8 numbers at nh 4", () => {
    const { container } = render(<Intuition342 values={values} />);
    fireEvent.change(tokenNumber(), { target: { value: "1" } });
    expect(barText(container)[1]).toBe("8 numbers");
    fireEvent.change(tokenNumber(), { target: { value: "100" } });
    expect(barText(container)[1]).toBe("8 numbers");
    expect(barText(container)[0]).toBe("100 tokens");
  });
});

describe("Intuition figure: keyboard, number boxes and extremes", () => {
  it("Shift with an arrow moves hidden size by 4 and clamps at 1 and 16", async () => {
    const user = userEvent.setup();
    render(<Intuition342 values={values} />);
    hiddenSlider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(hiddenSlider()).toHaveValue("8");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}{Shift>}{ArrowRight}{/Shift}{Shift>}{ArrowRight}{/Shift}");
    expect(hiddenSlider()).toHaveValue("16");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(hiddenSlider()).toHaveValue("16");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}");
    expect(hiddenSlider()).toHaveValue("1");
  });

  it("a plain arrow key without Shift does not jump the value by 4 (native step of 1 only)", () => {
    render(<Intuition342 values={values} />);
    fireEvent.keyDown(hiddenSlider(), { key: "ArrowRight" });
    expect(hiddenNumber()).toHaveValue(4);
    fireEvent.keyDown(tokenNumber(), { key: "ArrowUp" });
    expect(tokenNumber()).toHaveValue(50);
  });

  it("Shift with an arrow moves input tokens by 10 and clamps at 100", async () => {
    const user = userEvent.setup();
    render(<Intuition342 values={values} />);
    tokenNumber().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(tokenNumber()).toHaveValue(60);
    expect(tokenSlider()).toHaveValue("60");
    fireEvent.change(tokenSlider(), { target: { value: "98" } });
    tokenSlider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(tokenSlider()).toHaveValue("100");
  });

  it("a fraction in a number box is an invalid entry: alert, aria-invalid, last good value kept", () => {
    const { container } = render(<Intuition342 values={values} />);
    fireEvent.change(hiddenNumber(), { target: { value: "2.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 1 to 16. The figure keeps the last good value.");
    expect(hiddenNumber()).toHaveAttribute("aria-invalid", "true");
    expect(hiddenNumber()).toHaveAccessibleDescription(/whole number from 1 to 16/);
    expect(hiddenSlider()).toHaveValue("4");
    expect(sumText(container)).toBe("Context numbers: 4 + 4 = 8. Tokens per context number: 6.25.");
  });

  it("an out-of-range token count is invalid; blur clears the alert and restores the box", () => {
    render(<Intuition342 values={values} />);
    fireEvent.change(tokenNumber(), { target: { value: "101" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 1 to 100.");
    expect(tokenNumber()).toHaveAttribute("aria-invalid", "true");
    expect(tokenSlider()).toHaveValue("50");
    fireEvent.blur(tokenNumber());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(tokenNumber()).toHaveValue(50);
    expect(tokenNumber()).not.toHaveAttribute("aria-invalid");
  });

  it("an emptied number box is mid-edit, not an error: no alert, and the figure keeps the last value", () => {
    const { container } = render(<Intuition342 values={values} />);
    fireEvent.change(tokenNumber(), { target: { value: "" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(tokenNumber()).not.toHaveAttribute("aria-invalid");
    expect(barText(container)[0]).toBe("50 tokens");
  });

  it("the number box and the slider stay in step in both directions", () => {
    render(<Intuition342 values={values} />);
    fireEvent.change(hiddenSlider(), { target: { value: "12" } });
    expect(hiddenNumber()).toHaveValue(12);
    fireEvent.change(hiddenNumber(), { target: { value: "3" } });
    expect(hiddenSlider()).toHaveValue("3");
  });
});

describe("Intuition figure: live region and pointer drag", () => {
  it("the polite summary speaks the start state and updates on typing", () => {
    render(<Intuition342 values={values} />);
    expect(liveText()).toBe("Input of 50 tokens, hidden size 4. The context vector has 4 + 4 = 8 numbers, so each context number stands for 6.25 tokens.");
    fireEvent.change(tokenNumber(), { target: { value: "20" } });
    expect(liveText()).toBe("Input of 20 tokens, hidden size 4. The context vector has 4 + 4 = 8 numbers, so each context number stands for 2.50 tokens.");
  });

  it("during a pointer drag on the token slider the summary stays silent until pointer release", () => {
    render(<Intuition342 values={values} />);
    fireEvent.pointerDown(tokenSlider());
    fireEvent.change(tokenSlider(), { target: { value: "80" } });
    expect(tokenNumber()).toHaveValue(80);
    expect(liveText()).toContain("Input of 50 tokens");
    fireEvent.pointerUp(tokenSlider());
    expect(liveText()).toContain("Input of 80 tokens");
  });

  it("keyboard focus on the hidden size number box, then a mouse drag of the token slider: silent until pointerup", () => {
    render(<Intuition342 values={values} />);
    hiddenNumber().focus();
    fireEvent.pointerDown(tokenSlider());
    fireEvent.blur(hiddenNumber()); // focus moves to the slider on mousedown
    tokenSlider().focus();
    const before = liveText();
    fireEvent.change(tokenSlider(), { target: { value: "70" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(tokenSlider());
    expect(liveText()).toContain("Input of 70 tokens");
  });

  it("keyboard focus on the token slider, then a mouse drag of the hidden size slider: silent until pointerup", () => {
    render(<Intuition342 values={values} />);
    tokenSlider().focus();
    fireEvent.pointerDown(hiddenSlider());
    fireEvent.blur(tokenSlider());
    hiddenSlider().focus();
    const before = liveText();
    fireEvent.change(hiddenSlider(), { target: { value: "10" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(hiddenSlider());
    expect(liveText()).toContain("hidden size 10");
  });

  it("pointer cancel also ends a drag and speaks once", () => {
    render(<Intuition342 values={values} />);
    fireEvent.pointerDown(hiddenSlider());
    fireEvent.change(hiddenSlider(), { target: { value: "6" } });
    expect(liveText()).toContain("hidden size 4");
    fireEvent(window, new Event("pointercancel"));
    expect(liveText()).toContain("hidden size 6");
  });

  it("no printed text carries slide, lecture, class-material or question-reference wording", () => {
    const { container } = render(<Intuition342 values={values} />);
    expect(refHits(container.textContent)).toEqual([]);
  });
});

describe("See figure: encoder steps, context, decoder steps and the fed-back token", () => {
  // Independent reference (not js/core): plain Math scalar LSTM, same weights for the toy decoder.
  const sig = (x) => 1 / (1 + Math.exp(-x));
  const step = (p, x, h, c) => {
    const f = sig(p.fh * h + p.fx * x + p.fb);
    const i = sig(p.ih * h + p.ix * x + p.ib);
    const cand = Math.tanh(p.Ch * h + p.Cx * x + p.Cb);
    const o = sig(p.oh * h + p.ox * x + p.ob);
    const cNew = f * c + i * cand;
    return { c: cNew, h: o * Math.tanh(cNew) };
  };
  const P0 = subject.data.encoder.p;
  const E = [];
  let st = { h: 0, c: 0 };
  for (const x of subject.data.encoder.xs) E.push((st = step(P0, x, st.h, st.c)));
  const D1 = step(P0, subject.data.decoder.xs[0], st.h, st.c);
  const D2 = step(P0, subject.data.decoder.xs[1], D1.h, D1.c);
  const f4 = (n) => n.toFixed(4);

  const ORDER = ["Encoder t = 1", "Encoder t = 2", "Encoder t = 3", "Context", "Decoder step 1", "Output token", "Decoder step 2"];
  const label = "Encoder-decoder: step by step";
  const figure = () => screen.getByRole("figure", { name: label });
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const lines = (id) => [...document.querySelectorAll(`[data-node="${id}"] .flow-line`)].map((el) => el.textContent);
  const edgeList = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
  const strip = () => screen.getByRole("group", { name: "Data at this step" }).textContent;
  const litEdges = () => [...document.querySelectorAll(".flow-edge[data-active]")].length;
  const at = (id) => document.querySelector(`.react-flow__node[data-id="${id}"]`);
  const tx = (el) => Number(/translate\(\s*(-?[\d.]+)px/.exec(el.style.transform)?.[1]);

  it("renders a named group with every encoder step on its own, then the context, the decoder steps, in order", () => {
    render(<See342 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Encoder-decoder: encoder steps, context, and decoder steps with the output fed back" })).toBeInTheDocument();
    expect(labels()).toEqual(ORDER);
    const xs = ["e1", "e2", "e3", "ctx", "d1", "out", "d2"].map((id) => tx(at(id)));
    expect(xs).toEqual([...xs].sort((p, q) => p - q));
    expect(new Set(xs).size).toBe(7);
  });

  it("the encoder passes its state step to step; the context hands over to the decoder; the state also skips to step 2", () => {
    render(<See342 step={0} values={values} animate={false} />);
    const list = edgeList();
    expect(list).toContain("Encoder t = 1 to Encoder t = 2: (h₁, C₁)");
    expect(list).toContain("Encoder t = 2 to Encoder t = 3: (h₂, C₂)");
    expect(list).toContain("Encoder t = 3 to Context: (h₃, C₃)");
    expect(list).toContain("Context to Decoder step 1: context");
    expect(list).toContain("Decoder step 1 to Output token: h′₁");
    expect(list).toContain("Decoder step 1 skips to Decoder step 2: (h′₁, C′₁)");
  });

  it("the feedback loop is drawn: the output token goes back into the next decoder step as a loop path", () => {
    const { container } = render(<See342 step={0} values={values} animate={false} />);
    expect(container.querySelectorAll('path.flow-edge[data-route="loop"]')).toHaveLength(1);
    expect(edgeList()).toContain("from Output token back to Decoder step 2: token");
    expect(container.querySelectorAll('path.flow-edge[data-route="skip"]')).toHaveLength(1);
  });

  it("the current boxes follow the seven steps, with the arrows that feed them (feedback and state together at the last)", () => {
    const CUR = [["Encoder t = 1"], ["Encoder t = 2"], ["Encoder t = 3"], ["Context"], ["Decoder step 1"], ["Output token"], ["Decoder step 2"]];
    const EDGES = [0, 1, 1, 1, 1, 1, 2];
    for (let s = 0; s < 7; s += 1) {
      const { unmount } = render(<See342 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual(CUR[s]);
      expect(litEdges(), `step ${s}`).toBe(EDGES[s]);
      unmount();
    }
  });

  it("each encoder step shows its input, cell state and hidden state once reached, matching an independent run", () => {
    const { rerender } = render(<See342 step={0} values={values} animate={false} />);
    expect(lines("e2")).toEqual([]);
    const X = ["1", "-1", "0.5000"];
    for (let t = 0; t < 3; t += 1) {
      rerender(<See342 step={t} values={values} animate={false} />);
      expect(lines(`e${t + 1}`), `step ${t}`).toEqual([`reads x${"₁₂₃"[t]} = ${X[t]}`, `C${"₁₂₃"[t]} = ${f4(E[t].c)}`, `h${"₁₂₃"[t]} = ${f4(E[t].h)}`]);
    }
  });

  it("the context holds the last pair and its size, whatever the input length; the decoder steps print their own pairs", () => {
    const { rerender } = render(<See342 step={3} values={values} animate={false} />);
    expect(lines("ctx")).toEqual([`h₃ = ${f4(E[2].h)}`, `C₃ = ${f4(E[2].c)}`, "size 8 numbers"]);
    rerender(<See342 step={4} values={values} animate={false} />);
    expect(lines("d1")).toEqual(["reads x′₁ = 0.5000", `C′₁ = ${f4(D1.c)}`, `h′₁ = ${f4(D1.h)}`]);
    expect(lines("d2")).toEqual([]);
    rerender(<See342 step={6} values={values} animate={false} />);
    expect(lines("d2")).toEqual(["reads x′₂ = 1", `C′₂ = ${f4(D2.c)}`, `h′₂ = ${f4(D2.h)}`]);
  });

  it("the arrows carry the live pair once the step reaches them; the feedback arrow names the next input", () => {
    const { rerender } = render(<See342 step={0} values={values} animate={false} />);
    expect(edgeList()).toContain("Encoder t = 1 to Encoder t = 2: (h₁, C₁)");
    rerender(<See342 step={1} values={values} animate={false} />);
    expect(edgeList()).toContain(`Encoder t = 1 to Encoder t = 2: (${f4(E[0].h)}, ${f4(E[0].c)})`);
    rerender(<See342 step={4} values={values} animate={false} />);
    expect(edgeList()).toContain("Context to Decoder step 1: 8 numbers");
    rerender(<See342 step={6} values={values} animate={false} />);
    expect(edgeList()).toContain("from Output token back to Decoder step 2: token is x′₂ = 1");
    expect(edgeList()).toContain(`Decoder step 1 skips to Decoder step 2: (${f4(D1.h)}, ${f4(D1.c)})`);
  });

  it("the In/Out strip names what each step takes in and gives out", () => {
    const { rerender } = render(<See342 step={1} values={values} animate={false} />);
    expect(strip()).toContain(`C₁ = ${f4(E[0].c)}`);
    expect(strip()).toContain(`h₂ = ${f4(E[1].h)}`);
    rerender(<See342 step={3} values={values} animate={false} />);
    expect(strip()).toContain("8 numbers, for any input length");
    rerender(<See342 step={6} values={values} animate={false} />);
    expect(strip()).toContain("x′₂ = 1");
    expect(strip()).toContain(`h′₂ = ${f4(D2.h)}`);
  });

  it("every printed value is a real number at each step: no blank, NaN or undefined", () => {
    for (let step = 0; step < 7; step++) {
      const { unmount, container } = render(<See342 step={step} values={values} animate={false} />);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      const nums = [...container.querySelectorAll(".flow-line, .flow-packet")].map((n) => n.textContent).filter((t) => t.includes("="));
      expect(nums.length, `step ${step}`).toBeGreaterThan(0);
      for (const t of nums) expect(t, `step ${step}`).toMatch(/= -?\d+(\.\d{4})?$/);
      unmount();
    }
  });

  it("changing the bound weights or an input changes the numbers shown, and they match a fresh independent run", () => {
    const base = render(<See342 step={6} values={values} animate={false} />).container.textContent;
    const enc = subject.data.encoder;
    const p2 = { ...enc.p, fx: 2 };
    const alt = bind({ ...subject, data: { ...subject.data, encoder: { ...enc, p: p2 } } }).values;
    const { container } = render(<See342 step={6} values={alt} animate={false} />);
    expect(container.textContent).not.toBe(base);
    let s2 = { h: 0, c: 0 };
    const E2 = enc.xs.map((x) => (s2 = step(p2, x, s2.h, s2.c)));
    const D1b = step(p2, subject.data.decoder.xs[0], s2.h, s2.c);
    const D2b = step(p2, subject.data.decoder.xs[1], D1b.h, D1b.c);
    expect(container.querySelector('[data-node="e3"]').textContent).toContain(f4(E2[2].h));
    expect(container.querySelector('[data-node="d2"]').textContent).toContain(f4(D2b.h));
    const alt2 = bind({ ...subject, data: { ...subject.data, decoder: { xs: [0.5, -0.25] } } }).values;
    const { container: c3 } = render(<See342 step={6} values={alt2} animate={false} />);
    expect(c3.querySelector('[data-node="d2"]').textContent).toContain("reads x′₂ = -0.2500");
  });

  it("walks the seven captions, filled with numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See342} values={values} label={label} />);
    const captions = [];
    for (let i = 0; i < 7; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 7`)).toBeInTheDocument();
      expect(current()).toEqual([ORDER[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 6) await user.click(within(figure()).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(10);
    }
    expect(captions[0]).toBe("Encoder step 1 reads the input 1 from empty states and gets h1 = 0.2748 and C1 = 0.4741.");
    expect(captions[1]).toBe("Encoder step 2 receives that pair, reads -1 and gets h2 = -0.0549 and C2 = -0.1346. The per-step outputs are discarded.");
    expect(captions[2]).toBe("Encoder step 3 reads 0.5 and ends at h3 = 0.0807 and C3 = 0.1463.");
    expect(captions[3]).toBe("The final pair, h3 = 0.0807 and C3 = 0.1463, becomes the context vector: 8 numbers, however many inputs there were.");
    expect(captions[4]).toBe("The decoder starts from that context, reads 0.5 and gets h'1 = 0.2159 and C'1 = 0.3969.");
    expect(captions[6]).toContain(`h'2 = ${f4(D2.h)} and C'2 = ${f4(D2.c)}`);
  });

  it("opening the encoder step 1 box shows a dialog with its live numbers; Escape closes it", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See342 step={0} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Encoder t = 1/ }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("0.7311");
    expect(dialog).toHaveTextContent("0.2748");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("with animation on, a forward step moves the packet dot; with animate=false nothing moves", () => {
    const { container, rerender } = render(<See342 step={0} values={values} animate />);
    rerender(<See342 step={1} values={values} animate />);
    expect(container.querySelectorAll(".flow-dot-move").length).toBeGreaterThan(0);
    rerender(<See342 step={2} values={values} animate={false} />);
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
  });

  it("no printed stage text carries slide, lecture, class-material or question-reference wording", () => {
    const { container } = render(<See342 step={6} values={values} animate={false} />);
    expect(refHits(container.textContent)).toEqual([]);
  });
});

pointerAnnounceSuite(() => render(<Intuition342 values={values} />));
emptyDraftSuite(() => render(<Intuition342 values={values} />));
