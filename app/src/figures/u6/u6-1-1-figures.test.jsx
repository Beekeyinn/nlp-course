// 6.1.1 figures: Intuition (T slider, cut radios, bars, facts), See (8-stage Flow in SeeIt). Mutants killed in /tmp: drop T, swap compute opts, loss=entropy, aria-live off, ACTIVE moved, answer=2.
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, numberProblems } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u6-1-1.js";
import { subject } from "../../../../js/units/u6/text/u6-1-1.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition611 from "./u6-1-1-intuition.jsx";
import See611 from "./u6-1-1-see.jsx";

const { values } = bind(subject);

// Closed forms (not js/core): the same softmax, entropy and loss, written out here.
const Z = [2, 1, 0.1];
const softmax = (zs) => {
  const e = zs.map(Math.exp);
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
};
const H = (p) => -p.reduce((a, q) => a + q * Math.log(q), 0);
const P1 = softmax(Z);
const P05 = softmax(Z.map((x) => x / 0.5));
const P2 = softmax(Z.map((x) => x / 2));
const f4 = (x) => x.toFixed(4);
const TOP_K_MASS = P1[0] + P1[1]; // 0.9014, top-k keeps two tokens

// Intuition helpers.
const tSlider = () => document.querySelector('input[type="range"]');
const tBox = () => screen.getByRole("spinbutton", { name: "Temperature as a number" });
const cutRadio = (name) => screen.getByRole("radio", { name });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const facts = () => [...document.querySelectorAll(".u611-facts li")].map((li) => li.textContent);
const fact = (label) => facts().find((t) => t.startsWith(label));
const barText = () => document.querySelector(".u611").textContent;

// See helpers.
const SEE_LABEL = "From prompt to the next token, then back to the prompt";
const LIT = ["prompt", "tokens", "logits", "divide", "softmax", "cut", "pick", "append"];
const litBoxes = () => [...document.querySelectorAll('.flow-box[aria-current="step"]')].map((b) => b.getAttribute("data-node"));
const nextIn = () => within(screen.getByRole("figure", { name: new RegExp(SEE_LABEL.slice(0, 20)) })).getByRole("button", { name: "Next" });

afterEach(() => {
  setMedia("(prefers-reduced-motion: reduce)", false);
  vi.restoreAllMocks();
});

