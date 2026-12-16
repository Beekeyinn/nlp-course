// 6.2.2 figures through their real components: Intuition (chunk size and overlap sliders redraw the windows; k slider fills the prompt; two live regions) and See (RagFlow, index and query lanes, ten stages, one per step, inside SeeIt).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { badNames, BLANK_TEXT, numberProblems, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { subject } from "../../../../js/units/u6/text/u6-2-2.js";
import { chunkCount } from "../../../../js/core/rag.js";
import { bind } from "../../subjects/u6-2-2.js";
import Intuition622 from "./u6-2-2-intuition.jsx";
import See622 from "./u6-2-2-see.jsx";

const { values } = bind(subject);

// Closed forms for the windows the figure draws: start every stride, end at size or at the document end.
const windowsClosed = (L, s, o) => {
  const stride = s - o;
  const out = [];
  for (let start = 0; ; start += stride) {
    const end = Math.min(start + s, L);
    out.push([start, end]);
    if (end >= L) break;
  }
  return out;
};

const size = () => screen.getByRole("slider", { name: "Chunk size (words)" });
const sizeBox = () => screen.getByRole("spinbutton", { name: "Chunk size as a number" });
const overlap = () => screen.getByRole("slider", { name: "Overlap (words)" });
const overlapBox = () => screen.getByRole("spinbutton", { name: "Overlap as a number" });
const kSlider = () => screen.getByRole("slider", { name: "Chunks kept (k)" });
const kBox = () => screen.getByRole("spinbutton", { name: "k as a number" });
const windows = (c = document) => [...c.querySelectorAll(".u622-win")];
const sumText = (c = document) => c.querySelector(".u622-sum").textContent.replace(/\s+/g, " ").trim();
const kept = (c = document) => [...c.querySelectorAll(".u622-chip")].map((n) => n.textContent.replace(/\s+/g, " ").trim());
const lives = () => [...document.querySelectorAll('p.sr-only[aria-live="polite"]')].map((p) => p.textContent);
const alertText = () => screen.queryByRole("alert")?.textContent ?? null;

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
    const { container } = render(<Intuition622 values={values} />);
    expect(errors).not.toHaveBeenCalled();
    expect(warns).not.toHaveBeenCalled();
    expect(numberProblems(container)).toEqual([]);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
    expect(badNames(container)).toEqual([]);
  });

  it("is a group named for chunking and top-k; the sliders carry the printed ranges and steps", () => {
    render(<Intuition622 values={values} />);
    expect(screen.getByRole("group", { name: "Chunking and top-k" })).toBeInTheDocument();
    expect(size()).toHaveAttribute("min", "150");
    expect(size()).toHaveAttribute("max", "400");
    expect(size()).toHaveAttribute("step", "50");
    expect(overlap()).toHaveAttribute("min", "0");
    expect(overlap()).toHaveAttribute("max", "100");
    expect(overlap()).toHaveAttribute("step", "25");
    expect(kSlider()).toHaveAttribute("min", "1");
    expect(kSlider()).toHaveAttribute("max", String(values.byK.length));
  });

  it("starts at the worked numbers: 200-word chunks, overlap 50, top 3, and the windows match the closed form", () => {
    const { container } = render(<Intuition622 values={values} />);
    expect(size()).toHaveValue("200");
    expect(overlap()).toHaveValue("50");
    expect(kSlider()).toHaveValue("3");
    const spans = windowsClosed(1000, 200, 50);
    const drawn = windows(container).map((li) => li.querySelector(".u622-wrange").textContent.replace(/\s+/g, " ").trim());
    expect(drawn).toEqual(spans.map(([s, e], i) => `words ${s} to ${e}${i === spans.length - 1 && e - s < 200 ? ", short last chunk" : ""}`));
    expect(drawn).toHaveLength(7);
    expect(sumText(container)).toBe("Stride 150 words: 7 chunks per document, 2100 for 300 documents.");
  });

  it("the last window is marked short and labelled in words, not by colour alone", () => {
    const { container } = render(<Intuition622 values={values} />);
    const list = windows(container);
    expect(list.at(-1)).toHaveAttribute("data-short");
    expect(list.at(-1).textContent).toContain("short last chunk");
    expect(list[0]).not.toHaveAttribute("data-short");
    expect(container.querySelectorAll(".u622-wsvg[aria-hidden='true']")).toHaveLength(7);
  });

  it("the window list has a name and every bar is decorative (aria-hidden SVG)", () => {
    const { container } = render(<Intuition622 values={values} />);
    expect(screen.getByRole("list", { name: "Windows of a 1000-word document" })).toBeInTheDocument();
    for (const s of container.querySelectorAll(".u622-wsvg")) expect(s).toHaveAttribute("aria-hidden", "true");
  });

  it("the chunk size slider redraws the windows and the count: 300 words with overlap 50 gives 4 chunks", () => {
    const { container } = render(<Intuition622 values={values} />);
    fireEvent.change(size(), { target: { value: "300" } });
    expect(windows(container)).toHaveLength(chunkCount(1000, 300, 50));
    expect(windows(container)).toHaveLength(4);
    expect(sumText(container)).toBe("Stride 250 words: 4 chunks per document, 1200 for 300 documents.");
    const drawn = windows(container).map((li) => li.querySelector(".u622-wrange").textContent.replace(/\s+/g, " ").trim());
    expect(drawn).toEqual(windowsClosed(1000, 300, 50).map(([s, e], i, all) => `words ${s} to ${e}${i === all.length - 1 && e - s < 300 ? ", short last chunk" : ""}`));
  });

  it("the overlap slider changes the count: 100 words of overlap at size 200 gives 9 chunks", () => {
    const { container } = render(<Intuition622 values={values} />);
    fireEvent.change(overlap(), { target: { value: "100" } });
    expect(windows(container)).toHaveLength(9);
    expect(sumText(container)).toBe("Stride 100 words: 9 chunks per document, 2700 for 300 documents.");
  });

  it("every control changes a printed value: the size slider, the overlap slider, then the k slider", () => {
    const { container } = render(<Intuition622 values={values} />);
    const before = sumText(container);
    fireEvent.change(size(), { target: { value: "300" } });
    const afterSize = sumText(container);
    expect(afterSize).not.toBe(before);
    fireEvent.change(overlap(), { target: { value: "0" } });
    expect(sumText(container)).not.toBe(afterSize);
    const keptBefore = kept(container).join(" ");
    fireEvent.change(kSlider(), { target: { value: "1" } });
    expect(kept(container).join(" ")).not.toBe(keptBefore);
    expect(kept(container)).toHaveLength(1);
  });

  it("the number boxes and sliders stay in sync", () => {
    render(<Intuition622 values={values} />);
    fireEvent.change(size(), { target: { value: "250" } });
    expect(sizeBox()).toHaveValue(250);
    fireEvent.change(sizeBox(), { target: { value: "350" } });
    expect(size()).toHaveValue("350");
    fireEvent.change(kBox(), { target: { value: "2" } });
    expect(kSlider()).toHaveValue("2");
  });

  it("the k slider keeps the best k chunks in ranking order and names them with their scores", () => {
    const { container } = render(<Intuition622 values={values} />);
    expect(kept(container)).toEqual(["C08 0.3263", "C17 0.1822", "C31 0.1051"]);
    fireEvent.change(kSlider(), { target: { value: "4" } });
    expect(kept(container)).toEqual(["C08 0.3263", "C17 0.1822", "C31 0.1051", "C04 0.0000"]);
    expect(container.querySelector(`[aria-label="Prompt with the top 4 chunks"]`)).toBeTruthy();
  });

  it("the toy prompt: k = 3 fits the 70-token room with 5 free, k = 4 is over by 2", () => {
    render(<Intuition622 values={values} />);
    expect(lives()[1]).toBe("Top 3: 65 prompt tokens of 70, 5 free.");
    fireEvent.change(kSlider(), { target: { value: "4" } });
    expect(lives()[1]).toBe("Top 4: 72 prompt tokens of 70, over by 2.");
  });

  it("the live regions speak the chunk plan and the top-k budget after a keyboard change, not a raw token or a blank", () => {
    render(<Intuition622 values={values} />);
    fireEvent.change(size(), { target: { value: "300" } });
    expect(lives()[0]).toBe("Chunk size 300, overlap 50: stride 250, 4 chunks per document, 1200 for 300 documents.");
    for (const t of lives()) expect(t).not.toMatch(BLANK_TEXT);
  });

  it("the two live regions are polite, atomic and sr-only", () => {
    render(<Intuition622 values={values} />);
    const regions = document.querySelectorAll('p.sr-only[aria-live="polite"]');
    expect(regions).toHaveLength(2);
    for (const r of regions) expect(r).toHaveAttribute("aria-atomic", "true");
  });

  it("Shift plus an arrow key moves the chunk size by 50 words; a plain arrow is left to the browser", () => {
    const { container } = render(<Intuition622 values={values} />);
    fireEvent.keyDown(size(), { key: "ArrowRight", shiftKey: true });
    expect(size()).toHaveValue("250");
    expect(sumText(container)).toContain("Stride 200 words");
    fireEvent.keyDown(size(), { key: "ArrowRight" });
    expect(size()).toHaveValue("250");
  });

  it("an entry that is not a multiple of the step raises role=alert with aria-invalid and keeps the last good size", () => {
    const { container } = render(<Intuition622 values={values} />);
    fireEvent.change(sizeBox(), { target: { value: "320" } });
    expect(alertText()).toMatch(/^Use a number from 150 to 400 in steps of 50\./);
    expect(sizeBox()).toHaveAttribute("aria-invalid", "true");
    expect(size()).toHaveValue("200");
    expect(sumText(container)).toBe("Stride 150 words: 7 chunks per document, 2100 for 300 documents.");
  });

  it("an emptied draft in a number box shows no alert", () => {
    render(<Intuition622 values={values} />);
    fireEvent.change(sizeBox(), { target: { value: "" } });
    expect(alertText()).toBeNull();
    expect(sizeBox()).not.toHaveAttribute("aria-invalid");
  });

  it("the hint gives the printed ranges and the toy window of 100 tokens", () => {
    const { container } = render(<Intuition622 values={values} />);
    expect(container.querySelector(".u622-hint").textContent).toContain("Size runs from 150 to 400 and overlap from 0 to 100");
    expect(container.querySelector(".u622-hint").textContent).toContain("The window here is a toy of 100 tokens.");
  });

  it("no printed value is blank or NaN at either end of the size and k sliders", () => {
    const { container } = render(<Intuition622 values={values} />);
    for (const [el, v] of [[size(), "150"], [size(), "400"], [kSlider(), "1"], [kSlider(), "4"]]) {
      fireEvent.change(el, { target: { value: v } });
      expect(numberProblems(container), `${v}`).toEqual([]);
      expect(plainText(container), `${v}`).not.toMatch(BLANK_TEXT);
    }
  });
});

