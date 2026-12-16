// 2.4.5 figures through their real components: Intuition (word box, window radios, chip rows, counts, live line) and See (five-stage Flow in SeeIt).
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { charNgrams } from "../../../../js/core/embeddings.js";
import { subject } from "../../../../js/units/u2/text/u2-4-5.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u2-4-5.js";
import { notReal } from "../../test/figure-numbers.js";
import Intuition245 from "./u2-4-5-intuition.jsx";
import See245 from "./u2-4-5-see.jsx";

const { values } = bind(subject);
const UNRESOLVED = /NaN|undefined|null|Infinity|\{\{/; // sums print " - " as maths, so the lone-dash rule of BLANK_TEXT does not apply
const input = () => screen.getByRole("textbox", { name: "Word" });
const radio = (n) => screen.getByRole("radio", { name: String(n) });
const live = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const chipText = (listName) => [...screen.getByRole("list", { name: listName }).querySelectorAll("li")].map((li) => li.textContent);
const plainChips = () => chipText(/Pieces without markers: \d+/);
const markedChips = () => chipText(/Pieces with markers < and >: \d+/);
const countsOf = (c) => Object.fromEntries([...c.querySelectorAll(".u245-counts > div")].map((d) => [d.querySelector("dt").textContent, d.querySelector("dd").textContent]));
const alertText = () => screen.queryByRole("alert")?.textContent ?? null;

// Reference pieces from core, on code points; the figure reads the same charNgrams.
const pieces = (w, n, boundary) => charNgrams(w, n, n, { boundary });

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
  vi.useRealTimers();
});

describe("Intuition figure: word box, window radios and chip rows", () => {
  it("renders with no console errors, given the real bind() output", () => {
    render(<Intuition245 values={values} />);
    expect(errors).not.toHaveBeenCalled();
  });

  it("the group is named for the character pieces and the word box is labelled Word, showing playing", () => {
    render(<Intuition245 values={values} />);
    expect(screen.getByRole("group", { name: "Character pieces of a word" })).toBeInTheDocument();
    expect(input()).toHaveValue("playing");
    expect(input()).toHaveAttribute("maxlength", "24");
    expect(input()).not.toHaveAttribute("aria-invalid");
  });

  it("the window radios are 2 to 6 in a fieldset, with 3 checked first", () => {
    render(<Intuition245 values={values} />);
    const group = screen.getByRole("group", { name: "Window size n (characters per piece)" });
    expect(within(group).getAllByRole("radio").map((r) => r.closest("label").textContent)).toEqual(["2", "3", "4", "5", "6"]);
    expect(radio(3)).toBeChecked();
    expect(radio(2)).not.toBeChecked();
  });

  it("initial chips: 5 pieces without markers, 7 with markers, the marked row starts and ends with an edge chip", () => {
    render(<Intuition245 values={values} />);
    expect(plainChips()).toEqual(["pla", "lay", "ayi", "yin", "ing"]);
    expect(markedChips()).toEqual(["<pl", "pla", "lay", "ayi", "yin", "ing", "ng>"]);
    const edges = [...document.querySelectorAll(".u245-chip[data-edge]")].map((li) => li.textContent);
    expect(edges).toEqual(["<pl", "ng>"]);
    expect(screen.getByText("Pieces with markers < and >: 7")).toBeInTheDocument();
  });

  it("the chip rows match the core pieces at the window size (not a copy of the writer's list)", () => {
    render(<Intuition245 values={values} />);
    expect(markedChips()).toEqual(pieces("playing", 3, true));
    expect(plainChips()).toEqual(pieces("playing", 3, false));
  });

  it("the counts list prints letters 7, without markers 5, with markers 7, distinct 7 and the written sum", () => {
    const { container } = render(<Intuition245 values={values} />);
    expect(countsOf(container)).toEqual({ Letters: "7", "Without markers": "5", "With markers": "7", "Distinct with markers": "7" });
    expect(container.querySelector(".u245-sum").textContent).toBe("7 letters + 2 markers = 9 characters, and 9 - 3 + 1 = 7 pieces.");
  });

  it("the live line reads the whole summary once at start", () => {
    render(<Intuition245 values={values} />);
    expect(live()).toBe("playing, window 3: 5 pieces without markers, 7 with markers, 7 distinct.");
  });

  it("the Practice word and Nepali word buttons load their word; Practice restores playing", async () => {
    const user = userEvent.setup();
    render(<Intuition245 values={values} />);
    await user.click(screen.getByRole("button", { name: "Practice word" }));
    expect(input()).toHaveValue("playing");
    await user.click(screen.getByRole("button", { name: "Nepali word" }));
    expect(input()).toHaveValue(values.s.ne0);
  });

  it("no table, and no chip or list is a tab stop while the figure fits", () => {
    const { container } = render(<Intuition245 values={values} />);
    expect(container.querySelector("table")).toBeNull();
    expect(container.querySelectorAll("[tabindex]")).toHaveLength(0);
  });
});

