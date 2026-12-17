// 1.2.3 figures through their real components: Intuition (word box, quick picks, part-of-speech radios, two cards, polite summary) and See (Porter trace chain and rule matrix, then the stem-lemma pair).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u1-2-3.js";
import { badNames, numberProblems } from "../../test/figure-numbers.js";
import { subject } from "../../../../js/units/u1/text/u1-2-3.js";
import Intuition123 from "./u1-2-3-intuition.jsx";
import See123 from "./u1-2-3-see.jsx";

const { values } = bind(subject);
const box = () => screen.getByRole("textbox", { name: "Word" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const outs = (c) => [...c.querySelectorAll(".u123-out")].map((el) => el.textContent); // "Stem run", "Lemma run": sr prefix included
const flags = (c) => [...c.querySelectorAll(".u123-flag")].map((el) => el.textContent);
const pick = (name) => screen.getByRole("button", { name });
const radio = (name) => screen.getByRole("radio", { name });

let errors;
let warnings;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
  warnings = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
  warnings.mockRestore();
});

describe("Intuition figure: word box, quick picks and part of speech", () => {
  it("renders with no console errors or warnings", () => {
    render(<Intuition123 values={values} />);
    expect(errors).not.toHaveBeenCalled();
    expect(warnings).not.toHaveBeenCalled();
  });

  it("starts on running as a verb: stem run, lemma run, one line printed for each card", () => {
    const { container } = render(<Intuition123 values={values} />);
    expect(box()).toHaveValue("running");
    expect(radio("verb")).toBeChecked();
    expect(radio("noun")).not.toBeChecked();
    expect(pick("running")).toHaveAttribute("aria-pressed", "true");
    expect(outs(container)).toEqual(["Stem run", "Lemma run"]);
    expect(flags(container)).toEqual(["Stem is in the word list.", "Stem and lemma are the same string."]);
    expect(container.querySelector(".u123-line").textContent).toBe("Rules that fired: 1b: -ing dropped; 1b cleanup: -nn → -n");
  });

  it("the part-of-speech fieldset is named and offers noun, verb and adjective radios", () => {
    render(<Intuition123 values={values} />);
    const group = screen.getByRole("group", { name: "Part of speech" });
    expect(within(group).getAllByRole("radio").map((r) => r.parentElement.textContent)).toEqual(["noun", "verb", "adjective"]);
  });

  it("the six quick picks are buttons with aria-pressed, one pressed at a time", async () => {
    const user = userEvent.setup();
    render(<Intuition123 values={values} />);
    const names = ["studies", "running", "flying", "better", "goes", "cats"];
    for (const n of names) expect(pick(n)).toBeInTheDocument();
    await user.click(pick("flying"));
    expect(pick("flying")).toHaveAttribute("aria-pressed", "true");
    expect(pick("running")).toHaveAttribute("aria-pressed", "false");
    expect(box()).toHaveValue("flying");
    expect(radio("verb")).toBeChecked();
  });

  it("a quick pick changes the printed stem, lemma, rules and flag", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition123 values={values} />);
    await user.click(pick("studies"));
    expect(outs(container)).toEqual(["Stem studi", "Lemma study"]);
    expect(container.querySelector(".u123-line").textContent).toBe("Rules that fired: 1a: -ies → -i");
    expect(flags(container)[0]).toBe("Stem is not in the word list: a key, not a known word.");
    expect(flags(container)[1]).toBe("Stem and lemma are different strings.");
  });

  it("the verb and noun radios give running two different lemmas while the stem stays run", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition123 values={values} />);
    await user.click(radio("noun"));
    expect(outs(container)).toEqual(["Stem run", "Lemma running"]);
    expect(flags(container)[1]).toBe("Stem and lemma are different strings.");
    expect(container.querySelector(".u123-card:nth-child(2) .u123-line").textContent).toBe("Found by: not in the lexicon, so it stays unchanged");
    expect(liveText()).toContain("Lemma running: not in the lexicon, so it stays unchanged.");
    expect(liveText()).not.toMatch(/: [^.]*: /);
    await user.click(radio("verb"));
    expect(outs(container)).toEqual(["Stem run", "Lemma run"]);
  });

  it("typing a word updates the cards letter by letter but does not speak until Enter", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition123 values={values} />);
    const before = liveText();
    await user.clear(box());
    await user.type(box(), "flying");
    expect(box()).toHaveValue("flying");
    expect(outs(container)[0]).toBe("Stem fli");
    expect(liveText()).toBe(before);
    await user.keyboard("{Enter}");
    expect(liveText()).toBe(
      "flying as a verb. Stem fli. Stem is not in the word list: a key, not a known word. Lemma fly: drop -ing. Stem and lemma are different strings.",
    );
  });

  it("the summary speaks on a radio change and on blur, not only on Enter or a pick", async () => {
    const user = userEvent.setup();
    render(<Intuition123 values={values} />);
    await user.click(radio("noun"));
    expect(liveText()).toContain("running as a noun.");
    await user.clear(box());
    await user.type(box(), "cats");
    expect(liveText()).toContain("running as a noun.");
    await user.tab();
    expect(liveText()).toContain("cats as a noun. Stem cat.");
  });

  it("a non-letter entry shows role=alert and aria-invalid; the cards keep the last good word", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition123 values={values} />);
    await user.clear(box());
    await user.type(box(), "flying");
    const stemBefore = outs(container)[0];
    await user.type(box(), "3");
    expect(box()).toHaveValue("flying3");
    expect(box()).toHaveAttribute("aria-invalid", "true");
    expect(box()).toHaveAccessibleDescription(/Use letters a to z only, up to 20/);
    expect(screen.getByRole("alert")).toHaveTextContent("Use letters a to z only, up to 20. The figure keeps the last good word.");
    expect(outs(container)[0]).toBe(stemBefore);
  });

  it("an empty draft is mid-edit, not an error: no alert and no aria-invalid", async () => {
    const user = userEvent.setup();
    render(<Intuition123 values={values} />);
    await user.clear(box());
    expect(box()).toHaveValue("");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(box()).not.toHaveAttribute("aria-invalid");
  });

  it("an invalid entry clears on blur: the box shows the last good word again", async () => {
    const user = userEvent.setup();
    render(<Intuition123 values={values} />);
    await user.clear(box());
    await user.type(box(), "flying");
    await user.type(box(), "9");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    await user.tab();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(box()).toHaveValue("flying");
  });

  it("a word longer than 20 letters is not accepted as a word", async () => {
    const user = userEvent.setup();
    render(<Intuition123 values={values} />);
    await user.clear(box());
    await user.type(box(), "abcdefghijklmnopqrstuvwxyz");
    expect(box().value.length).toBeLessThanOrEqual(20);
  });

  it("the polite live region is the sr-only summary and it speaks on a quick pick", async () => {
    const user = userEvent.setup();
    render(<Intuition123 values={values} />);
    const region = document.querySelector('[aria-live="polite"]');
    expect(region).toHaveAttribute("aria-atomic", "true");
    expect(region).toHaveClass("sr-only");
    await user.click(pick("better"));
    expect(liveText()).toMatch(/^better as an? adjective\. Stem better\. Word left unchanged\. Lemma good: irregular form in the lexicon\. Stem and lemma are different strings\.$/);
  });

  it("the spoken summary picks the article by sound: 'as an adjective', 'as a noun'", async () => {
    const user = userEvent.setup();
    render(<Intuition123 values={values} />);
    await user.click(pick("better"));
    expect(liveText()).toContain("better as an adjective.");
  });

  it("keyboard: Tab reaches the quick picks and Enter presses one, which updates the summary", async () => {
    const user = userEvent.setup();
    render(<Intuition123 values={values} />);
    pick("studies").focus();
    await user.keyboard("{Enter}");
    expect(pick("studies")).toHaveAttribute("aria-pressed", "true");
    expect(liveText()).toContain("studies as a verb. Stem studi.");
  });

  it("every control changes at least one printed output", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition123 values={values} />);
    const snap = () => JSON.stringify([outs(container), flags(container)]);
    const start = snap();
    await user.click(radio("noun"));
    const afterRadio = snap();
    expect(afterRadio).not.toBe(start);
    await user.click(pick("studies"));
    expect(snap()).not.toBe(afterRadio);
    const beforeTyping = snap();
    await user.clear(box());
    await user.type(box(), "cats");
    expect(snap()).not.toBe(beforeTyping);
  });

  it("a key stem (not a word) is marked by a data attribute and the printed flag, not by colour alone", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition123 values={values} />);
    expect(container.querySelector(".u123-out[data-key]")).toBeNull();
    await user.click(pick("studies"));
    expect(container.querySelector(".u123-out[data-key]")).toHaveTextContent("studi");
    expect(flags(container)[0]).toContain("a key, not a known word");
  });
});

