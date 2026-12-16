// FamilyFlow (5.2.1, 5.2.2, 5.2.3 See-it): stage order, skip edges, shapes, [MASK], blocked cells, numbers, dialogs, guards.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { familyData } from "../../subjects/u5-family.js";
import { badNames, BLANK_TEXT, numberProblems, plainText } from "../../test/figure-numbers.js";
import FamilyFlow from "./family-flow.jsx";

const TOKENS = ["the", "cat", "sat", "on", "the", "mat"]; // n = 6, last word becomes [MASK] in bert
const KINDS = { bert: 6, gpt: 6, t5: 7, llama: 9 }; // step count per kind
// Designer's active stage id per step (data-node on each box).
const IDS = {
  bert: ["tokens", "pos", "attn", "row", "logits", "soft"],
  gpt: ["tokens", "pos", "attn", "row", "logits", "soft"],
  t5: ["enc", "pos", "encAttn", "dec", "msa", "cross", "out"],
  llama: ["tokens", "norm1", "rope", "attn", "add1", "norm2", "ffn", "add2", "out"],
};
// Packet labels for n = 3 tokens, dk = 4, V = 7 words.
const PACKETS = {
  bert: ["X: 3×4", "Xp: 3×4", "out: 3×4", "h: 1×4", "logits: 1×7"],
  gpt: ["X: 3×4", "Xp: 3×4", "out: 3×4", "h: 1×4", "logits: 1×7"],
  t5: ["X: 3×4", "Xp: 3×4", "memory: 3×4", "Y: 1×4", "Q: 1×4", "h: 1×4"],
  llama: ["X: 3×4", "norm: 3×4", "Q, K: 3×4", "attn: 3×4", "sum: 3×4", "norm: 3×4", "ffn: 3×4", "last row: 1×4", "skip: 3×4"],
};
const SRC = readFileSync(join(__dirname, "family-flow.jsx"), "utf8");
const CSS = readFileSync(join(__dirname, "family-flow.css"), "utf8");

const view = (kind, { step = 0, tokens = TOKENS, animate = false, label } = {}) =>
  render(<FamilyFlow kind={kind} step={step} animate={animate} data={familyData(kind, tokens)} label={label} />);
const boxes = () => [...document.querySelectorAll(".flow-box")];
const currentIds = () => boxes().filter((b) => b.getAttribute("aria-current") === "step").map((b) => b.dataset.node);
const flowList = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
const dataGroup = () => screen.getByRole("group", { name: /data at this step/ });
const activePackets = () => [...document.querySelectorAll(".flow-packet[data-active]")].map((el) => el.textContent).sort();
const cellsOf = (node) => [...document.querySelectorAll(`.flow-box[data-node="${node}"] .flow-cell`)].map((c) => c.textContent);
// Grid cells minus the row-name column (first cell of every row), given the row length n + 1.
const valuesOf = (node, n) => cellsOf(node).filter((_, i) => i % (n + 1) !== 0);

// Vitest does not process CSS imports; inject the shipped rules so userEvent sees pointer-events:auto on boxes.
let styleEl;
beforeAll(() => {
  styleEl = document.createElement("style");
  styleEl.textContent = [join(__dirname, "../figures.css"), join(__dirname, "fam-shared.css"), join(__dirname, "family-flow.css")].map((f) => readFileSync(f, "utf8")).join("\n");
  document.head.appendChild(styleEl);
});
afterAll(() => styleEl.remove());