describe("Intuition figure: controls change the printed values", () => {
  it("each window size prints its own counts and chips (2 to 6) with the core as reference", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition245 values={values} />);
    const seen = [];
    for (const n of [2, 4, 5, 6]) {
      await user.click(radio(n));
      expect(plainChips()).toEqual(pieces("playing", n, false));
      expect(markedChips()).toEqual(pieces("playing", n, true));
      seen.push(countsOf(container)["With markers"]);
      expect(live()).toContain(`window ${n}: ${pieces("playing", n, false).length} pieces without markers`);
    }
    expect(seen).toEqual([2, 4, 5, 6].map((n) => String(pieces("playing", n, true).length)));
    // Window 6 on playing: 9 - 6 + 1 = 4 marked pieces.
    expect(seen.at(-1)).toBe("4");
  });

  it("arrow keys on the focused radio move the window size", async () => {
    const user = userEvent.setup();
    render(<Intuition245 values={values} />);
    radio(3).focus();
    await user.keyboard("{ArrowRight}");
    expect(radio(4)).toBeChecked();
    expect(markedChips()).toEqual(pieces("playing", 4, true));
    expect(live()).toContain("window 4:");
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(radio(2)).toBeChecked();
  });

  it("typing a new word updates the chips, the counts and the live line", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition245 values={values} />);
    await user.clear(input());
    await user.type(input(), "where{Enter}");
    expect(markedChips()).toEqual(["<wh", "whe", "her", "ere", "re>"]);
    expect(countsOf(container)["With markers"]).toBe("5");
    expect(live()).toBe("where, window 3: 3 pieces without markers, 5 with markers, 5 distinct.");
  });

  it("a word shorter than the window shows No piece fits in the plain row and the marked pieces still print", async () => {
    const user = userEvent.setup();
    render(<Intuition245 values={values} />);
    await user.clear(input());
    await user.type(input(), "ab");
    expect(screen.getByText("No piece fits: the word is shorter than the window.")).toBeInTheDocument();
    expect(markedChips()).toEqual(["<ab", "ab>"]);
  });
});

describe("Intuition figure: invalid entry, empty draft and keeping the last good word", () => {
  it("a space makes an alert, sets aria-invalid, and keeps the last good word on the chips", async () => {
    const user = userEvent.setup();
    render(<Intuition245 values={values} />);
    await user.clear(input());
    await user.type(input(), "where");
    await user.type(input(), " ere");
    expect(input()).toHaveAttribute("aria-invalid", "true");
    expect(input()).toHaveAttribute("aria-describedby");
    expect(alertText()).toBe("Type one word, without spaces. The figure keeps the last good word.");
    expect(markedChips()).toEqual(["<wh", "whe", "her", "ere", "re>"]);
  });

  it("blur after a bad entry resets the box to the last good word and clears the alert", async () => {
    const user = userEvent.setup();
    render(<Intuition245 values={values} />);
    await user.clear(input());
    await user.type(input(), "where");
    await user.type(input(), " ere");
    await user.tab();
    expect(input()).toHaveValue("where");
    expect(input()).not.toHaveAttribute("aria-invalid");
    expect(alertText()).toBeNull();
  });

  it("an empty draft shows the empty state and the live line, with no alert", async () => {
    const user = userEvent.setup();
    render(<Intuition245 values={values} />);
    await user.clear(input());
    await user.keyboard("{Enter}");
    expect(alertText()).toBeNull();
    expect(input()).not.toHaveAttribute("aria-invalid");
    expect(screen.getByText("Type a word to see its pieces.")).toBeInTheDocument();
    expect(live()).toBe("No word typed.");
  });
});