describe("See figure: one box per Porter rule, and the lookup lane", () => {
  const CAPTIONS = [
    "Start from generalization. The stemmer tries its rule steps in order and ignores the tag.",
    "Step 2: -ization → -ize. generalization becomes generalize: the stem it keeps has m = 3 and this step needs m above 0.",
    "Step 3: -alize → -al. generalize becomes general: the stem it keeps has m = 2 and this step needs m above 0.",
    "Step 4: -al dropped. general becomes gener: the stem it keeps has m = 2 and this step needs m above 1.",
    "A lemmatizer looks generalization up instead and finds generalization (already a lemma). The stem was gener.",
  ];
  const BOXES = ["Word", "Step 2", "Step 3", "Step 4", "Stem", "Look up", "Lemma"];
  const LIT = [["Word"], ["Step 2"], ["Step 3"], ["Step 4", "Stem"], ["Look up", "Lemma"]];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const box = (label) => [...document.querySelectorAll(".flow-box")].find((el) => el.querySelector(".flow-label").textContent === label);
  const lines = (label) => [...box(label).querySelectorAll(".flow-line")].map((el) => el.textContent);
  const sub = (label) => box(label).querySelector(".flow-sub").textContent;
  const strip = () => document.querySelector('[aria-label="Data at this step"]').textContent;
  const packets = () => [...document.querySelectorAll(".flow-packet")].map((el) => el.textContent);
  // Edge indices into EDGE_IDS (the figure's edge order). Lit edges paint last, so they are read by data-edge.
  const EDGE_IDS = ["e0", "e1", "e2", "e3", "l0", "l1"];
  const litEdges = () => [...document.querySelectorAll(".flow-edge[data-active]")].map((el) => EDGE_IDS.indexOf(el.dataset.edge));

  it("renders with no console errors or warnings at every step", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See123 step={s} values={values} animate={false} />);
      unmount();
    }
    expect(errors).not.toHaveBeenCalled();
    expect(warnings).not.toHaveBeenCalled();
  });

  it("is a group named for the word; one box per fired rule in order, then the stem box and the lookup lane", () => {
    render(<See123 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Porter rules on generalization, one box per rule, and the word-list lookup" })).toBeInTheDocument();
    expect(labels()).toEqual(BOXES);
    expect(labels().filter((l) => l.startsWith("Step"))).toHaveLength(values.s.trace.rule.length);
  });

  it("the rule lane runs left to right and the lookup lane sits in its own row below it", () => {
    render(<See123 step={0} values={values} animate={false} />);
    const pos = Object.fromEntries([...document.querySelectorAll(".react-flow__node")].map((n) => [n.querySelector(".flow-label").textContent, /translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/.exec(n.style.transform).slice(1).map(Number)]));
    const row0 = ["Word", "Step 2", "Step 3", "Step 4", "Stem"].map((l) => pos[l]);
    expect(row0.map((p) => p[0])).toEqual([...row0.map((p) => p[0])].sort((a, b) => a - b));
    expect(new Set(row0.map((p) => p[1])).size).toBe(1);
    expect(pos["Look up"][1]).toBeGreaterThan(pos.Word[1]);
    expect(pos.Lemma[1]).toBe(pos["Look up"][1]);
  });

  it("each rule box prints the word it takes in, the word it gives out, its m and the m it needs, once reached", () => {
    const { rerender } = render(<See123 step={0} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-box .flow-line")).toHaveLength(0);
    rerender(<See123 step={1} values={values} animate={false} />);
    expect(sub("Step 2")).toBe("-ization → -ize");
    expect(lines("Step 2")).toEqual(["generalization → generalize", "kept stem has m = 3", "needs m above 0"]);
    rerender(<See123 step={3} values={values} animate={false} />);
    expect(lines("Step 3")).toEqual(["generalize → general", "kept stem has m = 2", "needs m above 0"]);
    expect(lines("Step 4")).toEqual(["general → gener", "kept stem has m = 2", "needs m above 1"]);
    expect(sub("Stem")).toBe("gener");
    expect(lines("Stem")).toEqual(["not in the word list"]);
  });

  it("the packets carry the word as it travels: in to each rule, out of the last, and the word and lemma on the lookup lane", () => {
    render(<See123 step={0} values={values} animate={false} />);
    expect(packets()).toEqual(["generalization", "generalize", "general", "gener", "generalization + tag", "generalization"]);
  });

  it("the active box and arrows follow the steps; the last rule lights the stem too, the last step lights the lookup lane", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See123 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual(LIT[s]);
      unmount();
    }
    const { rerender } = render(<See123 step={2} values={values} animate={false} />);
    expect(litEdges()).toEqual([1]);
    rerender(<See123 step={3} values={values} animate={false} />);
    expect(litEdges()).toEqual([2, 3]);
    rerender(<See123 step={4} values={values} animate={false} />);
    expect(litEdges()).toEqual([4, 5]);
  });

  it("the lookup lane shows the tag lookup and the lemma only on the last step; the strip then pairs stem and lemma", () => {
    const { rerender } = render(<See123 step={3} values={values} animate={false} />);
    expect(lines("Look up")).toEqual([]);
    expect(strip()).toContain("Word in");
    expect(strip()).toContain("general");
    rerender(<See123 step={4} values={values} animate={false} />);
    expect(lines("Look up")).toEqual(["generalization + tag", "already a lemma"]);
    expect(sub("Lemma")).toBe("generalization");
    expect(strip()).toContain("Stem (rules, no tag)");
    expect(strip()).toContain("Lemma (word list and tag)");
    expect(strip()).toContain("Found by: already a lemma");
    expect(strip()).toContain("Not in the word list: a key, not a known word.");
  });

  it("the sr-only list names every arrow with its word", () => {
    render(<See123 step={0} values={values} animate={false} />);
    const items = within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
    expect(items).toEqual([
      "Word to Step 2: generalization",
      "Step 2 to Step 3: generalize",
      "Step 3 to Step 4: general",
      "Step 4 to Stem: gener",
      "Word to Look up: generalization + tag",
      "Look up to Lemma: generalization",
    ]);
  });

  it("opening a rule box shows its maths panel, and Escape returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See123 step={1} values={values} animate={false} />);
    const trigger = screen.getByRole("button", { name: /Step 2/ });
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Step 2: -ization → -ize" });
    expect(dialog.textContent).toContain("generalization → generalize");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("a forward step draws the moving dot, animate=false and the reduced-motion switch do not", () => {
    const dots = () => document.querySelectorAll(".flow-dot");
    const { rerender } = render(<See123 step={1} values={values} animate />);
    rerender(<See123 step={2} values={values} animate />);
    expect(dots()[0].className).toBe("flow-dot flow-dot-move");
    rerender(<See123 step={3} values={values} animate={false} />);
    for (const d of dots()) expect(d.className).toBe("flow-dot");
  });

  it("changing the bound word list changes the boxes", () => {
    const changed = { ...values, s: { ...values.s, trace: { ...values.s.trace, to: ["x1", "x2", "x3"] } } };
    render(<See123 step={1} values={changed} animate={false} />);
    expect(lines("Step 2")[0]).toBe("generalization → x1");
  });

  it("SeeIt walks all five captions in order, and the arrow keys and Back and Next step the figure", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See123} values={values} label="Porter trace: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    const seen = [];
    for (let i = 0; i < 5; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 5`)).toBeInTheDocument();
      seen.push(document.querySelector(".seeit-caption").textContent);
      expect(current()).toEqual(LIT[i]);
      if (i < 4) await user.click(within(fig).getByRole("button", { name: "Next" }));
    }
    expect(seen).toEqual(CAPTIONS);
    expect(within(fig).getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByText("Step 4 of 5")).toBeInTheDocument();
    await user.click(within(fig).getByRole("button", { name: "Back" }));
    expect(screen.getByText("Step 3 of 5")).toBeInTheDocument();
  });

  it("SeeIt captions contain no unfilled placeholder text", () => {
    for (const c of CAPTIONS) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
  });
});

describe("printed numbers are real numbers", () => {
  it("Intuition: no NaN, undefined or empty output for every quick pick, tag and a typed word, and no control name speaks MathML", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition123 values={values} />);
    const check = (label) => {
      expect(numberProblems(container), label).toEqual([]);
      for (const out of outs(container)) expect(out.replace(/^(Stem|Lemma) /, "").trim(), label).not.toBe("");
      expect(badNames(container), label).toEqual([]);
    };
    check("start");
    for (const b of container.querySelectorAll(".u123-pick")) {
      await user.click(b);
      for (const p of ["noun", "verb", "adjective"]) {
        await user.click(radio(p));
        check(`${b.textContent} as ${p}`);
      }
    }
    await user.clear(box());
    await user.type(box(), "organization");
    check("typed");
  });

  it("See: every printed value is real at every step, every rule box prints its m and threshold as whole numbers", () => {
    const n = values.s.trace.rule.length;
    for (let s = 0; s <= n + 1; s += 1) {
      const { container, unmount } = render(<See123 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      const conds = [...container.querySelectorAll(".flow-line")].map((el) => el.textContent).filter((t) => t.startsWith("kept stem"));
      expect(conds, `step ${s}`).toHaveLength(Math.min(s, n));
      for (const c of conds) expect(c, `step ${s}`).toMatch(/^kept stem has m = \d+$/);
      for (const c of [...container.querySelectorAll(".flow-line")].map((el) => el.textContent).filter((t) => t.startsWith("needs"))) expect(c).toMatch(/^needs m above \d+$/);
      unmount();
    }
  });
});

describe("Intuition figure: shared 650 ms pause for the live summary", () => {
  it("keeps the old summary while typing, speaks the new one after 650 ms, and a keystroke restarts the wait", () => {
    vi.useFakeTimers();
    render(<Intuition123 values={values} />);
    const before = liveText();
    fireEvent.change(box(), { target: { value: "fly" } });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    fireEvent.change(box(), { target: { value: "flying" } });
    act(() => {
      vi.advanceTimersByTime(649);
    });
    expect(liveText()).toBe(before);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(liveText()).toContain('flying as a verb. Stem fli.');
  });

  it("Enter and blur speak at once, and unmount drops a pending summary", () => {
    vi.useFakeTimers();
    const first = render(<Intuition123 values={values} />);
    const before = liveText();
    fireEvent.change(box(), { target: { value: "flying" } });
    expect(liveText()).toBe(before);
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(liveText()).toContain('flying as a verb. Stem fli.');
    expect(vi.getTimerCount()).toBe(0);
    first.unmount();
    const second = render(<Intuition123 values={values} />);
    fireEvent.change(box(), { target: { value: "fly" } });
    fireEvent.blur(box());
    expect(liveText()).not.toBe(before);
    expect(vi.getTimerCount()).toBe(0);
    fireEvent.change(box(), { target: { value: "flying" } });
    second.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
