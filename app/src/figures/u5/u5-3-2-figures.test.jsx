// 5.3.2 figures through their real components: Intuition (two reward sliders, two bars, beta and KL sliders, live region) and See (RlhfFlow in SeeIt, six steps).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u5-3-2.js";
import { subject } from "../../../../js/units/u5/text/u5-3-2.js";
import Intuition532 from "./u5-3-2-intuition.jsx";
import See532 from "./u5-3-2-see.jsx";
import { BLANK_TEXT, PLAIN_NAME, numberProblems, plainText } from "../../test/figure-numbers.js";

const { values } = bind(subject);

const sig = (x) => 1 / (1 + Math.exp(-x));
const f4 = (x) => x.toFixed(4);
// showNum: whole numbers bare, others 4 dp. Probabilities always 4 dp (fmt).
const showN = (x) => (Number.isInteger(x) ? String(x) : f4(x));
// Expected printed strings from the closed forms, not from the component.
const expected = ({ a, b, beta, kl }) => ({
  gap: showN(a - b),
  pA: f4(sig(a - b)),
  pB: f4(sig(b - a)),
  loss: showN(-Math.log(sig(a - b))),
  penalty: showN(beta * kl),
  objective: showN(a - beta * kl),
});

const RA = "Reward of answer A";
const RB = "Reward of answer B";
const BETA = "β (penalty weight)";
const KL = "KL from the reference";
const slider = (name) => screen.getByRole("slider", { name });
const box = (plain) => screen.getByRole("spinbutton", { name: `${plain} as a number` });
const printed = () => [...document.querySelectorAll(".u532-val")].map((n) => n.textContent);
const facts = () => [...document.querySelectorAll(".u532-facts dd")].map((n) => n.textContent);
const bars = () => [...document.querySelectorAll(".u532-bar")];
const marks = () => [...document.querySelectorAll(".u532-mark")];
const liveText = () => document.querySelector('[aria-live="polite"]').textContent;
const readout = (st) => {
  const e = expected(st);
  return { printed: [e.pA, e.pB], facts: [e.gap, e.loss, String(st.a), e.penalty, e.objective] };
};

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
});

