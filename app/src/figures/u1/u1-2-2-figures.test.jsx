// 1.2.2 figures through their real components: Intuition (merge slider, number box, pair bars, corpus chips, live summary) and See (six-stage Flow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { subject } from "../../../../js/units/u1/text/u1-2-2.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u1-2-2.js";
import { badNames, numberProblems } from "../../test/figure-numbers.js";
import Intuition122 from "./u1-2-2-intuition.jsx";
import See122 from "./u1-2-2-see.jsx";

const { values } = bind(subject);
const slider = () => screen.getByRole("slider", { name: "Merges done" });
const number = () => screen.getByRole("spinbutton", { name: "Merges done as a number" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const bars = (c) =>
  [...c.querySelectorAll(".u122-bar")].map((li) => ({
    pair: li.querySelector(".u122-pair").textContent,
    val: li.querySelector(".u122-val").textContent,
    tag: li.querySelector(".u122-tag").textContent,
  }));
const notes = (c) => [...c.querySelectorAll(".u122-note")].map((n) => n.textContent);
const wordNames = (c) => [...c.querySelectorAll(".u122-wname")].map((el) => el.textContent);
const mergedChips = (c) => [...c.querySelectorAll(".u122-chip[data-merged]")].map((el) => el.textContent);
const allChips = (c) => [...c.querySelectorAll(".u122-chip")];

describe("Intuition figure: merge slider and number box", () => {
  it("the slider is labelled Merges done, runs 0 to 15, starts at 0; the number box has its own name", () => {
    render(<Intuition122 values={values} />);
    expect(slider()).toHaveAttribute("type", "range");
    expect(slider()).toHaveAttribute("min", "0");
    expect(slider()).toHaveAttribute("max", "15");
    expect(slider()).toHaveValue("0");
    expect(number()).toHaveValue(0);
  });

  it("renders without console errors", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Intuition122 values={values} />);
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it("initial printed values: five pair bars with the picked pair and the tie, the tie note, and the corpus note", () => {
    const { container } = render(<Intuition122 values={values} />);
    expect(bars(container)).toEqual([
      { pair: "e + s", val: "9", tag: "picked" },
      { pair: "s + t", val: "9", tag: "tied" },
      { pair: "t + </w>", val: "9", tag: "tied" },
      { pair: "w + e", val: "8", tag: "" },
      { pair: "l + o", val: "7", tag: "" },
    ]);
    expect(notes(container)).toEqual([
      "3 pairs tie at 9: the pair seen first is picked.",
      "95 symbols in the corpus, vocabulary 11. Merged so far: none.",
    ]);
  });

  it("the corpus words are chips with a plain-text twin; the chips are hidden from AT and the end marker is spoken as text", () => {
    const { container } = render(<Intuition122 values={values} />);
    expect(wordNames(container)).toEqual(["low ×5", "lower ×2", "newest ×6", "widest ×3", "lowest (new)"]);
    for (const chips of container.querySelectorAll(".u122-chips")) expect(chips).toHaveAttribute("aria-hidden", "true");
    const twins = [...container.querySelectorAll(".sr-only")].map((el) => el.textContent);
    expect(twins).toContain("l o w end marker");
    expect(twins).toContain("l o w e s t end marker");
  });

  it("moving the slider changes the bars, the corpus note and the merged chips together", () => {
    const { container } = render(<Intuition122 values={values} />);
    const before = notes(container).join("|");
    fireEvent.change(slider(), { target: { value: "3" } });
    expect(number()).toHaveValue(3);
    expect(notes(container)[1]).toBe("68 symbols in the corpus, vocabulary 14. Merged so far: es, est, est</w>.");
    expect(notes(container).join("|")).not.toBe(before);
    // es was merged again into est at merge 2, so only est and est</w> are left as chips.
    expect(mergedChips(container)).not.toContain("es");
    expect(mergedChips(container)).toContain("est</w>");
    expect(bars(container)[0]).toEqual({ pair: "l + o", val: "7", tag: "picked" });
  });

  it("typing a whole number in the number box moves the slider and the figure", () => {
    const { container } = render(<Intuition122 values={values} />);
    fireEvent.change(number(), { target: { value: "5" } });
    expect(slider()).toHaveValue("5");
    expect(notes(container)[1]).toBe("54 symbols in the corpus, vocabulary 16. Merged so far: es, est, est</w>, lo, low.");
    expect(mergedChips(container)).toContain("low");
  });

  it("Shift with an arrow key moves the slider by 5 and clamps at 0 and 15", async () => {
    const user = userEvent.setup();
    render(<Intuition122 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("5");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}{Shift>}{ArrowRight}{/Shift}{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("15");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("10");
    fireEvent.change(slider(), { target: { value: "2" } });
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("0");
    number().focus();
    fireEvent.change(number(), { target: { value: "12" } });
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("15");
    expect(number()).toHaveValue(15);
  });

  it("an out-of-range entry shows an alert, keeps the last good value, and blur restores the box", () => {
    const { container } = render(<Intuition122 values={values} />);
    fireEvent.change(number(), { target: { value: "3" } });
    fireEvent.change(number(), { target: { value: "16" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 0 to 15. The figure keeps the last good value.");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/whole number from 0 to 15/);
    expect(slider()).toHaveValue("3");
    expect(notes(container)[1]).toContain("Merged so far: es, est, est</w>.");
    fireEvent.blur(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).toHaveValue(3);
  });

  it("a fraction is an invalid entry; an emptied number box is mid-edit and shows no alert", async () => {
    const user = userEvent.setup();
    render(<Intuition122 values={values} />);
    fireEvent.change(number(), { target: { value: "1.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 0 to 15");
    await user.clear(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(slider()).toHaveValue("0");
  });

  it("the polite live summary speaks the count, the next pair and the new word, with the end marker spoken as text", () => {
    render(<Intuition122 values={values} />);
    expect(liveText()).toBe(
      "0 merges done. The corpus has 95 symbols and the vocabulary 11. Next pair e + s, 9 times, tied with 2 other pairs. lowest is 7 pieces: l o w e s t end marker.",
    );
    expect(liveText()).not.toContain("</w>");
    fireEvent.change(slider(), { target: { value: "5" } });
    expect(liveText()).toContain("5 merges done. The corpus has 54 symbols and the vocabulary 16. Next pair n + e, 6 times, tied with 2 other pairs.");
    expect(liveText()).toContain("lowest is 2 pieces:");
  });

  it("the live summary speaks the end marker as a separate word after a piece (est</w> -> 'est end marker')", () => {
    render(<Intuition122 values={values} />);
    fireEvent.change(slider(), { target: { value: "5" } });
    expect(liveText()).toContain("low est end marker.");
    expect(liveText()).not.toMatch(/[a-z]end marker|\s{2,}/);
  });

  it("during a pointer drag the live summary is muted; it speaks the final value on pointer release", () => {
    render(<Intuition122 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "8" } });
    expect(number()).toHaveValue(8);
    expect(liveText()).toContain("0 merges done.");
    fireEvent.pointerUp(slider());
    expect(liveText()).toContain("8 merges done.");
  });

  it("a pointer cancel and a keydown both end a drag, so the live summary is never left muted", async () => {
    const user = userEvent.setup();
    render(<Intuition122 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "4" } });
    fireEvent.pointerCancel(slider());
    expect(liveText()).toContain("4 merges done.");
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "6" } });
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(liveText()).toContain("11 merges done.");
  });

  it("at the full run (15 merges) the empty state shows: no pair is left, and every chip is one symbol", () => {
    const { container } = render(<Intuition122 values={values} />);
    fireEvent.change(slider(), { target: { value: "15" } });
    expect(notes(container)[0]).toBe("No pair is left: every word is one symbol.");
    expect(bars(container)).toEqual([]);
    expect(liveText()).toContain("No pair is left to merge.");
    // Core at 15 merges: each corpus word is one symbol; lowest is low + est</w>.
    expect(allChips(container).map((el) => el.textContent)).toEqual(["low</w>", "lower</w>", "newest</w>", "widest</w>", "low", "est</w>"]);
    expect(wordNames(container)).toHaveLength(5);
  });

  it("a tied pick says so in words, not colour: the picked row carries the word picked and the tied rows carry the word tied", () => {
    const { container } = render(<Intuition122 values={values} />);
    expect(bars(container).map((b) => b.tag)).toEqual(["picked", "tied", "tied", "", ""]);
    expect(container.querySelector('.u122-bar[data-pick] .u122-tag').textContent).toBe("picked");
  });
});

describe("See figure: count, pick and merge repeat round a loop", () => {
  const STAGES = ["Corpus", "Split", "Count pairs", "Pick best", "Merge", "Encode"];
  const LOOP_BOXES = ["Count pairs", "Pick best", "Merge"];
  // Box and arrow lit at each of the ten steps. Edge indices into EDGE_IDS: 0..4 forward, 5 = the loop edge.
  const EDGE_IDS = ["e0", "e1", "e2", "e3", "e4", "again"];
  const LIT_BOXES = [["Corpus"], ["Split"], ["Count pairs"], ["Pick best"], ["Merge"], LOOP_BOXES, LOOP_BOXES, LOOP_BOXES, LOOP_BOXES, ["Encode"]];
  const LIT_EDGES = [[], [0], [1], [2], [3], [2, 3, 5], [2, 3, 5], [2, 3, 5], [2, 3, 5], [4]];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  // Lit edges are read by data-edge: lit edges paint last, so DOM position is not edge order.
  const litEdges = () => [...document.querySelectorAll(".flow-edge[data-active]")].map((el) => EDGE_IDS.indexOf(el.dataset.edge));
  const packets = () => [...document.querySelectorAll(".flow-packet")].map((el) => el.textContent);
  const dots = () => document.querySelectorAll(".flow-dot");
  const box = (label) => [...document.querySelectorAll(".flow-box")].find((el) => el.querySelector(".flow-label").textContent === label);
  const lines = (label) => [...box(label).querySelectorAll(".flow-line")].map((el) => el.textContent);
  const tableRows = () => [...document.querySelectorAll(".matrix tbody tr")].map((tr) => [...tr.children].map((c) => c.textContent.replace(/^Marked /, "")));

  it("is a named group with the six boxes left to right in order and a repeat frame round the loop boxes", () => {
    render(<See122 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Byte-pair encoding: count, pick and merge repeat in a loop, then the encoder" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const xs = nodes.map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toHaveLength(6);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(6);
    expect(document.querySelector(".flow-group-badge").textContent).toBe("repeat 5 times");
  });

  it("the repeat is a loop edge from Merge back to Count pairs, named in the screen-reader list", () => {
    render(<See122 step={0} values={values} animate={false} />);
    const loop = document.querySelector('.flow-edge[data-route="loop"]');
    expect(loop).not.toBeNull();
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(6);
    const items = within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
    expect(items).toContain("from Merge back to Count pairs: 86 symbols, count again");
    expect(items).toContain("repeat 5 times: Count pairs, Pick best, Merge");
  });

  it("at each step the lit boxes and arrows follow the stages; steps 5 to 8 light the whole loop", () => {
    for (let s = 0; s < 10; s += 1) {
      const { unmount } = render(<See122 step={s} values={values} animate={false} />);
      expect(current(), `step ${s} boxes`).toEqual(LIT_BOXES[s]);
      expect(litEdges(), `step ${s} arrows`).toEqual(LIT_EDGES[s]);
      expect(dots(), `step ${s} dots`).toHaveLength(LIT_EDGES[s].length);
      unmount();
    }
  });

  it("a box shows its operation until its step, then its live result", () => {
    const subs = () => [...document.querySelectorAll(".flow-box")].map((el) => el.querySelector(".flow-sub").textContent);
    const { rerender } = render(<See122 step={0} values={values} animate={false} />);
    expect(subs()).toEqual(["4 words", "letters + </w>", "pair ×count", "highest count", "a, b → ab", "replay merges"]);
    rerender(<See122 step={4} values={values} animate={false} />);
    expect(subs()).toEqual(["4 words", "95 symbols", "top 9", "e+s", "86 symbols", "replay merges"]);
    rerender(<See122 step={8} values={values} animate={false} />);
    expect(subs()).toEqual(["4 words", "95 symbols", "top 7", "lo+w", "54 symbols", "replay merges"]);
    rerender(<See122 step={9} values={values} animate={false} />);
    expect(subs().at(-1)).toBe("2 tokens");
  });

  it("the loop boxes show the numbers of the current round: pairs counted, pair picked, symbols left", () => {
    const { rerender } = render(<See122 step={4} values={values} animate={false} />);
    expect(lines("Count pairs")).toEqual(["e+s 9", "s+t 9", "t+</w> 9", "14 pairs in all"]);
    expect(lines("Pick best")).toEqual(["e+s, 9 times", "3 tie at 9"]);
    expect(lines("Merge")).toEqual(["e+s → es", "86 symbols left"]);
    rerender(<See122 step={5} values={values} animate={false} />);
    expect(lines("Count pairs")).toEqual(["es+t 9", "t+</w> 9", "l+o 7", "14 pairs in all"]);
    expect(lines("Pick best")).toEqual(["es+t, 9 times"]);
    expect(lines("Merge")).toEqual(["es+t → est", "77 symbols left"]);
    rerender(<See122 step={8} values={values} animate={false} />);
    expect(lines("Merge")).toEqual(["lo+w → low", "54 symbols left"]);
    expect(packets()).toContain("54 symbols, count again");
  });

  it("the corpus box lists the words with their counts and the Split box shows every word cut into symbols", () => {
    render(<See122 step={1} values={values} animate={false} />);
    expect(box("Corpus").textContent).toContain("Words and counts, 4 by 2. row 1: low, ×5");
    expect(lines("Split")).toEqual(["l o w </w>", "l o w e r </w>", "n e w e s t </w>", "w i d e s t </w>"]);
  });

  it("the table keeps the corpus symbols after every merge, one row more per round, the newest row marked", () => {
    const { rerender } = render(<See122 step={0} values={values} animate={false} />);
    expect(tableRows()).toEqual([["Count", "5", "2", "6", "3"]]);
    rerender(<See122 step={3} values={values} animate={false} />);
    expect(tableRows()).toEqual([["Split", "l o w </w>", "l o w e r </w>", "n e w e s t </w>", "w i d e s t </w>", "95"]]);
    rerender(<See122 step={4} values={values} animate={false} />);
    expect(tableRows()).toEqual([
      ["Split", "l o w </w>", "l o w e r </w>", "n e w e s t </w>", "w i d e s t </w>", "95"],
      ["Merge 1: e+s", "l o w </w>", "l o w e r </w>", "n e w es t </w>", "w i d es t </w>", "86"],
    ]);
    rerender(<See122 step={8} values={values} animate={false} />);
    const rows = tableRows();
    expect(rows.map((r) => r[0])).toEqual(["Split", "Merge 1: e+s", "Merge 2: es+t", "Merge 3: est+</w>", "Merge 4: l+o", "Merge 5: lo+w"]);
    expect(rows.map((r) => r.at(-1))).toEqual(["95", "86", "77", "68", "61", "54"]);
    expect(rows.at(-1).slice(1, 5)).toEqual(["low </w>", "low e r </w>", "n e w est</w>", "w i d est</w>"]);
    expect(document.querySelector('.matrix td[data-highlight]').textContent).toBe("Marked 54");
  });

  it("the encode step replays the merges on the new word, one row per merge", () => {
    render(<See122 step={9} values={values} animate={false} />);
    expect(tableRows()).toEqual([
      ["lowest, split", "l o w e s t </w>"],
      ["After e+s", "l o w es t </w>"],
      ["After es+t", "l o w est </w>"],
      ["After est+</w>", "l o w est</w>"],
      ["After l+o", "lo w est</w>"],
      ["After lo+w", "low est</w>"],
    ]);
  });

  it("the Pick best dialog states the picked pair and the tie in words, and Escape returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See122 step={3} values={values} animate={false} />);
    const trigger = screen.getByRole("button", { name: /Pick best/ });
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Pick the most frequent" });
    expect(dialog.textContent).toContain("Picked: e+s, 9 times.");
    expect(dialog.textContent).toContain("3 pairs tie at 9: e+s, s+t, t+</w>. The pair seen first wins.");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("the Merge dialog shows the merge list, the vocabulary sum, and the corpus words after the first merge", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See122 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Merge/ }));
    const dialog = screen.getByRole("dialog", { name: "Merge everywhere" });
    expect(dialog.textContent).toContain("e+s becomes es.");
    expect(dialog.textContent).toContain("newest: n e w es t </w>");
    expect(dialog.textContent).toContain("Merges after 5 rounds: e+s (9), es+t (9), est+</w> (9), l+o (7), lo+w (7).");
    expect(dialog.textContent).toContain("Vocabulary: 11 + 5 = 16.");
  });

  it("SeeIt walks the ten captions, filled with numbers, and the lit boxes follow each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See122} values={values} label="Byte-pair encoding: step by step" />);
    const captions = [];
    for (let i = 0; i < 10; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 10`)).toBeInTheDocument();
      expect(current()).toEqual(LIT_BOXES[i]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 9) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c, c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toBe("Start from the corpus: 4 distinct words and 16 word tokens in all.");
    expect(captions[1]).toBe("Split every word into letters plus the end marker: 95 symbols in all.");
    expect(captions[2]).toBe("Count each neighbouring pair, weighted by its word's count: 3 pairs (e+s, s+t, t+</w>) tie at 9.");
    expect(captions[3]).toBe("Pick the most frequent pair. The tie goes to the pair seen first, e+s.");
    expect(captions[4]).toBe("Merge it everywhere: e+s becomes es, and the corpus shrinks from 95 to 86 symbols.");
    expect(captions[5]).toBe("The merged corpus goes back to counting. Round 2 picks es+t (9 times) and the corpus shrinks to 77 symbols.");
    expect(captions[6]).toBe("Round 3 picks est+</w> (9 times): the corpus is 68 symbols.");
    expect(captions[7]).toBe("Round 4 picks l+o (7 times): the corpus is 61 symbols.");
    expect(captions[8]).toBe("Round 5 picks lo+w (7 times). After 5 merges the vocabulary holds 16 symbols and the corpus 54.");
    expect(captions[9]).toBe("Cut the new word lowest into letters and replay the merges in order: it becomes 2 tokens, low est</w>.");
  });

  it("SeeIt: Back and the arrow keys step the figure, and Back is disabled on the first step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See122} values={values} label="Byte-pair encoding: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(current()).toEqual(["Count pairs"]);
    await user.keyboard("{ArrowLeft}");
    expect(current()).toEqual(["Split"]);
  });

  it("changing the bound corpus changes what the boxes and the table print", () => {
    const other = bind(subject).values;
    const changed = { ...other, mergeCounts: other.mergeCounts.map((n) => n + 1), s: { ...other.s, merge: other.s.merge.map((m) => `${m}x`) } };
    render(<See122 step={4} values={changed} animate={false} />);
    expect(lines("Pick best")[0]).toBe("e+sx, 10 times");
    expect(tableRows()[1][0]).toBe("Merge 1: e+sx");
  });

  it("animate=false never draws the moving dot; a forward step with animation does, along the loop edge too", () => {
    const { rerender } = render(<See122 step={1} values={values} animate={false} />);
    rerender(<See122 step={2} values={values} animate={false} />);
    expect(dots()[0].className).toBe("flow-dot");
    rerender(<See122 step={3} values={values} animate />);
    expect(dots()[0].className).toBe("flow-dot flow-dot-move");
    rerender(<See122 step={5} values={values} animate />);
    expect([...dots()].some((d) => d.classList.contains("flow-dot-path"))).toBe(true);
  });

  it("the reduced-motion switch removes the moving dot on a forward step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    document.documentElement.dataset.motion = "reduced";
    try {
      render(<SeeIt steps={subject.seeIt.steps} Figure={See122} values={values} label="Byte-pair encoding: step by step" />);
      await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
      await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
      for (const d of dots()) expect(d.className).toBe("flow-dot");
    } finally {
      delete document.documentElement.dataset.motion;
    }
  });
});

describe("See figure: overflow scroller only while it overflows", () => {
  let sizes;
  const saved = {};
  beforeEach(() => {
    sizes = { scrollWidth: 0, clientWidth: 0 };
    for (const key of ["scrollWidth", "clientWidth"]) {
      saved[key] = Object.getOwnPropertyDescriptor(HTMLElement.prototype, key);
      Object.defineProperty(HTMLElement.prototype, key, { configurable: true, get: () => sizes[key] });
    }
  });
  afterEach(() => {
    for (const key of ["scrollWidth", "clientWidth"]) {
      if (saved[key]) Object.defineProperty(HTMLElement.prototype, key, saved[key]);
      else delete HTMLElement.prototype[key];
    }
  });

  it("while the diagram fits, the scroller has no tab stop, role or name", () => {
    sizes = { scrollWidth: 300, clientWidth: 300 };
    const { container } = render(<See122 step={0} values={values} animate={false} />);
    const scroller = container.querySelector(".flow-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("when it overflows, the scroller is a focusable, named group", () => {
    sizes = { scrollWidth: 1560, clientWidth: 300 };
    const { container } = render(<See122 step={0} values={values} animate={false} />);
    const scroller = container.querySelector(".flow-scroll");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("role", "group");
    expect(scroller).toHaveAttribute("aria-label", "Diagram (scrolls sideways)");
  });
});

describe("printed numbers are real numbers", () => {
  it("Intuition: at every merge count every pair count is a whole number and every symbol count is printed", () => {
    const { container } = render(<Intuition122 values={values} />);
    const max = Number(slider().getAttribute("max"));
    for (let k = 0; k <= max; k += 1) {
      fireEvent.change(slider(), { target: { value: String(k) } });
      expect(numberProblems(container, { numeric: ".u122-val" }), `k = ${k}`).toEqual([]);
      expect(notes(container).join(" "), `k = ${k}`).toMatch(/\d+ symbols in the corpus, vocabulary \d+\./);
      expect(liveText(), `k = ${k}`).toMatch(/^\d+ merges? done\. The corpus has \d+ symbols and the vocabulary \d+\./);
      expect(badNames(container), `k = ${k}`).toEqual([]);
    }
    fireEvent.change(number(), { target: { value: "7" } });
    expect(numberProblems(container, { numeric: ".u122-val" })).toEqual([]);
  });

  it("See: every packet and every box line holds a real number or a merged pair, at every step, and the table totals are whole numbers", () => {
    for (let s = 0; s < 10; s += 1) {
      const { container, unmount } = render(<See122 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      const packets = [...container.querySelectorAll(".flow-packet")].map((p) => p.textContent);
      expect(packets).toHaveLength(6);
      for (const p of packets) expect(p, `step ${s}`).toMatch(/\d/);
      for (const el of container.querySelectorAll(".flow-line")) expect(el.textContent, `step ${s}`).not.toMatch(/NaN|undefined|\{\{/);
      for (const td of container.querySelectorAll(".matrix tbody tr > td:last-child")) {
        if (s > 0 && s < 9) expect(td.textContent.replace(/^Marked /, ""), `step ${s}`).toMatch(/^\d+$/);
      }
      unmount();
    }
  });
});

pointerAnnounceSuite(() => render(<Intuition122 values={values} />));
emptyDraftSuite(() => render(<Intuition122 values={values} />));