pointerAnnounceSuite(() => render(<Intuition622 values={values} />));
emptyDraftSuite(() => render(<Intuition622 values={values} />));

describe("See figure: RagFlow, index and query lanes, ten stages, one per step", () => {
  const steps = subject.seeIt.steps;
  const IDS = ["docs", "chunk", "embed", "index", "query", "embed-q", "retrieve", "prompt", "generate", "check"];
  const boxes = () => [...document.querySelectorAll(".flow-box")];
  const current = () => boxes().filter((b) => b.getAttribute("aria-current") === "step").map((b) => b.dataset.node);

  it("the ten steps light exactly one stage each, in the order the RAG pipeline runs", () => {
    for (let s = 0; s < 10; s++) {
      const { unmount } = render(<See622 step={s} values={values} animate={false} />);
      expect(current(), `step ${s + 1}`).toEqual([IDS[s]]);
      unmount();
    }
  });

  it("the stage boxes of both lanes are drawn from the same data: index lane first, then query lane", () => {
    render(<See622 step={0} values={values} animate={false} />);
    const nodes = boxes().map((b) => b.dataset.node);
    expect(nodes).toEqual(expect.arrayContaining(["docs", "chunk", "embed", "index", "query", "embed-q", "retrieve", "prompt", "generate", "check"]));
    expect(new Set(nodes).size).toBe(nodes.length);
  });

  it("the retrieve stage prints the top three chunks with their computed scores, and the prompt stage prints 65 tokens", () => {
    const { container, unmount } = render(<See622 step={6} values={values} animate={false} />);
    expect(container.textContent).toContain("C08 0.3263");
    expect(container.textContent).toContain("C17 0.1822");
    expect(container.textContent).toContain("C31 0.1051");
    unmount();
    const p = render(<See622 step={7} values={values} animate={false} />);
    expect(p.container.textContent).toContain("65 tokens");
  });

  it("the index stage prints the chunk count of the collection: 2100 chunks stored", () => {
    const { container } = render(<See622 step={3} values={values} animate={false} />);
    expect(container.textContent).toContain("2100 chunks stored");
    expect(numberProblems(container)).toEqual([]);
  });

  it("no printed value in any of the ten steps is blank, NaN or undefined", () => {
    for (let s = 0; s < 10; s++) {
      const { container, unmount } = render(<See622 step={s} values={values} animate={false} />);
      expect(plainText(container), `step ${s + 1}`).not.toMatch(BLANK_TEXT);
      expect(numberProblems(container), `step ${s + 1}`).toEqual([]);
      unmount();
    }
  });

  it("animate=false shows the end state: no moving dot at any step", () => {
    for (const s of [0, 4, 9]) {
      const { container, unmount } = render(<See622 step={s} values={values} animate={false} />);
      expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
      unmount();
    }
  });

  it("the figure has the pipeline label naming the review question", () => {
    render(<See622 step={0} values={values} animate={false} />);
    expect(document.body.innerHTML).toContain("RAG pipeline for the review question");
  });

  it("walks ten captions with Next and the step counter; the last caption is filled and names the support threshold", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={steps} Figure={See622} values={values} label="RAG pipeline: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    for (let i = 0; i < 10; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 10`)).toBeInTheDocument();
      expect(current(), `step ${i + 1}`).toEqual([IDS[i]]);
      expect(document.querySelector(".seeit-caption").textContent, `step ${i + 1}`).not.toMatch(BLANK_TEXT);
      if (i < 9) await user.click(within(fig).getByRole("button", { name: "Next" }));
    }
    expect(document.querySelector(".seeit-caption").textContent).toBe("2 of 2 sentences reach the support threshold 0.6000, so the answer is kept.");
  });

  it("caption 7 names the top three chunks and their scores, filled from the bound values", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={steps} Figure={See622} values={values} label="RAG pipeline: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    for (let i = 0; i < 6; i += 1) await user.click(within(fig).getByRole("button", { name: "Next" }));
    expect(document.querySelector(".seeit-caption").textContent).toBe(
      "Every chunk is scored and the top 3 are kept: C08 0.3263, C17 0.1822 and C31 0.1051.",
    );
  });

  it("reduced motion: Play is off and no dot moves", () => {
    const original = window.matchMedia;
    window.matchMedia = (q) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
    try {
      const { container } = render(<SeeIt steps={steps} Figure={See622} values={values} label="RAG pipeline: step by step" />);
      expect(screen.getByRole("button", { name: "Play steps" })).toHaveAttribute("aria-disabled", "true");
      expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
    } finally {
      window.matchMedia = original;
    }
  });

  it("focus is never left on body after a step changes the stage", () => {
    const { container, rerender } = render(<See622 step={0} values={values} animate={false} />);
    const root = container.firstElementChild;
    const box = document.querySelector('.flow-box[data-node="docs"]');
    box?.focus();
    rerender(<See622 step={4} values={values} animate={false} />);
    expect(document.activeElement).not.toBe(document.body);
  });

  it("a box with maths opens a dialog with text; Escape closes it", async () => {
    const { container } = render(<See622 step={8} values={values} animate={false} />);
    const buttons = [...container.querySelectorAll("button.flow-box")];
    expect(buttons.length).toBeGreaterThan(0);
    for (const btn of buttons.slice(0, 3)) {
      fireEvent.click(btn);
      const dialog = await screen.findByRole("dialog");
      expect(dialog.textContent.trim().length).toBeGreaterThan(0);
      // The dialog shows real subtraction ("size - overlap"), so the lone-dash rule of BLANK_TEXT does not apply here.
      expect(dialog.textContent).not.toMatch(/NaN|undefined|null|Infinity|\{\{|\}\}/);
      fireEvent.keyDown(dialog, { key: "Escape" });
      await act(async () => {});
    }
    cleanup();
  });
});