describe("Intuition figure: Devanagari", () => {
  it("the Nepali word loads with lang ne on the box and on both chip lists, and its chips are the code-point pieces", async () => {
    const user = userEvent.setup();
    render(<Intuition245 values={values} />);
    await user.click(screen.getByRole("button", { name: "Nepali word" }));
    expect(input()).toHaveAttribute("lang", "ne");
    const lists = [...document.querySelectorAll(".u245-chips")];
    expect(lists).toHaveLength(2);
    for (const ul of lists) expect(ul).toHaveAttribute("lang", "ne");
    expect(plainChips()).toEqual(pieces(values.s.ne0, 3, false));
    expect(markedChips()).toEqual(pieces(values.s.ne0, 3, true));
    expect(markedChips()).toHaveLength(5); // नेपाल: 5 code points + 2 markers = 7 characters, 7 - 3 + 1 = 5 pieces
  });

  it("typing the second Nepali word gives 7 marked pieces, each chip a run of whole code points", async () => {
    const user = userEvent.setup();
    render(<Intuition245 values={values} />);
    await user.clear(input());
    await user.type(input(), values.s.ne1);
    expect(input()).toHaveAttribute("lang", "ne");
    const chips = markedChips();
    expect(chips).toEqual(pieces(values.s.ne1, 3, true));
    expect(chips).toHaveLength(7);
    // Each chip is a run of whole code points: no chip is cut inside a combining sign.
    for (const c of chips) expect(Array.from(c).join("")).toBe(c);
  });

  it("every printed count is a real number string for every window size and for the Latin and Nepali words", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition245 values={values} />);
    for (const word of ["Practice word", "Nepali word"]) {
      await user.click(screen.getByRole("button", { name: word }));
      for (const n of [2, 3, 4, 5, 6]) {
        await user.click(radio(n));
        expect(notReal(container, ".u245-counts dd"), `${word} n=${n}`).toEqual([]);
        expect(container.querySelectorAll(".u245-counts dd")).toHaveLength(4);
        expect(container.querySelector(".u245-sum").textContent, `${word} n=${n}`).not.toMatch(UNRESOLVED);
        expect(live(), `${word} n=${n}`).not.toMatch(UNRESOLVED);
      }
    }
  });

  it("a Devanagari word shows the cut-by-character note under the chips; a Latin word does not", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition245 values={values} />);
    const note = () => container.querySelector(".u245-script");
    expect(note()).toBeNull();
    await user.click(screen.getByRole("button", { name: "Nepali word" }));
    expect(note().textContent).toBe("Pieces are cut by character, so a piece can begin with a vowel sign.");
    const markedList = container.querySelectorAll(".u245-chips")[1];
    expect(markedList.parentElement.nextElementSibling).toBe(note());
    await user.click(screen.getByRole("button", { name: "Practice word" }));
    expect(note()).toBeNull();
  });

  it("a Latin word clears lang ne again", async () => {
    const user = userEvent.setup();
    render(<Intuition245 values={values} />);
    await user.click(screen.getByRole("button", { name: "Nepali word" }));
    await user.click(screen.getByRole("button", { name: "Practice word" }));
    expect(input()).not.toHaveAttribute("lang", "ne");
  });
});

