// 2.2.2 figures through their real components: Intuition (first-word radios, bars, live summary) and See (six-stage Flow with Matrix beneath).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fmt } from "../../../../js/ui/format.js";
import { subject } from "../../../../js/units/u2/text/u2-2-2.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u2-2-2.js";
import Intuition222 from "./u2-2-2-intuition.jsx";
import See222 from "./u2-2-2-see.jsx";
import { BLANK_TEXT, REAL_NUMBER, notReal } from "../../test/figure-numbers.js";
import { refHits } from "../../../../tests/lib/patterns.js";

const { values } = bind(subject);

// Independent counting on the corpus (no js/core), for the See table and Intuition rows.
const toks = (s, boundary) => {
  const w = s.toLowerCase().split(/\s+/);
  return boundary ? ["<s>", ...w, "</s>"] : w;
};
function count(sents, boundary) {
  const bi = new Map();
  const ctx = new Map();
  for (const s of sents) {
    const t = toks(s, boundary);
    for (let i = 0; i + 1 < t.length; i += 1) {
      const k = `${t[i]} ${t[i + 1]}`;
      bi.set(k, (bi.get(k) ?? 0) + 1);
      ctx.set(t[i], (ctx.get(t[i]) ?? 0) + 1);
    }
  }
  return { bi, ctx };
}
const corpora = Object.fromEntries(subject.data.corpora.map((c) => [c.id, c]));
const E1 = count(corpora.ex11.sentences, false);
const EX = count(corpora.exam.sentences, true);
const g = (m, k) => m.get(k) ?? 0;

// Intuition helpers.
const VOCAB = ["I", "like", "NLP", "Python", "coffee", "love", "You"];
const radio = (word) => screen.getByRole("radio", { name: word });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const totalText = (c) => c.querySelector(".u222-total")?.textContent ?? null;
const barRows = (c) => [...c.querySelectorAll(".u222-bar")].map((li) => [li.querySelector(".u222-next").textContent, li.querySelector(".u222-val").textContent, li.getAttribute("data-zero")]);

// See helpers.
const STAGES = ["Corpus", "Tokens + markers", "Count C(pair)", "Count C(first word)", "Divide", "Probability table"];
const OPS = ["training sentences", "add start and end markers", "count every pair", "count first words", "pair ÷ first word", "one row per first word"];
const OUTS = ["3 sentences", "15 tokens", "8 kinds of pair", "6 first words", "8 shares", "6 rows"];
const PACKETS = ["3 sentences", "15 tokens", "8 pair counts", "6 history counts", "8 shares"];
const CAPTIONS = [
  "Start with the 3 training sentences: I like NLP, I like AI and I love NLP.",
  "Add <s> at the start and </s> at the end of each sentence: 15 tokens in all.",
  "Count every neighbouring pair: 8 different pairs occur 12 times in all, and I like occurs 2 times.",
  "Count each word as the first word of a pair: <s> starts 3 pairs, I starts 3 and like starts 2.",
  "Divide each pair count by the count of its first word: I like is 2 / 3 = 0.6667.",
  "The table now holds a share for every pair, and each row adds up to 1: row I has 0.6667 for like and 0.3333 for love.",
];
const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
const packets = () => [...document.querySelectorAll(".flow-packet")];
const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
const tables = () => [...document.querySelectorAll("table.matrix")];

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
});