let errSpy;
beforeEach(() => {
  // React logs caught render errors; the throw assertions are the signal.
  errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => errSpy.mockRestore());

describe("FamilyFlow: step count and stage order", () => {
  it.each(Object.entries(KINDS))("%s: one box per step, in the designer's order (%i)", (kind, n) => {
    view(kind);
    expect(boxes()).toHaveLength(n);
    expect(boxes().map((b) => b.dataset.node)).toEqual(IDS[kind]);
  });

  it.each(Object.keys(KINDS))("%s: aria-current walks the stages one per step", (kind) => {
    const { rerender } = view(kind);
    IDS[kind].forEach((id, s) => {
      rerender(<FamilyFlow kind={kind} step={s} animate={false} data={familyData(kind, TOKENS)} />);
      expect(currentIds(), `step ${s}`).toEqual([id]);
    });
  });

  it.each(Object.keys(KINDS))("%s: steps past the end clamp to the last stage, below zero to the first", (kind) => {
    const { rerender } = view(kind, { step: 99 });
    expect(currentIds()).toEqual([IDS[kind].at(-1)]);
    rerender(<FamilyFlow kind={kind} step={-1} animate={false} data={familyData(kind, TOKENS)} />);
    expect(currentIds()).toEqual([IDS[kind][0]]);
  });

  it.each(Object.keys(KINDS))("%s: boxes before the step are done, after it idle", (kind) => {
    view(kind, { step: 3 });
    boxes().forEach((b, i) => {
      const want = i < 3 ? "done" : i === 3 ? "active" : "idle";
      expect(b.dataset.state, `box ${i}`).toBe(want);
    });
  });
});

describe("FamilyFlow: skip edges and repeat frame", () => {
  it.each(Object.keys(KINDS))("%s: 'skips to' entries and dashed skip paths only for LLaMA (2) and no other kind", (kind) => {
    const { container } = view(kind);
    const skips = flowList().filter((t) => t.includes("skips to"));
    const paths = container.querySelectorAll('path.flow-edge[data-route="skip"]');
    const want = kind === "llama" ? 2 : 0;
    expect(skips).toHaveLength(want);
    expect(paths).toHaveLength(want);
  });

  it("LLaMA names its two residual skips from input to Add 1 and from Add 1 to Add 2", () => {
    view("llama");
    const skips = flowList().filter((t) => t.includes("skips to"));
    expect(skips).toEqual(["Tokens skips to Residual add 1: skip: 6×4", "Residual add 1 skips to Residual add 2: skip: 6×4"]);
  });

  it("LLaMA skip-add1 lights at step 4 and skip-add2 at step 7, and nowhere else", () => {
    const { rerender } = view("llama");
    const lit = () => [...document.querySelectorAll('path.flow-edge[data-route="skip"][data-active]')].length;
    for (let s = 0; s < 9; s++) {
      rerender(<FamilyFlow kind="llama" step={s} animate={false} data={familyData("llama", TOKENS)} />);
      expect(lit(), `step ${s}`).toBe(s === 4 || s === 7 ? 1 : 0);
    }
    rerender(<FamilyFlow kind="llama" step={4} animate={false} data={familyData("llama", TOKENS)} />);
    expect(activePackets()).toEqual(["attn: 6×4", "skip: 6×4"]);
  });

  it("LLaMA shows the x N layers repeat frame; no other kind has one", () => {
    const { unmount } = view("llama");
    expect(flowList()).toContainEqual("× N layers (one shown): RMSNorm 1, RoPE on Q and K, Causal attention, Residual add 1, RMSNorm 2, SwiGLU, Residual add 2");
    expect(document.querySelector(".flow-group-badge")?.textContent).toBe("× N layers (one shown)");
    unmount();
    for (const kind of ["bert", "gpt", "t5"]) {
      const { unmount: u } = view(kind);
      expect(document.querySelector(".flow-group-badge"), kind).toBeNull();
      expect(flowList().join("\n"), kind).not.toContain("× N layers");
      u();
    }
  });
});

// Lit edges per step (designer table): edge lights with the stage it feeds; LLaMA step 4 and 7 add a skip.
const LIT = {
  bert: [0, 1, 1, 1, 1, 1],
  gpt: [0, 1, 1, 1, 1, 1],
  t5: [0, 1, 1, 0, 1, 2, 1],
  llama: [0, 1, 1, 1, 2, 1, 1, 2, 1],
};

describe("FamilyFlow: lit edges", () => {
  it.each(Object.keys(KINDS))("%s: lit edge and moving-dot count per step", (kind) => {
    const { rerender } = view(kind);
    LIT[kind].forEach((want, s) => {
      rerender(<FamilyFlow kind={kind} step={s} animate={false} data={familyData(kind, TOKENS)} />);
      expect(document.querySelectorAll(".flow-edge[data-active]"), `step ${s}`).toHaveLength(want);
      expect(document.querySelectorAll(".flow-dot"), `step ${s} dots`).toHaveLength(want);
    });
  });

  it("T5 step 5 lights encAttn-cross and msa-cross: the memory and Q packets", () => {
    view("t5", { step: 5 });
    expect(activePackets()).toEqual(["Q: 1×4", "memory: 6×4"]); // TOKENS has 6 words
  });
});

describe("FamilyFlow: boundary sizes", () => {
  it.each([1, 2, 8])("n = %i: every kind renders every step with clean numbers", (n) => {
    const tokens = Array.from({ length: n }, (_, i) => ["the", "cat", "sat", "on", "mat", "dog", "slept", "the"][i]);
    for (const kind of Object.keys(KINDS)) {
      for (let s = 0; s < KINDS[kind]; s++) {
        const { container, unmount } = view(kind, { tokens, step: s });
        expect(numberProblems(container), `${kind} n=${n} step ${s}`).toEqual([]);
        unmount();
      }
    }
  });
});

describe("FamilyFlow: printed shapes and tokens", () => {
  it.each(Object.keys(PACKETS))("%s: shapes follow n = 3 tokens (X: 3×4, not 6×4)", (kind) => {
    view(kind, { tokens: ["the", "cat", "sat"] });
    const text = flowList().join("\n");
    for (const p of PACKETS[kind]) expect(text, p).toContain(p);
    expect(text).not.toMatch(/6×4/);
  });

  it.each(["bert", "gpt", "llama"])("%s: attention weights print as n by n (3×3) at the last step", (kind) => {
    const { container } = view(kind, { tokens: ["the", "cat", "sat"], step: IDS[kind].length - 1 });
    expect(container.textContent).toContain("weights: 3×3");
    expect(valuesOf("attn", 3)).toHaveLength(9);
  });

  it("bert: last row is [MASK] in the tokens grid and the input strip", () => {
    const { container } = view("bert");
    const cells = cellsOf("tokens");
    expect(cells).toHaveLength(6 * 5);
    expect(cells[5 * 5]).toBe("[MASK]");
    expect(container.querySelector('.flow-box[data-node="tokens"] .sr-only')?.textContent).toContain("row 6: [MASK]");
    expect(within(dataGroup()).getByText("the cat sat on the [MASK]", { selector: ".stepdata-val" })).toBeInTheDocument();
  });

  it("gpt keeps the last word (no [MASK]); t5 never prints [MASK]", () => {
    const g = view("gpt");
    expect(g.container.querySelector('.flow-box[data-node="tokens"] .sr-only').textContent).toContain("row 6: mat");
    expect(g.container.textContent).not.toContain("[MASK]");
    g.unmount();
    const t = view("t5");
    expect(t.container.textContent).not.toContain("[MASK]");
  });
});

describe("FamilyFlow: blocked cells", () => {
  it("gpt attention prints blocked right of the diagonal: 15 of 36 cells for n = 6", () => {
    view("gpt", { step: 2 });
    const cells = cellsOf("attn");
    expect(valuesOf("attn", 6).filter((c) => c === "blocked")).toHaveLength(15);
    expect(valuesOf("attn", 6).filter((c) => c !== "blocked")).toHaveLength(21);
    expect(cells).toHaveLength(42);
  });

  it("llama causal attention prints the same 15 blocked cells", () => {
    view("llama", { step: 3 });
    expect(cellsOf("attn").filter((c) => c === "blocked")).toHaveLength(15);
  });

  it("bert has no blocked cell at any step", () => {
    for (let s = 0; s < 6; s++) {
      const { container, unmount } = view("bert", { step: s });
      expect(container.textContent, `step ${s}`).not.toContain("blocked");
      unmount();
    }
  });

  it("t5 masked self-attention is one token: 1 by 1 grid, no blocked cell, and its dialog says why", async () => {
    const user = userEvent.setup();
    const idle = view("t5", { step: 0 }); // sub shows the op until the box is reached
    expect(document.querySelector('.flow-box[data-node="msa"] .flow-sub').textContent).toBe("one token reads itself; nothing to mask yet");
    idle.unmount();
    view("t5", { step: 4 });
    expect(valuesOf("msa", 1)).toEqual(["1.0000"]);
    expect(cellsOf("msa")).not.toContain("blocked");
    await user.click(document.querySelector('.flow-box[data-node="msa"]'));
    const text = screen.getByRole("dialog", { name: "Masked self-attention" }).textContent;
    expect(text).toContain("One token, so nothing lies to its right and nothing is blocked. From the second target token on, cells right of the diagonal are blocked.");
    expect(text).not.toContain("Cells right of the diagonal are blocked before");
  });

  it("gpt with n > 1 keeps the blocked-before-softmax sentence in its attention dialog", async () => {
    const user = userEvent.setup();
    view("gpt", { step: 2 });
    await user.click(document.querySelector('.flow-box[data-node="attn"]'));
    expect(screen.getByRole("dialog").textContent).toContain("Cells right of the diagonal are blocked before the softmax, so they get weight 0.");
  });
});

describe("FamilyFlow: boxes sit level", () => {
  it.each(Object.keys(KINDS))("%s: every straight edge between boxes of one row runs level; only T5's memory edge is vertical", (kind) => {
    const { container } = view(kind);
    const lines = [...container.querySelectorAll("line.flow-edge")].map((l) => ["x1", "y1", "x2", "y2"].map((a) => Number(l.getAttribute(a))));
    const vertical = lines.filter(([x1, , x2]) => Math.abs(x1 - x2) < 0.5);
    const level = lines.filter(([, y1, , y2]) => Math.abs(y1 - y2) < 0.5);
    expect(vertical).toHaveLength(kind === "t5" ? 1 : 0);
    expect(level).toHaveLength(lines.length - vertical.length);
  });
});

describe("FamilyFlow: wording", () => {
  it("the last stage is named for the highest probability, not for being best or right", () => {
    view("gpt", { step: 5 });
    expect(document.querySelector('.flow-box[data-node="soft"] .flow-label').textContent).toBe("Most likely word");
    expect(document.querySelector('.flow-box[data-node="soft"] .flow-sub').textContent).toMatch(/^highest probability: /);
    expect(document.body.textContent).not.toMatch(/best/i);
  });
});

describe("FamilyFlow: numbers", () => {
  it.each(Object.keys(KINDS))("%s: numberProblems clean and no NaN, dash or infinity text at every step", (kind) => {
    for (let s = 0; s < KINDS[kind]; s++) {
      const { container, unmount } = view(kind, { step: s });
      expect(numberProblems(container), `${kind} step ${s}`).toEqual([]);
      expect(plainText(container), `${kind} step ${s}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `${kind} step ${s} names`).toEqual([]);
      unmount();
    }
  });

  it.each(Object.keys(KINDS))("%s: changing one token changes the numbers shown in the step's data strip", (kind) => {
    const a = view(kind, { tokens: ["the", "cat", "sat"], step: 0 });
    const before = dataGroup().textContent;
    a.unmount();
    view(kind, { tokens: ["the", "dog", "sat"], step: 0 });
    const after = dataGroup().textContent;
    expect(before).toContain("cat");
    expect(after).not.toBe(before);
    expect(after).toContain("dog");
  });

  it("the swapped word's own vector prints in the output strip (cat versus dog at step 0)", () => {
    view("gpt", { tokens: ["the", "dog", "sat"], step: 0 });
    expect(dataGroup().textContent).toContain("1.8");
  });
});

describe("FamilyFlow: animate false end state", () => {
  it("LLaMA at its last step renders the end state with no moving dot and the best word", () => {
    const data = familyData("llama", TOKENS);
    const { container } = render(<FamilyFlow kind="llama" step={8} animate={false} data={data} />);
    expect(currentIds()).toEqual(["out"]);
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
    expect(boxes().slice(0, 8).every((b) => b.dataset.state === "done")).toBe(true);
    expect(within(dataGroup()).getByText(data.best, { selector: ".stepdata-val" })).toBeInTheDocument();
    expect(numberProblems(container)).toEqual([]);
  });
});

describe("FamilyFlow: boxes are buttons that open a dialog", () => {
  it.each(Object.keys(KINDS))("%s: every box is a button with aria-haspopup=dialog", (kind) => {
    view(kind);
    expect(boxes()).toHaveLength(KINDS[kind]);
    for (const b of boxes()) {
      expect(b.tagName).toBe("BUTTON");
      expect(b).toHaveAttribute("aria-haspopup", "dialog");
    }
  });

  it("one click on a box opens its dialog named by the box, with rendered maths and no KaTeX error", async () => {
    const user = userEvent.setup();
    const { container } = view("bert");
    const box = boxes()[0];
    await user.click(box);
    const dialog = screen.getByRole("dialog", { name: "Tokens" });
    expect(dialog).toHaveTextContent("Row 6 is the [MASK] vector");
    expect(dialog.querySelector(".katex-error")).toBeNull();
    await user.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog", { name: "Tokens" })).toBeNull();
  });

  it.each(Object.keys(KINDS))("%s: each box opens a dialog on one click with no KaTeX errors", async (kind) => {
    const user = userEvent.setup();
    view(kind);
    for (const b of boxes()) {
      const label = b.querySelector(".flow-label").textContent;
      await user.click(b);
      const dialog = screen.getByRole("dialog", { name: label });
      expect(dialog.querySelector(".katex-error"), label).toBeNull();
      expect(dialog.textContent.trim().length, label).toBeGreaterThan(0);
      await user.click(within(dialog).getByRole("button", { name: "Close" }));
    }
  });
});

describe("FamilyFlow: props and throws", () => {
  it("unknown kind throws", () => {
    expect(() => render(<FamilyFlow kind="rnn" data={familyData("bert", TOKENS)} />)).toThrow(/FamilyFlow: unknown kind "rnn"/);
  });

  it("data for another kind throws", () => {
    expect(() => render(<FamilyFlow kind="gpt" data={familyData("bert", TOKENS)} />)).toThrow(/data is for "bert", kind is "gpt"/);
  });

  it("missing data throws", () => {
    expect(() => render(<FamilyFlow kind="t5" />)).toThrow(/FamilyFlow: data is for "undefined", kind is "t5"/);
  });

  it("label prop names the group; default names the kind", () => {
    const { unmount } = view("t5", { label: "Custom label" });
    expect(screen.getByRole("group", { name: "Custom label" })).toBeInTheDocument();
    unmount();
    view("t5");
    expect(screen.getByRole("group", { name: "T5 toy forward pass" })).toBeInTheDocument();
  });
});

describe("FamilyFlow: source guards", () => {
  it("no colour literals in the component or its stylesheet", () => {
    const hex = /#[0-9a-fA-F]{3,8}\b/;
    const fn = /\b(?:rgba?|hsla?|oklch|oklab|lch|lab|hwb|color)\(/i;
    for (const src of [SRC, CSS]) {
      expect(src).not.toMatch(hex);
      expect(src).not.toMatch(fn);
    }
  });
});