describe("See figure: seven-stage Flow in SeeIt", () => {
  const STAGES = ["Word", "Add markers", "Cut pieces", "Piece vectors", "Add up", "Compare", "New word"];
  const OPS = ["one string", "wrap in < and >", "move a window", "one vector per piece", "sum of the vectors", "shared over distinct", "cut an unseen word"];
  const OUTS = ["7 letters", "9 characters", "7 pieces", "7 vectors of 2", "[-0.6199, 1.3511]", "overlap 0.3000", "4 of 6 seen"];
  const PACKETS = ["playing", "<playing>", "7 pieces", "7 × 2", "vector [2]", "piece sets"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")].map((el) => el.textContent);
  const litPacket = () => [...document.querySelectorAll(".flow-packet[data-active]")].map((el) => el.textContent);
  const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
  const caption = () => document.querySelector(".seeit-caption").textContent;
  const renderSee = (step, animate = false) => render(<See245 step={step} values={values} animate={animate} />);
  const node = (id) => document.querySelector(`[data-node="${id}"]`);
  const cells = (id) => [...node(id).querySelectorAll(".flow-cell")].map((c) => c.textContent);

  it("is a group named for the seven stages with the boxes left to right in order", () => {
    renderSee(0);
    expect(screen.getByRole("group", { name: "Subword pieces to a word vector, seven stages" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const xs = [...document.querySelectorAll(".react-flow__node")].map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(7);
  });

  it("the packet labels on the six arrows read the live values", () => {
    renderSee(0);
    expect(packets()).toEqual(PACKETS);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(6);
  });

  it("at each step the current box is aria-current and the arrow into it lights with its packet", () => {
    for (let step = 0; step < 7; step++) {
      const { unmount } = renderSee(step);
      expect(current(), `step ${step}`).toEqual([STAGES[step]]);
      // The arrow into a box carries the packet of the box before it: step k lights packet k-1.
      expect(litEdges(), `step ${step} edges`).toBe(step === 0 ? 0 : 1);
      expect(litPacket(), `step ${step} packet`).toEqual(step === 0 ? [] : [PACKETS[step - 1]]);
      unmount();
    }
  });

  it("each box shows its operation until its step is reached, then its live result", () => {
    for (let step = 0; step < 7; step++) {
      const { unmount } = renderSee(step);
      expect(subs(), `step ${step}`).toEqual(OPS.map((op, i) => (step >= i ? OUTS[i] : op)));
      unmount();
    }
  });

  it("at the last step every box shows its result: 7 letters, 9 characters, 7 pieces, 7 vectors, the sum, overlap 0.3000, 4 of 6 seen", () => {
    renderSee(6);
    expect(subs()).toEqual(OUTS);
  });

  it("no box shows data before its step; the boxes then hold the word, the pieces, the vectors, the sum and the cosine", () => {
    const early = renderSee(0);
    for (const id of ["mark", "cut", "lookup", "sum", "compare", "fresh"]) expect(node(id).querySelector(".flow-grid, .flow-line"), id).toBeNull();
    early.unmount();
    renderSee(6);
    expect([...node("word").querySelectorAll(".flow-line")].map((l) => l.textContent)).toEqual(["playing"]);
    expect([...node("mark").querySelectorAll(".flow-line")].map((l) => l.textContent)).toEqual(["<playing>"]);
    expect([...node("cut").querySelectorAll(".flow-line")].map((l) => l.textContent)).toEqual(["<pl, pla, lay, ayi, yin, ing, ng>"]);
    expect(cells("lookup")).toEqual([
      ...["<pl", "-0.2129", "0.9998"],
      ...["pla", "0.0287", "-0.8292"],
      ...["lay", "0.0123", "0.3371"],
      ...["ayi", "0.2532", "0.0982"],
      ...["yin", "0.0482", "0.8313"],
      ...["ing", "0.2093", "-0.7657"],
      ...["ng>", "-0.9588", "0.6796"],
    ]);
    expect(cells("sum")).toEqual(["playing", "-0.6199", "1.3511"]);
    expect(cells("fresh")).toEqual(["player", "1.1199", "-0.0934", "played", "0.2186", "-0.5626"]);
    expect([...node("fresh").querySelectorAll(".flow-line")].map((l) => l.textContent)).toEqual(["<pl, pla, lay, aye, yer, er>", "cosine 0.4385"]);
  });

  it("the Add up vector is the sum of the piece vectors, and the cosine is the core's: independent recompute", () => {
    const sum = [0, 1].map((d) => values.ft.pieces.reduce((t, v) => t + v[d], 0));
    expect(values.ft.vec[0]).toBeCloseTo(sum[0], 12);
    expect(values.ft.vec[1]).toBeCloseTo(sum[1], 12);
    const [a, b] = [values.ft.fresh.vec, values.ft.vec2];
    expect(values.ft.fresh.cos).toBeCloseTo((a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b)), 12);
  });

  it("every printed number is real at every step, and a different word changes the pieces and vectors shown", () => {
    for (let step = 0; step < 7; step++) {
      const { container, unmount } = renderSee(step);
      expect(container.textContent, `step ${step}`).not.toMatch(UNRESOLVED);
      for (const t of [...container.querySelectorAll(".flow-cell")].map((c) => c.textContent)) {
        if (/^-?[\d.]+$/.test(t)) expect(Number.isFinite(Number(t)), t).toBe(true);
      }
      unmount();
    }
    const moved = bind({ ...subject, data: { ...subject.data, words: ["walking", "walked", "where"] } }).values;
    render(<See245 step={6} values={moved} animate={false} />);
    expect(cells("lookup").slice(0, 1)).toEqual(["<wa"]);
    expect(cells("sum")[0]).toBe("walking");
    expect(cells("sum")).not.toEqual(["playing", "-0.6199", "1.3511"]);
  });

  it("the sr-only data flow list names each arrow and its packet", () => {
    renderSee(0);
    const list = screen.getByRole("list", { name: "Data flow" });
    expect(within(list).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "Word to Add markers: playing",
      "Add markers to Cut pieces: <playing>",
      "Cut pieces to Piece vectors: 7 pieces",
      "Piece vectors to Add up: 7 × 2",
      "Add up to Compare: vector [2]",
      "Compare to New word: piece sets",
    ]);
  });

  it("animate false shows the end state without the moving dot; animate true moves the dot on a forward step", () => {
    const { rerender, container } = render(<See245 step={0} values={values} animate={true} />);
    rerender(<See245 step={1} values={values} animate={true} />);
    expect(container.querySelector(".flow-dot-move")).not.toBeNull();
    rerender(<See245 step={2} values={values} animate={false} />);
    expect(container.querySelector(".flow-dot-move")).toBeNull();
    expect(container.querySelector(".flow-dot")).not.toBeNull();
  });

  it("stepping through SeeIt with Next and the arrow keys walks all seven steps and the caption follows", async () => {
    const user = userEvent.setup();
    render(<SeeIt steps={subject.seeIt.steps} Figure={See245} values={values} label="FastText: step by step" />);
    expect(screen.getByText("Step 1 of 7")).toBeInTheDocument();
    expect(caption()).toBe("Start from the word playing, which has 7 letters.");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(caption()).toBe("Wrap it in < and >: <playing> has 9 characters.");
    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("Step 3 of 7")).toBeInTheDocument();
    expect(current()).toEqual(["Cut pieces"]);
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(caption()).toBe("Look up a vector for each piece: 7 pieces give 7 vectors of 2 numbers.");
    expect(current()).toEqual(["Piece vectors"]);
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(caption()).toBe("Add the 7 piece vectors: the word vector of playing is [-0.6199, 1.3511].");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(caption()).toBe("Cut played the same way and compare: 3 shared pieces out of 10 distinct ones, an overlap of 0.3000.");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(caption()).toBe(
      "Cut a new word, player: 4 of its 6 pieces are already seen in the three words, so its vector, the sum of the piece vectors, is [1.1199, -0.0934]. Its cosine with played is 0.4385.",
    );
    expect(screen.getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Step 6 of 7")).toBeInTheDocument();
  });

  it("a box with maths opens its dialog on click, shows its lines, and Close returns focus to the box", async () => {
    // jsdom does not load figures.css, where .flow-box re-enables pointer events over xyflow's inherited none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See245 step={5} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Compare/ });
    await user.click(box);
    const dialog = document.querySelector("dialog");
    expect(dialog).toHaveAttribute("open");
    expect(within(dialog).getByRole("heading", { name: "Compare" })).toBeInTheDocument();
    expect(dialog.textContent).toContain("Shared: <pl, pla, lay");
    expect(dialog.textContent).toContain("3 shared out of 10 distinct pieces = 0.3000.");
    await user.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(document.querySelector("dialog")).not.toHaveAttribute("open");
    expect(box).toHaveFocus();
  });

  it("Escape closes the dialog and returns focus to the New word box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 }); // as in the 1.1.1 figure test: CSS not loaded in jsdom
    render(<See245 step={6} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /New word/ });
    await user.click(box);
    expect(document.querySelector("dialog")).toHaveAttribute("open");
    await user.keyboard("{Escape}");
    expect(document.querySelector("dialog")).not.toHaveAttribute("open");
    expect(box).toHaveFocus();
  });
});