describe("Intuition figure: temperature slider, cut choice and the token bars", () => {
  it("is a labelled group with a slider, a number box and three cut choices, not an image", () => {
    const { container } = render(<Intuition611 values={values} />);
    expect(screen.getByRole("group", { name: "Temperature and cut settings, and the next-token probabilities" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(tSlider()).toHaveAttribute("min", "0.2");
    expect(tSlider()).toHaveAttribute("max", "2");
    expect(tSlider()).toHaveAttribute("step", "0.1");
    expect(tBox()).toHaveValue(1);
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(cutRadio("No cut")).toBeChecked();
  });

  it("starts at T = 1 with no cut: the entropy and the top-token loss are the closed forms", () => {
    render(<Intuition611 values={values} />);
    expect(fact("Entropy:")).toBe(`Entropy: ${f4(H(P1))} nats`);
    expect(fact("Loss of the top token:")).toBe(`Loss of the top token: ${f4(-Math.log(P1[0]))}`);
    expect(fact("Loss of the top token:")).toBe("Loss of the top token: 0.4170");
  });

  it("the live summary at the start names the top token and its probability at T = 1", () => {
    render(<Intuition611 values={values} />);
    expect(liveText()).toBe(`Temperature 1. Top token token A, ${f4(P1[0])}. Entropy ${f4(H(P1))} nats.`);
  });

  it("typing T = 0.5 in the number box moves the slider and prints the T = 0.5 entropy and loss", () => {
    render(<Intuition611 values={values} />);
    fireEvent.change(tBox(), { target: { value: "0.5" } });
    expect(tSlider()).toHaveValue("0.5");
    expect(fact("Entropy:")).toBe(`Entropy: ${f4(H(P05))} nats`);
    expect(fact("Loss of the top token:")).toBe(`Loss of the top token: ${f4(-Math.log(P05[0]))}`);
    expect(liveText()).toContain(`Top token token A, ${f4(P05[0])}.`);
  });

  it("every control changes at least one printed value: temperature, then each cut choice", () => {
    render(<Intuition611 values={values} />);
    const before = barText();
    fireEvent.change(tSlider(), { target: { value: "1.5" } });
    const afterT = barText();
    expect(afterT).not.toBe(before);
    fireEvent.click(cutRadio("Top-k, k = 2"));
    expect(barText()).not.toBe(afterT);
    // Mass at the current T (1.5), not at T = 1.
    const mass15 = softmax(Z.map((x) => x / 1.5)).slice(0, 2).reduce((a, b) => a + b, 0);
    expect(fact("Mass kept before renormalising:")).toBe(`Mass kept before renormalising: ${f4(mass15)}`);
    const topK = barText();
    fireEvent.click(cutRadio("Top-p, p = 0.9"));
    expect(barText()).not.toBe(topK);
    // At T = 1.5 the top two reach 0.8430 < 0.9, so top-p keeps all three: mass 1.0000.
    expect(fact("Mass kept before renormalising:")).toBe("Mass kept before renormalising: 1.0000");
  });

  // Plain arrows, Home and End are native range keys: jsdom does not move the thumb, so the browser pass covers them.
  it("Shift+Arrow steps T by 0.5 (the big step) and clamps at both ends", async () => {
    const user = userEvent.setup();
    render(<Intuition611 values={values} />);
    tSlider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(tBox()).toHaveValue(1.5);
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(tBox()).toHaveValue(1);
    fireEvent.change(tSlider(), { target: { value: "2" } });
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(tBox()).toHaveValue(2);
  });

  it("a temperature above 2 shows an alert, keeps the last good value and the facts; blur clears the alert", () => {
    render(<Intuition611 values={values} />);
    fireEvent.change(tBox(), { target: { value: "3" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(tBox()).toHaveAttribute("aria-invalid", "true");
    expect(tSlider()).toHaveValue("1");
    expect(fact("Entropy:")).toBe(`Entropy: ${f4(H(P1))} nats`);
    fireEvent.blur(tBox());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(tBox()).toHaveValue(1);
  });

  it("the hint names the keys and the meaning of a low and a high temperature", () => {
    render(<Intuition611 values={values} />);
    expect(screen.getByText(/A low T makes the top token dominate; a high T flattens the bars\./)).toBeInTheDocument();
  });

  it("the live region is polite and atomic, and is not the bar list", () => {
    render(<Intuition611 values={values} />);
    const live = document.querySelector('[aria-live="polite"]');
    expect(live).toHaveAttribute("aria-atomic", "true");
    expect(live.closest(".u611-facts")).toBeNull();
  });
});

// Shared suites: pointer drag announces on release only; the emptied box keeps the last good value without an alert.
pointerAnnounceSuite(() => render(<Intuition611 values={values} />));
emptyDraftSuite(() => render(<Intuition611 values={values} />));

describe("Intuition figure: printed numbers are plain", () => {
  it("numberProblems and badNames are clean at the start and after a cut", () => {
    const { container } = render(<Intuition611 values={values} />);
    expect(numberProblems(container)).toEqual([]);
    expect(badNames(container)).toEqual([]);
    fireEvent.click(cutRadio("Top-k, k = 2"));
    expect(numberProblems(container)).toEqual([]);
  });
});

describe("See figure: eight stages walked through in SeeIt", () => {
  it("steps through every stage, lighting the box that matches each step, and the captions carry the bound values", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See611} values={values} label={SEE_LABEL} />);
    const cs = [];
    for (let i = 0; i < 8; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 8`)).toBeInTheDocument();
      expect(litBoxes(), `step ${i}`).toContain(LIT[i]);
      cs.push(document.querySelector(".seeit-caption").textContent);
      if (i < 7) await user.click(nextIn());
    }
    expect(cs).toHaveLength(8);
    for (const c of cs) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN|null/);
    expect(cs[0]).toContain("The model reads");
    expect(cs[1]).toContain("3 tokens");
    expect(cs[2]).toContain("[2.0, 1.0, 0.1]");
    expect(cs[3]).toContain("[2.0, 1.0, 0.1]"); // the scaled logits at T = 1 match the logits
    expect(cs[4]).toContain(`[${P1.map(f4).join(", ")}]`);
    expect(cs[5]).toContain("0.9014");
    expect(cs[6]).toContain("token A");
    expect(cs[7]).toContain("longer context");
  });

  it("the See figure steps show the data for the active step only", () => {
    const { container } = render(<See611 step={4} values={values} animate={false} />);
    const on = [...container.querySelectorAll(".u611-data-step[data-on]")];
    expect(on).toHaveLength(1);
    expect(on[0].textContent).toContain(`${f4(P1[0])}`);
  });

  it("animate=false shows the end state of a step with no moving dots", () => {
    const { container } = render(<See611 step={7} values={values} animate={false} />);
    expect(litBoxes()).toContain("append");
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
  });

  it("the OS reduced-motion setting reaches the figure through SeeIt", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    setMedia("(prefers-reduced-motion: reduce)", true);
    const { container } = render(<SeeIt steps={subject.seeIt.steps} Figure={See611} values={values} label={SEE_LABEL} />);
    for (let i = 0; i < 3; i += 1) await user.click(nextIn());
    expect(screen.getByText("Step 4 of 8")).toBeInTheDocument();
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
  });

  it("no See-it text carries class-material or sample-exam wording, and no step prints e-notation", () => {
    for (let s = 0; s < 8; s += 1) {
      const { container, unmount } = render(<See611 step={s} values={values} animate={false} />);
      expect(container.textContent, `step ${s}`).not.toMatch(SLIDE_REF);
      expect(container.textContent, `step ${s}`).not.toMatch(EXAM_REF);
      expect(container.textContent, `step ${s}`).not.toMatch(/\d[eE][-+]\d/);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      unmount();
    }
  });
});