describe("Intuition figure: first-word radios, bars and live summary", () => {
  it("renders with no console errors, and the radios are the seven vocabulary words with like checked", () => {
    const { container } = render(<Intuition222 values={values} />);
    expect(errors).not.toHaveBeenCalled();
    expect(screen.getByRole("group", { name: "Next-word shares after one word" })).toBeInTheDocument();
    const group = screen.getByRole("group", { name: "First word of the pair" });
    expect(within(group).getAllByRole("radio").map((r) => r.getAttribute("value"))).toEqual(["0", "1", "2", "3", "4", "5", "6"]);
    expect(within(group).getAllByRole("radio").map((r) => r.closest("label").textContent)).toEqual(VOCAB);
    expect(radio("like")).toBeChecked();
    expect(radio("I")).not.toBeChecked();
    expect(container.querySelectorAll("svg[aria-hidden='true']").length).toBeGreaterThan(0);
  });

  it("initial printed values for like: total 4 and each next-word row as count / total = share", () => {
    const { container } = render(<Intuition222 values={values} />);
    expect(totalText(container)).toBe("Pairs that start with like: 4");
    const rows = barRows(container);
    // Independent: count of like followed by each word, over the 4 pairs that start with like.
    const want = VOCAB.map((w) => [w, `${g(E1.bi, `like ${w.toLowerCase()}`)} / 4 = ${fmt(g(E1.bi, `like ${w.toLowerCase()}`) / 4)}`]);
    expect(rows.map((r) => [r[0], r[1]])).toEqual(want);
    expect(rows.find((r) => r[0] === "coffee")[1]).toBe("2 / 4 = 0.5000");
    expect(rows.find((r) => r[0] === "NLP")[1]).toBe("1 / 4 = 0.2500");
    expect(container.querySelector(".u222-sum").textContent).toBe("The shares add up to 1.0000.");
  });

  it("bars: a zero share keeps its row and is marked data-zero; a positive share is not", () => {
    const { container } = render(<Intuition222 values={values} />);
    const rows = barRows(container);
    expect(rows.find((r) => r[0] === "coffee")[2]).toBeNull();
    expect(rows.find((r) => r[0] === "I")[2]).toBe("true");
    expect(rows).toHaveLength(7);
    const fills = [...container.querySelectorAll(".u222-fill")].map((el) => Number(el.getAttribute("width")));
    expect(fills[4]).toBeCloseTo(50, 9); // coffee 0.5 on a 0 to 100 scale
    expect(fills[2]).toBeCloseTo(25, 9); // NLP 0.25
  });

  it("the live summary speaks the word, its total, the non-zero shares and their sum (polite, atomic)", () => {
    render(<Intuition222 values={values} />);
    const live = document.querySelector('[aria-live="polite"][aria-atomic="true"]');
    expect(live).toBeInTheDocument();
    expect(liveText()).toBe("like starts 4 pairs. NLP 0.2500, Python 0.2500, coffee 0.5000. The shares add up to 1.0000.");
  });

  it("choosing I by keyboard changes the total, the bars and the live summary", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition222 values={values} />);
    radio("like").focus();
    await user.keyboard("{ArrowLeft}");
    expect(radio("I")).toBeChecked();
    expect(totalText(container)).toBe("Pairs that start with I: 4");
    expect(barRows(container).find((r) => r[0] === "like")[1]).toBe("3 / 4 = 0.7500");
    expect(barRows(container).find((r) => r[0] === "love")[1]).toBe("1 / 4 = 0.2500");
    expect(liveText()).toBe("I starts 4 pairs. like 0.7500, love 0.2500. The shares add up to 1.0000.");
  });

  it("every radio changes at least one printed value (the chosen word is always named)", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition222 values={values} />);
    let prev = container.innerHTML;
    for (const w of ["I", "NLP", "love", "You", "coffee", "Python", "like"]) {
      await user.click(radio(w));
      expect(container.innerHTML, w).not.toBe(prev);
      expect(liveText(), w).toContain(w);
      prev = container.innerHTML;
    }
  });

  it("a word that starts no pair shows a note, not bars; the text says undefined, never NaN or Infinity", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition222 values={values} />);
    await user.click(radio("NLP"));
    expect(container.querySelector(".u222-bars")).toBeNull();
    expect(container.querySelector(".u222-total")).toBeNull();
    const note = container.querySelector(".u222-none").textContent;
    expect(note).toContain("No pair starts with NLP");
    expect(note).not.toContain("0 divided by 0");
    expect(container.textContent).not.toMatch(/NaN|Infinity/);
    expect(liveText()).toBe("No pair starts with NLP, so its shares are undefined.");
  });

  it("the arrow keys move the radio selection across the group and skip nothing", async () => {
    const user = userEvent.setup();
    render(<Intuition222 values={values} />);
    radio("like").focus();
    await user.keyboard("{ArrowRight}");
    expect(radio("NLP")).toBeChecked();
    await user.keyboard("{ArrowRight}");
    expect(radio("Python")).toBeChecked();
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(radio("like")).toBeChecked();
  });

  it("every printed number is a real number string for each first word, at the start and after each pick", () => {
    const { container } = render(<Intuition222 values={values} />);
    const check = (when) => {
      expect(notReal(container, ".u222-total strong, .u222-sum strong"), when).toEqual([]);
      for (const el of container.querySelectorAll(".u222-val")) expect(el.textContent, when).toMatch(/^\d+ \/ \d+ = \d\.\d{4}$/);
      const copy = container.cloneNode(true);
      copy.querySelectorAll(".u222-none, [aria-live]").forEach((n) => n.remove()); // "undefined" is the intended copy for a word with no pairs
      expect(copy.textContent, when).not.toMatch(BLANK_TEXT);
      expect(container.textContent, when).not.toMatch(/NaN|Infinity|\{\{/);
    };
    check("start");
    for (const w of VOCAB) {
      fireEvent.click(radio(w));
      check(w);
    }
  });

  it("no printed text carries slide, lecture or class-material wording", () => {
    const { container } = render(<Intuition222 values={values} />);
    expect(refHits(container.textContent)).toEqual([]);
  });

  it("no number input, slider or alert exists: the only controls are the radios (invalid-entry rules do not apply)", () => {
    render(<Intuition222 values={values} />);
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

// Visual text drops the sr-only names; spoken text drops the aria-hidden angle-bracket forms.
const visual = (el) => {
  const c = el.cloneNode(true);
  c.querySelectorAll(".sr-only").forEach((n) => n.remove());
  return c.textContent;
};
const spoken = (el) => {
  const c = el.cloneNode(true);
  c.querySelectorAll("[aria-hidden='true']").forEach((n) => n.remove());
  return c.textContent;
};

describe("See figure: six-stage Flow with the Matrix beneath", () => {
  it("renders with no console errors; the group is named and the six boxes run left to right", () => {
    render(<See222 step={0} values={values} animate={false} />);
    expect(errors).not.toHaveBeenCalled();
    expect(screen.getByRole("group", { name: "From counts to probabilities, six stages" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const xs = [...document.querySelectorAll(".react-flow__node")].map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toHaveLength(6);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(6);
  });

  it("every table number is a real number string at every step", () => {
    for (let step = 0; step < 6; step += 1) {
      const { container, unmount } = render(<See222 step={step} values={values} animate={false} />);
      expect(notReal(container, "table.matrix tbody td").map((t) => t.replace(/^Marked /, "")).filter((t) => !REAL_NUMBER.test(t)), `step ${step}`).toEqual([]);
      expect(notReal(container, ".flow-packet").filter((t) => /NaN|undefined|—/.test(t)), `step ${step}`).toEqual([]);
      expect(container.textContent, `step ${step}`).not.toMatch(BLANK_TEXT);
      unmount();
    }
  });

  it("five packets on five arrows carry the live counts in order", () => {
    render(<See222 step={0} values={values} animate={false} />);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(5);
  });

  it("at each step the current box is aria-current, only the arrow into it and its packet light, and the box shows its result from its step on", () => {
    for (let s = 0; s < 6; s += 1) {
      const { unmount } = render(<See222 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual([STAGES[s]]);
      const lit = packets().filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent);
      expect(lit, `step ${s} packets`).toEqual(s === 0 ? [] : [PACKETS[s - 1]]);
      expect(litEdges(), `step ${s} arrows`).toBe(s === 0 ? 0 : 1);
      expect(subs(), `step ${s} subs`).toEqual(OPS.map((op, i) => (s >= i ? OUTS[i] : op)));
      unmount();
    }
  });

  it("no table at steps 0 and 1; a real Matrix table from step 2 to 5 with the right caption", () => {
    const captions = ["Pair counts", "Pair counts with first-word counts", "Shares: pair count divided by first-word count", "Shares with row sums"];
    for (let s = 0; s < 6; s += 1) {
      const { unmount, container } = render(<See222 step={s} values={values} animate={false} />);
      if (s < 2) expect(container.querySelector("table"), `step ${s}`).toBeNull();
      else {
        const t = container.querySelector("table.matrix");
        expect(t, `step ${s}`).not.toBeNull();
        expect(t.querySelector("caption").textContent).toBe(captions[s - 2]);
      }
      unmount();
    }
  });

  it("the table is a real table: th scope col and row, a sr-only corner, and no empty td", () => {
    const { container } = render(<See222 step={3} values={values} animate={false} />);
    const t = container.querySelector("table.matrix");
    const colHeads = [...t.querySelectorAll("thead th")];
    expect(colHeads.every((th) => th.getAttribute("scope") === "col")).toBe(true);
    expect(colHeads[0].querySelector(".sr-only").textContent).toBe("First word");
    const rowHeads = [...t.querySelectorAll("tbody th")];
    expect(rowHeads.every((th) => th.getAttribute("scope") === "row")).toBe(true);
    expect(rowHeads.map(visual)).toEqual(["<s>", "I", "like", "NLP", "AI", "love"]);
    expect(spoken(rowHeads[0])).toBe("start marker");
    for (const td of t.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
    expect(container.querySelector(".matrix-scroll").hasAttribute("tabindex")).toBe(false); // jsdom: no overflow
  });

  it("step 2 counts table matches the corpus counted independently; the last column is the first-word count at step 3", () => {
    const { container, unmount } = render(<See222 step={2} values={values} animate={false} />);
    const t = container.querySelector("table.matrix");
    const cols = [...t.querySelectorAll("thead th")].slice(1).map(visual);
    expect(cols).toEqual(values.s.exVocab);
    const rows = [...t.querySelectorAll("tbody tr")];
    rows.forEach((tr, r) => {
      const h = values.s.exHist[r].toLowerCase();
      const cells = [...tr.querySelectorAll("td")].map((td) => td.textContent);
      cells.forEach((cell, c) => {
        const w = values.s.exVocab[c].toLowerCase();
        expect(cell, `${h} ${w}`).toBe(String(g(EX.bi, `${h} ${w}`)));
      });
    });
    unmount();
    const s3 = render(<See222 step={3} values={values} animate={false} />).container.querySelector("table.matrix");
    expect([...s3.querySelectorAll("thead th")].slice(-1)[0].textContent).toBe("First-word count");
    expect([...s3.querySelectorAll("tbody tr")].map((tr) => tr.querySelector("td:last-child").textContent)).toEqual(["3", "3", "2", "2", "1", "1"]);
  });

  it("step 4 shares: the I like cell is marked with a word and a border, and zero shares print as 0", () => {
    const { container } = render(<See222 step={4} values={values} animate={false} />);
    const marked = container.querySelectorAll("td[data-highlight]");
    expect(marked).toHaveLength(1);
    expect(marked[0].textContent).toContain("Marked");
    expect(marked[0].textContent).toContain("0.6667");
    const row = marked[0].closest("tr").querySelector("th").textContent;
    expect(row).toBe("I");
    const col = [...container.querySelectorAll("table.matrix thead th")][Number(marked[0].cellIndex)].textContent;
    expect(col).toBe("like");
    const iRow = [...container.querySelectorAll("tbody tr")][1].querySelectorAll("td");
    expect([...iRow].map((td) => td.textContent)).toEqual(["0", "Marked 0.6667", "0", "0", "0.3333", "0"]);
  });

  it("step 5 adds the row sum column reading 1.0000 for every row, and the row sums are not marked", () => {
    const { container } = render(<See222 step={5} values={values} animate={false} />);
    const sums = [...container.querySelectorAll("tbody tr")].map((tr) => tr.querySelector("td:last-child").textContent);
    expect(sums).toEqual(["1.0000", "1.0000", "1.0000", "1.0000", "1.0000", "1.0000"]);
    expect(container.querySelectorAll("td[data-highlight]")).toHaveLength(0);
  });

  it("animate=false: no arrow moves and the end state shows at every step", () => {
    for (let s = 1; s < 6; s += 1) {
      const { unmount, container } = render(<See222 step={s} values={values} animate={false} />);
      expect(container.querySelectorAll(".flow-dot-move"), `step ${s}`).toHaveLength(0);
      unmount();
    }
  });

  it("opening the Pair counts box shows its pairs with counts; Escape closes the dialog and returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See222 step={2} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Count C\(pair\)/ });
    await user.click(box);
    const dialog = screen.getByRole("dialog", { name: "Pair counts" });
    expect(visual(dialog)).toContain("I like: 2");
    expect(visual(dialog)).toContain("NLP </s>: 2");
    expect(visual(dialog)).toContain("<s> I: 3");
    expect(spoken(dialog)).toContain("NLP end marker: 2");
    expect(spoken(dialog)).toContain("start marker I: 3");
    expect(spoken(dialog)).not.toMatch(/<\/?s>/);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("the Divide dialog shows each pair as count / first-word count = share, live from the bound arrays", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See222 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Divide/ }));
    const dialog = screen.getByRole("dialog", { name: "Divide" });
    expect(visual(dialog)).toContain("I like: 2 / 3 = 0.6667");
    expect(visual(dialog)).toContain("<s> I: 3 / 3 = 1.0000");
    expect(visual(dialog)).toContain("I love: 1 / 3 = 0.3333");
  });

  it("the Probability table dialog reads each row sum", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See222 step={5} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Probability table/ }));
    const dialog = screen.getByRole("dialog", { name: "Probability table" });
    expect(dialog.textContent).toContain("Row I adds up to 1.0000");
  });

  it("SeeIt walks the six captions with the matching box current, and the step count reads Step n of 6", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See222} values={values} label="Counts to probabilities: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      const cap = document.querySelector(".seeit-caption").textContent;
      expect(cap).toBe(CAPTIONS[i]);
      expect(cap).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      if (i < 5) await user.click(within(fig).getByRole("button", { name: "Next" }));
    }
  });

  it("SeeIt: Back is disabled on the first step; the arrow keys step back and forward", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See222} values={values} label="Counts to probabilities: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    expect(current()).toEqual(["Tokens + markers"]);
    await user.keyboard("{ArrowRight}");
    expect(current()).toEqual(["Count C(pair)"]);
    await user.keyboard("{ArrowLeft}");
    expect(current()).toEqual(["Tokens + markers"]);
  });
});