describe("Intuition figure: shared 650 ms pause for the live summary", () => {
  it("keeps the old summary while typing, speaks the new one after 650 ms, and a keystroke restarts the wait", () => {
    vi.useFakeTimers();
    render(<Intuition245 values={values} />);
    const before = live();
    fireEvent.change(input(), { target: { value: "wh" } });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    fireEvent.change(input(), { target: { value: "where" } });
    act(() => {
      vi.advanceTimersByTime(649);
    });
    expect(live()).toBe(before);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(live()).toContain('where, window 3: 3 pieces without markers, 5 with markers, 5 distinct.');
  });

  it("Enter and blur speak at once, and unmount drops a pending summary", () => {
    vi.useFakeTimers();
    const first = render(<Intuition245 values={values} />);
    const before = live();
    fireEvent.change(input(), { target: { value: "where" } });
    expect(live()).toBe(before);
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(live()).toContain('where, window 3: 3 pieces without markers, 5 with markers, 5 distinct.');
    expect(vi.getTimerCount()).toBe(0);
    first.unmount();
    const second = render(<Intuition245 values={values} />);
    fireEvent.change(input(), { target: { value: "wh" } });
    fireEvent.blur(input());
    expect(live()).not.toBe(before);
    expect(vi.getTimerCount()).toBe(0);
    fireEvent.change(input(), { target: { value: "where" } });
    second.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
