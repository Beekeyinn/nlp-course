// 5.2.2 figures through their real components: Intuition (causal grid, temperature slider, five next-word bars, live region) and See (FamilyFlow gpt steps 1 to 6, one-word follow-on steps 7 and 8, inside SeeIt).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { badNames, BLANK_TEXT, numberProblems, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { subject } from "../../../../js/units/u5/text/u5-2-2.js";
import { FAM_WORDS } from "../../../../js/core/lm.js";
import { bind } from "../../subjects/u5-2-2.js";
import Intuition522 from "./u5-2-2-intuition.jsx";
import See522 from "./u5-2-2-see.jsx";

const { values } = bind(subject);

const WORDS = subject.data.nextToken.probs.map(([w]) => w);
const P = subject.data.nextToken.probs.map(([, p]) => p);
const fix4 = (x) => x.toFixed(4);
const sum = (v) => v.reduce((a, b) => a + b, 0);
// Softmax of ln p over T, recomputed: p^(1/T) normalised. Same numbers the figure prints.
const tempP = (T) => {
  const e = P.map((p) => p ** (1 / T));
  const s = sum(e);
  return e.map((x) => x / s);
};
const printed = (T) => tempP(T).map(fix4);
// Spoken live-region text, as the figure words it.
const speak = (T) => {
  const p = tempP(T);
  const top = p.indexOf(Math.max(...p));
  return `Temperature ${T}. Top word ${WORDS[top]} at ${fix4(p[top])}. ${WORDS.map((w, i) => `${w} ${fix4(p[i])}`).join(", ")}.`;
};
const RULE = "Use a number from 0.5 to 2 in steps of 0.1. The figure keeps the last good value.";

const slider = () => screen.getByRole("slider", { name: "Temperature" });
const number = () => screen.getByRole("spinbutton", { name: "Temperature as a number" });
const live = () => document.querySelector('p.sr-only[aria-live="polite"]').textContent;
const vals = (c = document) => [...c.querySelectorAll(".u522-val")].map((n) => n.textContent);
const caption = () => document.querySelector(".u522-cap").textContent;
const alertText = () => screen.queryByRole("alert")?.textContent ?? null;

// Restores a prototype property after a test that fakes overflow.
const saved = [];
function fakeOverflow(sw, cw) {
  for (const prop of ["scrollWidth", "clientWidth"]) {
    saved.push([prop, Object.getOwnPropertyDescriptor(Element.prototype, prop)]);
    const pick = prop === "scrollWidth" ? sw : cw;
    Object.defineProperty(Element.prototype, prop, {
      configurable: true,
      get() {
        return this.classList.contains("mgrid-scroll") ? pick : 0;
      },
    });
  }
}
afterEach(() => {
  for (const [prop, desc] of saved.splice(0)) {
    if (desc) Object.defineProperty(Element.prototype, prop, desc);
    else delete Element.prototype[prop];
  }
});

let errors;
let warns;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
  warns = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
  warns.mockRestore();
});