describe("Intuition figure: sliders, number boxes and printed outputs", () => {
  it("renders with the bound values and no console errors", () => {
    render(<Intuition532 values={values} />);
    expect(errors).not.toHaveBeenCalled();
  });

  it("is a labelled group with four sliders and four number boxes, all named in plain words", () => {
    render(<Intuition532 values={values} />);
    expect(screen.getByRole("group", { name: "Preference probability and KL penalty on one pair of answers" })).toBeInTheDocument();
    expect(screen.getAllByRole("slider")).toHaveLength(4);
    expect(screen.getAllByRole("spinbutton")).toHaveLength(4);
    for (const el of [...screen.getAllByRole("slider"), ...screen.getAllByRole("spinbutton")]) expect(el).toHaveAccessibleName(PLAIN_NAME);
    expect(slider(RA)).toHaveAttribute("type", "range");
    expect(slider(RA)).toHaveAttribute("min", "-4");
    expect(slider(RA)).toHaveAttribute("max", "4");
    expect(slider(RA)).toHaveAttribute("step", "0.1");
    expect(slider(BETA)).toHaveAttribute("step", "0.1");
    expect(slider(KL)).toHaveAttribute("step", "0.5");
  });

  it("starts at the worked pair: probabilities 0.8176 and 0.1824; gap 1.5000, loss 0.2014, penalty 0.3000, objective 1.7000", () => {
    render(<Intuition532 values={values} />);
    expect(slider(RA)).toHaveValue("2");
    expect(slider(RB)).toHaveValue("0.5");
    expect(slider(BETA)).toHaveValue("0.1");
    expect(slider(KL)).toHaveValue("3");
    expect(box("Reward of answer A")).toHaveValue(2);
    expect(printed()).toEqual(["0.8176", "0.1824"]);
    expect(facts()).toEqual(["1.5000", "0.2014", "2", "0.3000", "1.7000"]);
  });

  it("the bars: the larger bar carries data-top; the other bar's 'more likely' mark is data-off and hidden, the text stays in the DOM", () => {
    render(<Intuition532 values={values} />);
    expect(bars()[0]).toHaveAttribute("data-top");
    expect(bars()[1]).not.toHaveAttribute("data-top");
    expect(marks()[0]).not.toHaveAttribute("data-off");
    expect(marks()[1]).toHaveAttribute("data-off");
    for (const m of marks()) expect(m.textContent).toBe("more likely");
  });

  it("each bar fill is drawn at its probability: 81.76 of 100 for A, 18.24 for B", () => {
    const { container } = render(<Intuition532 values={values} />);
    const widths = [...container.querySelectorAll(".u532-fill")].map((r) => Math.round(Number(r.getAttribute("width")) * 100) / 100);
    expect(widths).toEqual([81.76, 18.24]);
    for (const s of container.querySelectorAll(".u532-svg")) expect(s).toHaveAttribute("aria-hidden", "true");
  });

  it("the live region starts with the spoken worked pair and the penalty", () => {
    render(<Intuition532 values={values} />);
    expect(liveText()).toBe(
      "Reward of A 2, reward of B 0.5, gap 1.5000. Probability A is preferred 0.8176, B 0.1824. Loss if A was picked 0.2014. Beta 0.1, KL 3, penalty 0.3000, objective 1.7000.",
    );
  });

  it("every control changes the printed outputs: reward A, reward B, beta and KL, each checked against the closed forms", () => {
    render(<Intuition532 values={values} />);
    const st = { a: 2, b: 0.5, beta: 0.1, kl: 3 };
    const check = (when) => {
      const r = readout(st);
      expect(printed(), when).toEqual(r.printed);
      expect(facts(), when).toEqual(r.facts);
    };
    fireEvent.change(slider(RA), { target: { value: "3" } });
    st.a = 3;
    check("reward A");
    fireEvent.change(box("Reward of answer B"), { target: { value: "-1" } });
    st.b = -1;
    check("reward B");
    fireEvent.change(slider(BETA), { target: { value: "0.5" } });
    st.beta = 0.5;
    check("beta");
    fireEvent.change(box("KL"), { target: { value: "4" } });
    st.kl = 4;
    check("KL");
  });

  it("moving the reward A slider is reflected in the bar that leads (gap 4 makes A the larger bar at 0.9820)", () => {
    render(<Intuition532 values={values} />);
    fireEvent.change(slider(RA), { target: { value: "3" } });
    fireEvent.change(box("Reward of answer B"), { target: { value: "-1" } });
    expect(printed()).toEqual(["0.9820", "0.0180"]);
    expect(bars()[0]).toHaveAttribute("data-top");
    expect(marks()[1]).toHaveAttribute("data-off");
  });

  it("a tie (equal rewards) marks neither bar: both data-off, no data-top, probabilities 0.5000", () => {
    render(<Intuition532 values={values} />);
    fireEvent.change(box("Reward of answer B"), { target: { value: "2" } });
    expect(printed()).toEqual(["0.5000", "0.5000"]);
    expect(bars().map((b) => b.hasAttribute("data-top"))).toEqual([false, false]);
    expect(marks().map((m) => m.hasAttribute("data-off"))).toEqual([true, true]);
    // Whole zero gap prints plain (showNum).
    expect(facts()[0]).toBe("0");
  });

  it("Shift with an arrow key moves a reward by 1, beta by 0.5 and KL by 2, and clamps; a plain arrow is left to the browser", () => {
    render(<Intuition532 values={values} />);
    fireEvent.keyDown(slider(RA), { key: "ArrowRight", shiftKey: true });
    expect(box("Reward of answer A")).toHaveValue(3);
    expect(facts()[2]).toBe("3");
    fireEvent.keyDown(slider(BETA), { key: "ArrowLeft", shiftKey: true });
    expect(box("Beta")).toHaveValue(0);
    // Zero penalty prints plain (showNum).
    expect(facts()[3]).toBe("0");
    fireEvent.keyDown(slider(KL), { key: "ArrowRight", shiftKey: true });
    expect(box("KL")).toHaveValue(5);
    fireEvent.keyDown(slider(RA), { key: "ArrowRight" });
    expect(box("Reward of answer A")).toHaveValue(3);
  });

  it("Shift + ArrowRight on beta from 0.1 steps up by 0.5 to 0.6, and the penalty prints 1.8000", () => {
    render(<Intuition532 values={values} />);
    fireEvent.keyDown(slider(BETA), { key: "ArrowRight", shiftKey: true });
    expect(box("Beta")).toHaveValue(0.6);
    expect(slider(BETA)).toHaveValue("0.6");
    expect(facts()[3]).toBe("1.8000");
  });

  it("Shift with an arrow key from the keyboard works through user-event and clamps at the range end", async () => {
    const user = userEvent.setup();
    render(<Intuition532 values={values} />);
    slider(KL).focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider(KL)).toHaveValue("5");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}{Shift>}{ArrowRight}{/Shift}{Shift>}{ArrowRight}{/Shift}{Shift>}{ArrowRight}{/Shift}{Shift>}{ArrowRight}{/Shift}{Shift>}{ArrowRight}{/Shift}");
    expect(slider(KL)).toHaveValue("10");
    expect(box("KL")).toHaveValue(10);
  });

  it("slider and number box stay in sync", () => {
    render(<Intuition532 values={values} />);
    fireEvent.change(box("Reward of answer A"), { target: { value: "1.5" } });
    expect(slider(RA)).toHaveValue("1.5");
    fireEvent.change(slider(BETA), { target: { value: "0.3" } });
    expect(box("Beta")).toHaveValue(0.3);
  });

  it("an out-of-range reward alerts, keeps the last good value, the printed numbers and the live text", () => {
    render(<Intuition532 values={values} />);
    const before = [printed().join(" "), facts().join(" "), liveText()];
    fireEvent.change(box("Reward of answer A"), { target: { value: "4.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a number from -4 to 4 in steps of 0.1. The figure keeps the last good value.");
    expect(box("Reward of answer A")).toHaveAttribute("aria-invalid", "true");
    expect(slider(RA)).toHaveValue("2");
    expect([printed().join(" "), facts().join(" "), liveText()]).toEqual(before);
  });

  it("an off-step value is invalid: beta 0.15 is not in steps of 0.1", () => {
    render(<Intuition532 values={values} />);
    fireEvent.change(box("Beta"), { target: { value: "0.15" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a number from 0 to 1 in steps of 0.1.");
    expect(slider(BETA)).toHaveValue("0.1");
  });

  it("KL above its range is invalid: 10.5 alerts with the KL range, and the last good KL stays", () => {
    render(<Intuition532 values={values} />);
    fireEvent.change(box("KL"), { target: { value: "10.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a number from 0 to 10 in steps of 0.5.");
    expect(slider(KL)).toHaveValue("3");
  });

  it("blur clears the alert and restores the mirrored value", () => {
    render(<Intuition532 values={values} />);
    fireEvent.change(box("Reward of answer A"), { target: { value: "9" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.blur(box("Reward of answer A"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(box("Reward of answer A")).toHaveValue(2);
  });

  it("the live region is polite and atomic, visually hidden, and one sentence speaks every value", () => {
    const { container } = render(<Intuition532 values={values} />);
    const live = container.querySelector('[aria-live="polite"]');
    expect(live).toHaveAttribute("aria-atomic", "true");
    expect(live).toHaveClass("sr-only");
    fireEvent.change(slider(BETA), { target: { value: "0.5" } });
    expect(liveText()).toContain("Beta 0.5, KL 3, penalty 1.5000, objective 0.5000.");
  });

  it("the printed text and the numbers have no broken values and no dash placeholders", () => {
    const { container } = render(<Intuition532 values={values} />);
    expect(numberProblems(container)).toEqual([]);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
    expect(liveText()).not.toMatch(BLANK_TEXT);
  });

  it("extremes print as fixed decimals, never e-notation: reward A -4, reward B 4, beta 1, KL 10", () => {
    const { container } = render(<Intuition532 values={values} />);
    fireEvent.change(slider(RA), { target: { value: "-4" } });
    fireEvent.change(box("Reward of answer B"), { target: { value: "4" } });
    fireEvent.change(box("Beta"), { target: { value: "1" } });
    fireEvent.change(box("KL"), { target: { value: "10" } });
    expect(printed()).toEqual(["0.0003", "0.9997"]);
    // Whole numbers bare (showNum): gap -8, penalty 10, objective -14; loss keeps 4 dp.
    expect(facts()).toEqual(["-8", "8.0003", "-4", "10", "-14"]);
    expect(container.textContent).not.toMatch(/\d[eE][-+]?\d/);
    expect(liveText()).not.toMatch(/\d[eE][-+]?\d/);
  });

  it("a KL drag keeps the live text silent until release, then speaks the new KL, penalty and objective", () => {
    render(<Intuition532 values={values} />);
    const before = liveText();
    fireEvent.pointerDown(slider(KL));
    fireEvent.change(slider(KL), { target: { value: "5" } });
    fireEvent.change(slider(KL), { target: { value: "6" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(window);
    expect(liveText()).toContain("Beta 0.1, KL 6, penalty 0.6000, objective 1.4000.");
  });
});

// Shared contracts: the live-region pointer rules and the emptied-box rule (DESIGN 6.11).
pointerAnnounceSuite(() => render(<Intuition532 values={values} />));
emptyDraftSuite(() => render(<Intuition532 values={values} />));

describe("See figure: RlhfFlow in SeeIt, six steps", () => {
  // Boxes lit (aria-current) per step, by stage label in the DOM order of the figure.
  const LIT_BOXES = [
    ["Supervised policy", "Reference copy"],
    ["Sampled answer A", "Sampled answer B"],
    ["Human pick"],
    ["Reward model"],
    ["Preference loss"],
    ["Policy update", "Reference copy"],
  ];
  // Arrows lit per step (the edges with data-active); copy, s1, s2 / a-pick, b-pick / pick-rm / rm-loss / loss-up, kl, loop.
  const LIT_EDGES = [1, 2, 2, 1, 1, 3];
  const STAGES = ["Supervised policy", "Sampled answer A", "Sampled answer B", "Human pick", "Reward model", "Preference loss", "Policy update", "Reference copy"];
  const CAPTIONS = [
    "A supervised policy receives the prompt “Why is the sky blue?”, and a frozen copy of it is kept as the reference.",
    "The policy samples two answers: A is “Shorter blue light scatters more.” and B is “The sky reflects the sea.”",
    "A human compares the two answers and picks A, so A is marked chosen and B rejected.",
    "The reward model scores A at 2 and B at 0.5, a gap of 1.5.",
    "The sigmoid of the gap gives P(A over B) = 0.8176, and the loss is minus the log of that value, 0.2014.",
    "The policy update takes reward 2 and subtracts β × KL = 0.1 × 3, which leaves an objective of 1.7000, and the updated policy returns to the start of the loop.",
  ];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((n) => n.textContent);
  const labels = () => [...document.querySelectorAll(".flow-box .flow-label")].map((n) => n.textContent);
  const litEdges = (c) => c.querySelectorAll(".flow-edge[data-active]").length;
  const lines = (label) => {
    const b = [...document.querySelectorAll(".flow-box")].find((x) => x.querySelector(".flow-label").textContent === label);
    return [...b.querySelectorAll(".flow-line")].map((n) => n.textContent);
  };
  const strip = () => [...screen.getByRole("group", { name: "RLHF: data at this step" }).querySelectorAll("dd")].map((d) => d.textContent);
  const seeIt = () => render(<SeeIt steps={subject.seeIt.steps} Figure={See532} values={values} label="RLHF step by step" />);
  const next = () => within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" });

  it("renders every step with no console errors and no broken or blank numbers", () => {
    for (let step = 0; step < 6; step++) {
      const { unmount, container } = render(<See532 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      unmount();
    }
    expect(errors).not.toHaveBeenCalled();
  });

  it("draws the eight stages in the order of the maths, with the reference copy last", () => {
    render(<See532 step={0} values={values} animate={false} />);
    expect(labels()).toEqual(STAGES);
  });

  it("each step lights its boxes (aria-current) and its arrows, per the shared RlhfFlow contract", () => {
    for (let step = 0; step < 6; step++) {
      const { unmount, container } = render(<See532 step={step} values={values} animate={false} />);
      expect(current().sort(), `step ${step}`).toEqual([...LIT_BOXES[step]].sort());
      expect(litEdges(container), `step ${step}`).toBe(LIT_EDGES[step]);
      unmount();
    }
  });

  it("the end state (animate off, step 5) lights the loop, the KL arc and the update", () => {
    const { container } = render(<See532 step={5} values={values} animate={false} />);
    expect(container.querySelector('.flow-edge[data-route="loop"][data-active]')).not.toBeNull();
    expect(container.querySelector('.flow-edge[data-route="skip"][data-active]')).not.toBeNull();
  });

  it("SeeIt walks the six captions, with the boxes that light at each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    seeIt();
    const captions = [];
    for (let i = 0; i < 6; i++) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      expect(current().sort(), `step ${i}`).toEqual([...LIT_BOXES[i]].sort());
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(next());
    }
    expect(captions).toEqual(CAPTIONS);
  });

  it("the captions print the bound pair and never carry a placeholder or TeX", () => {
    const { container } = render(<See532 step={5} values={values} animate={false} />);
    expect(container.textContent).toContain("Why is the sky blue?");
    expect(container.textContent).not.toMatch(/\{\{|\}\}|undefined|NaN/);
  });

  it("the Preference loss box shows its printed probability and loss, and Escape returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See532 step={4} values={values} animate={false} />);
    const b = screen.getByRole("button", { name: /Preference loss/ });
    expect(lines("Preference loss")).toEqual(["P(A over B): 0.8176", "loss: 0.2014"]);
    await user.click(b);
    const dialog = screen.getByRole("dialog", { name: "Preference loss" });
    expect(dialog.textContent).toContain("σ(1.5000) = 0.8176");
    expect(dialog.textContent).toContain("−ln 0.8176 = 0.2014");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(b).toHaveFocus();
  });

  it("the In -> Out strip carries the values of each step as name = value pairs; whole numbers print plain (score A = 2, KL = 3)", () => {
    const expectedStrip = [
      ["prompt = Why is the sky blue?", "reference copy = kept fixed"],
      ["prompt = Why is the sky blue?", "answer A = Shorter blue light scatters more.", "answer B = The sky reflects the sea."],
      ["answer A = Shorter blue light scatters more.", "answer B = The sky reflects the sea.", "chosen = answer A", "rejected = answer B"],
      ["chosen = answer A", "rejected = answer B", "score A = 2", "score B = 0.5000", "gap = 1.5000"],
      ["gap = 1.5000", "P(A over B) = 0.8176", "loss = 0.2014"],
      ["reward r = 2", "KL = 3", "β = 0.1000", "objective = 1.7000"],
    ];
    for (let step = 0; step < 6; step++) {
      const { unmount } = render(<See532 step={step} values={values} animate={false} />);
      const got = strip();
      expect(got, `step ${step}`).toEqual(expectedStrip[step]);
      unmount();
    }
  });

  // Whole numbers print plain (2, not 2.0000); non-whole numbers keep 4 dp, as the captions do.
  it("the Reward model box prints whole numbers plain and other numbers at 4 dp (A: 2, B: 0.5000, gap A − B: 1.5000)", () => {
    render(<See532 step={3} values={values} animate={false} />);
    expect(lines("Reward model")).toEqual(["A: 2", "B: 0.5000", "gap A − B: 1.5000"]);
  });

  it("the Preference loss and Policy update boxes keep 4 dp for non-whole values and print KL and reward plain", () => {
    render(<See532 step={5} values={values} animate={false} />);
    expect(lines("Policy update")).toEqual(["reward r: 2", "β × KL: 0.1000 × 3", "objective: 1.7000"]);
    expect(lines("Preference loss")).toEqual(["P(A over B): 0.8176", "loss: 0.2014"]);
  });
});