describe("Intuition figure: real bind() props", () => {
  it("renders with no console error or warning; every printed number and control name is clean", () => {
    const { container } = render(<Intuition522 values={values} />);
    expect(errors).not.toHaveBeenCalled();
    expect(warns).not.toHaveBeenCalled();
    expect(numberProblems(container)).toEqual([]);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
    expect(badNames(container)).toEqual([]);
  });

  it("is a group named for the grid and the temperature; the slider and box have plain names and the printed range", () => {
    render(<Intuition522 values={values} />);
    expect(screen.getByRole("group", { name: "Causal grid and temperature" })).toBeInTheDocument();
    expect(slider()).toHaveAttribute("min", "0.5");
    expect(slider()).toHaveAttribute("max", "2");
    expect(slider()).toHaveAttribute("step", "0.1");
    expect(number()).toHaveAttribute("min", "0.5");
    expect(number()).toHaveAttribute("max", "2");
  });

  it("starts at temperature 1 with the illustrative distribution printed to 4 dp, and the top word marked", () => {
    const { container } = render(<Intuition522 values={values} />);
    expect(slider()).toHaveValue("1");
    expect(number()).toHaveValue(1);
    expect(vals(container)).toEqual(printed(1));
    expect(vals(container)).toEqual(["0.6200", "0.2000", "0.1100", "0.0400", "0.0300"]);
    expect(caption()).toBe("Next word after Generative AI can (illustrative). Top word: create at 0.6200");
    const tops = container.querySelectorAll("li[data-top]");
    expect(tops).toHaveLength(1);
    expect(tops[0].textContent).toContain("create");
    expect(tops[0].textContent).toContain("top");
  });

  it("the causal grid: real table with the context words, the last row framed, 6 of 9 cells open, blocked cells say so", () => {
    const { container } = render(<Intuition522 values={values} />);
    const table = container.querySelector("table.mgrid");
    expect(table.querySelector("caption").textContent).toBe("Which tokens each token reads");
    expect([...table.querySelectorAll("tbody th[scope=row]")].map((th) => th.textContent.replace(" predicts next", ""))).toEqual(["Generative", "AI", "can"]);
    const framed = table.querySelector("tbody tr[data-target]");
    expect(framed.querySelector("th").textContent).toBe("can predicts next");
    expect(table.querySelectorAll("td.mgrid-read")).toHaveLength(6);
    expect(table.querySelectorAll("td.mgrid-block")).toHaveLength(3);
    expect([...table.querySelectorAll("td.mgrid-block")].every((td) => td.textContent === "blocked")).toBe(true);
    expect(container.querySelector(".u522-open").textContent).toBe("Open cells: 6 of 9");
  });

  it("the grid table has sr-only corner text, a th scope on every header, and no empty td", () => {
    const { container } = render(<Intuition522 values={values} />);
    const table = container.querySelector("table.mgrid");
    expect(table.querySelectorAll("th[scope=col]")).toHaveLength(4);
    expect(table.querySelectorAll("th[scope=row]")).toHaveLength(3);
    expect(table.querySelector("th .sr-only").textContent).toBe("Reading token (rows) and token read (columns)");
    for (const td of table.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("no scroll region while the grid fits: no tabindex, no role; it becomes focusable and named only while overflowing", () => {
    const { container, unmount } = render(<Intuition522 values={values} />);
    const scroller = container.querySelector(".mgrid-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    unmount();
    fakeOverflow(900, 300);
    const over = render(<Intuition522 values={values} />);
    const s2 = over.container.querySelector(".mgrid-scroll");
    expect(s2).toHaveAttribute("tabindex", "0");
    expect(s2).toHaveAttribute("role", "group");
    expect(s2).toHaveAttribute("aria-label", "Which tokens each token reads (scrolls sideways)");
    expect(over.container.querySelector(".mgrid-cue").textContent).toBe("The table scrolls sideways.");
  });

  it("every printed number is a real number string at the start and at both ends of the slider", () => {
    const { container } = render(<Intuition522 values={values} />);
    for (const t of ["0.5", "2", "1"]) {
      fireEvent.change(slider(), { target: { value: t } });
      expect(numberProblems(container), `T=${t}`).toEqual([]);
      expect(plainText(container), `T=${t}`).not.toMatch(BLANK_TEXT);
      expect(vals(container).join(" "), `T=${t}`).not.toContain("0.0000");
      expect(live(), `T=${t}`).not.toMatch(BLANK_TEXT);
    }
  });

  it("the slider's extremes print the recomputed distributions: 0.5 sharpens, 2 flattens", () => {
    const { container } = render(<Intuition522 values={values} />);
    fireEvent.change(slider(), { target: { value: "0.5" } });
    expect(vals(container)).toEqual(printed(0.5));
    expect(vals(container)).toEqual(["0.8756", "0.0911", "0.0276", "0.0036", "0.0021"]);
    fireEvent.change(slider(), { target: { value: "2" } });
    expect(vals(container)).toEqual(printed(2));
    expect(vals(container)).toEqual(["0.4060", "0.2306", "0.1710", "0.1031", "0.0893"]);
  });

  it("every control changes at least one printed value: the slider, then the number box", () => {
    const { container } = render(<Intuition522 values={values} />);
    const before = vals(container).join(" ");
    fireEvent.change(slider(), { target: { value: "1.5" } });
    expect(vals(container).join(" ")).not.toBe(before);
    expect(vals(container)).toEqual(printed(1.5));
    const mid = vals(container).join(" ");
    fireEvent.change(number(), { target: { value: "0.5" } });
    expect(vals(container).join(" ")).not.toBe(mid);
    expect(vals(container)).toEqual(printed(0.5));
  });

  it("slider and number box stay in sync", () => {
    render(<Intuition522 values={values} />);
    fireEvent.change(slider(), { target: { value: "1.2" } });
    expect(number()).toHaveValue(1.2);
    fireEvent.change(number(), { target: { value: "1.7" } });
    expect(slider()).toHaveValue("1.7");
  });

  it("Shift plus arrow moves by 0.5 on the slider and the box; plain arrows are left to the browser", () => {
    render(<Intuition522 values={values} />);
    fireEvent.keyDown(slider(), { key: "ArrowRight", shiftKey: true });
    expect(number()).toHaveValue(1.5);
    fireEvent.keyDown(slider(), { key: "ArrowLeft", shiftKey: true });
    expect(number()).toHaveValue(1);
    fireEvent.keyDown(number(), { key: "ArrowUp", shiftKey: true });
    expect(number()).toHaveValue(1.5);
    fireEvent.keyDown(slider(), { key: "ArrowRight" });
    expect(number()).toHaveValue(1.5);
  });

  it("Shift steps clamp at the ends: 0.5 stays 0.5 going down, 2 stays 2 going up", () => {
    render(<Intuition522 values={values} />);
    fireEvent.change(slider(), { target: { value: "0.5" } });
    fireEvent.keyDown(slider(), { key: "ArrowLeft", shiftKey: true });
    expect(number()).toHaveValue(0.5);
    fireEvent.change(slider(), { target: { value: "2" } });
    fireEvent.keyDown(slider(), { key: "ArrowRight", shiftKey: true });
    expect(number()).toHaveValue(2);
  });

  it("invalid entries raise role=alert with aria-invalid and keep the last good value; an emptied draft shows no alert", () => {
    const { container } = render(<Intuition522 values={values} />);
    fireEvent.change(number(), { target: { value: "3" } });
    expect(alertText()).toBe(RULE);
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(slider()).toHaveValue("1");
    expect(vals(container)).toEqual(printed(1));
    fireEvent.change(number(), { target: { value: "1.05" } }); // not a multiple of 0.1
    expect(alertText()).toBe(RULE);
    fireEvent.change(number(), { target: { value: "" } });
    expect(alertText()).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid");
    expect(vals(container)).toEqual(printed(1));
  });

  it("the live region speaks the temperature, the top word and all five probabilities on a keyboard change", () => {
    render(<Intuition522 values={values} />);
    expect(document.querySelector('p.sr-only[aria-live="polite"]')).toHaveAttribute("aria-atomic", "true");
    fireEvent.change(slider(), { target: { value: "1.5" } });
    expect(live()).toBe(speak(1.5));
    expect(live()).toContain("Top word create at");
  });

  it("the live region never reads a raw token or a blank", () => {
    render(<Intuition522 values={values} />);
    for (const t of ["0.5", "2", "1.3"]) {
      fireEvent.change(slider(), { target: { value: t } });
      expect(live()).not.toMatch(BLANK_TEXT);
      expect(live()).toBe(speak(Number(t)));
    }
  });

  it("the probability bars are aria-hidden SVG: the printed numbers and words carry the meaning", () => {
    const { container } = render(<Intuition522 values={values} />);
    container.querySelectorAll(".u522-svg").forEach((s) => expect(s).toHaveAttribute("aria-hidden", "true"));
    const keys = [...container.querySelectorAll(".u522-bar")].map((li) => li.querySelector(".u522-key").textContent);
    // The top marker sits after a real space: "create top", not "createtop".
    expect(keys).toEqual(WORDS.map((w, i) => (i === 0 ? "create top" : w)));
    const items = keys.map((k) => k.replace(" top", ""));
    expect(items).toEqual(WORDS);
  });

  it("the hint says that other stands for a lump of words, and the range", () => {
    const { container } = render(<Intuition522 values={values} />);
    expect(container.querySelector(".u522-hint").textContent).toContain("The word other stands for all remaining words, treated as one choice.");
    expect(container.querySelector(".u522-hint").textContent).toContain("from 0.5 to 2");
  });
});

pointerAnnounceSuite(() => render(<Intuition522 values={values} />));
emptyDraftSuite(() => render(<Intuition522 values={values} />));

describe("See figure: FamilyFlow gpt steps 1 to 6, then the one-word follow-on (steps 7 and 8)", () => {
  const steps = subject.seeIt.steps;
  const IDS = [["tokens"], ["pos"], ["attn"], ["row"], ["logits"], ["soft"], ["pick"], ["append"]];
  const boxes = () => [...document.querySelectorAll(".flow-box")];
  const current = () => boxes().filter((b) => b.getAttribute("aria-current") === "step").map((b) => b.dataset.node);
  const stripItems = () => [...screen.getByRole("group", { name: /data at this step/ }).querySelectorAll("dd")].map((d) => d.textContent);
  const cellsOf = (node) => [...document.querySelectorAll(`.flow-box[data-node="${node}"] .flow-cell`)].map((c) => c.textContent);
  const FOLLOW_CTX = "the cat sat on the";

  it("step 1 to 6 draw six FamilyFlow boxes; step 7 and 8 draw the four follow-on boxes", () => {
    for (let s = 0; s < 6; s++) {
      const { unmount } = render(<See522 step={s} values={values} animate={false} />);
      expect(boxes().map((b) => b.dataset.node), `step ${s + 1}`).toEqual(["tokens", "pos", "attn", "row", "logits", "soft"]);
      unmount();
    }
    for (let s = 6; s < 8; s++) {
      const { unmount } = render(<See522 step={s} values={values} animate={false} />);
      expect(boxes().map((b) => b.dataset.node), `step ${s + 1}`).toEqual(["ctx", "stack", "pick", "append"]);
      unmount();
    }
  });

  it("aria-current lights exactly the box of each step: FamilyFlow stages, then pick (step 7) and append (step 8)", () => {
    for (let s = 0; s < 8; s++) {
      const { unmount } = render(<See522 step={s} values={values} animate={false} />);
      expect(current(), `step ${s + 1}`).toEqual(IDS[s]);
      unmount();
    }
  });

  it("the follow-on boxes before the step are done and after it idle, as the stage states say", () => {
    const { container } = render(<See522 step={6} values={values} animate={false} />);
    expect(container.querySelector('[data-node="ctx"]')).toHaveAttribute("data-state", "done");
    expect(container.querySelector('[data-node="stack"]')).toHaveAttribute("data-state", "done");
    expect(container.querySelector('[data-node="pick"]')).toHaveAttribute("data-state", "active");
    expect(container.querySelector('[data-node="append"]')).toHaveAttribute("data-state", "idle");
  });

  it("the attention grid prints blocked in the 10 cells right of the diagonal (text, not colour alone)", () => {
    render(<See522 step={2} values={values} animate={false} />);
    const cells = cellsOf("attn");
    expect(cells.filter((c) => c === "blocked")).toHaveLength(10);
  });

  it("the toy label names it hand-set", () => {
    render(<See522 step={0} values={values} animate={false} />);
    expect(document.body.innerHTML).toContain("GPT toy forward pass, hand-set numbers");
  });

  it("step 6 prints every word's probability at 4 dp, and the highest is mat at 0.4373", () => {
    const { container } = render(<See522 step={5} values={values} animate={false} />);
    const text = container.textContent;
    const probs = values.fam.probs;
    expect(text).toContain(FAM_WORDS.map((w, i) => `${w} ${fix4(probs[i])}`).join(", "));
    expect(fix4(Math.max(...probs))).toBe("0.4373");
    expect(text).toContain("0.4373");
    expect(container.textContent).not.toMatch(BLANK_TEXT);
  });

  it("the In and Out strip: step 7 lists the probabilities in and mat out; step 8 the tokens and the appended word", () => {
    render(<See522 step={6} values={values} animate={false} />);
    // Strip cells read "Name = value".
    const s7 = stripItems();
    expect(s7).toHaveLength(2);
    expect(s7[0]).toBe(`Probabilities = ${FAM_WORDS.map((w, i) => `${w} ${fix4(values.fam.probs[i])}`).join(", ")}`);
    expect(s7[1]).toBe("Highest-probability word = mat");
    cleanup();
    render(<See522 step={7} values={values} animate={false} />);
    expect(stripItems()).toEqual([`Tokens = ${FOLLOW_CTX}`, "Word = mat", "Tokens = the cat sat on the mat"]);
  });

  it("no moving dot when animate is off at the end state of either part", () => {
    const { container, unmount } = render(<See522 step={5} values={values} animate={false} />);
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
    unmount();
    const b = render(<See522 step={7} values={values} animate={false} />);
    expect(b.container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
  });

  it("every box that has dialog maths opens a dialog with live text; Escape closes it", async () => {
    const { container } = render(<See522 step={5} values={values} animate={false} />);
    const buttons = [...container.querySelectorAll("button.flow-box")];
    expect(buttons.length).toBeGreaterThan(0);
    for (const btn of buttons) {
      fireEvent.click(btn);
      const dialog = await screen.findByRole("dialog");
      expect(dialog.textContent.trim().length).toBeGreaterThan(0);
      expect(dialog.textContent).not.toMatch(BLANK_TEXT);
      fireEvent.keyDown(dialog, { key: "Escape" });
      await act(async () => {});
    }
  });

  it("walks eight captions with Next, the step counter, and the current box each time; each caption is filled", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={steps} Figure={See522} values={values} label="GPT toy: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    for (let i = 0; i < 8; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 8`)).toBeInTheDocument();
      expect(current(), `step ${i + 1}`).toEqual(IDS[i]);
      expect(document.querySelector(".seeit-caption").textContent, `step ${i + 1}`).not.toMatch(BLANK_TEXT);
      if (i < 7) await user.click(within(fig).getByRole("button", { name: "Next" }));
    }
    expect(document.querySelector(".seeit-caption").textContent).toBe("The text is now 6 tokens long and goes through the same stack again for the next word.");
  });

  it("caption 6 names the hand-set toy and the bound probability; caption 7 names the pick", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={steps} Figure={See522} values={values} label="GPT toy: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    for (let i = 0; i < 5; i += 1) await user.click(within(fig).getByRole("button", { name: "Next" }));
    expect(document.querySelector(".seeit-caption").textContent).toBe("Softmax turns the 7 logits into probabilities; the highest is mat at 0.4373 in this hand-set toy.");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    expect(document.querySelector(".seeit-caption").textContent).toBe("Pick the highest-probability word, mat, and append it to the tokens.");
  });

  // Step 6 to 7 swaps the FamilyFlow for the follow-on flow. The focused box unmounts; focus must land on the root, not body.
  it("the step 6 to 7 swap keeps focus on the root: focus is never left on body", () => {
    const { container, rerender } = render(<See522 step={5} values={values} animate={false} />);
    const root = container.querySelector(".fam-root");
    expect(root).toBeTruthy();
    const soft = document.querySelector('.flow-box[data-node="soft"]');
    soft.focus();
    expect(soft).toHaveFocus();
    rerender(<See522 step={6} values={values} animate={false} />);
    expect(container.querySelector(".fam-root")).toBe(root);
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(root);
  });

  it("reduced motion: Play is off and the figure gets animate=false, so no dot moves", () => {
    const original = window.matchMedia;
    window.matchMedia = (q) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    try {
      const { container } = render(<SeeIt steps={steps} Figure={See522} values={values} label="GPT toy: step by step" />);
      expect(screen.getByRole("button", { name: "Play steps" })).toHaveAttribute("aria-disabled", "true");
      expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
    } finally {
      window.matchMedia = original;
    }
  });
});
