// RLHF See-it figure (5.3.2): step table, sr-only edge list, clamping, bound numbers, malformed data.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { klObjective, preferenceLoss, preferenceProb } from "../../../../js/core/foundation.js";
import { BLANK_TEXT, badNames, numberProblems, plainText } from "../../test/figure-numbers.js";
import RlhfFlow, { RLHF_STEPS } from "./rlhf-flow.jsx";

const src = readFileSync(join(__dirname, "rlhf-flow.jsx"), "utf8");

// Worked case: rewards 2 vs 0.5, beta 0.1, kl 3. Built from js/core, never typed.
const worked = (ra = 2, rb = 0.5, beta = 0.1, kl = 3) => ({
  prompt: "Why is the sky blue?",
  answers: [
    { text: "Shorter blue light scatters more.", reward: ra },
    { text: "The sky reflects the sea.", reward: rb },
  ],
  gap: ra - rb,
  pPrefer: preferenceProb(ra, rb),
  loss: preferenceLoss(ra, rb),
  beta,
  kl,
  objective: klObjective({ reward: ra, beta, kl }),
});

const boxes = () => [...document.querySelectorAll(".flow-box")];
const labelOf = (el) => el.querySelector(".flow-label").textContent;
const current = () =>
  boxes()
    .filter((b) => b.getAttribute("aria-current") === "step")
    .map(labelOf)
    .sort();
const bodyOf = (label) => boxes().find((b) => labelOf(b) === label)?.textContent ?? "";
const activePackets = () =>
  [...document.querySelectorAll(".flow-packet[data-active]")].map((el) => el.textContent).sort();
const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
const movingDots = () => document.querySelectorAll(".flow-dot-move").length;
const dots = () => document.querySelectorAll(".flow-dot").length;
const edgeWords = () =>
  within(screen.getByRole("list", { name: "Data flow" }))
    .getAllByRole("listitem")
    .map((li) => li.textContent);

// Stage ids from the designer's table, mapped to the box labels the DOM shows.
const NAME = {
  policy: "Supervised policy",
  ref: "Reference copy",
  "ans-a": "Sampled answer A",
  "ans-b": "Sampled answer B",
  pick: "Human pick",
  reward: "Reward model",
  loss: "Preference loss",
  update: "Policy update",
};
const sorted = (a) => [...a].sort();

// Per step: lit boxes, lit edge packets (edge = packet label, DOM exposes no edge id), lit edge count.
const TABLE = [
  { step: 0, boxes: ["policy", "ref"], packets: ["frozen copy"], edges: 1 },
  { step: 1, boxes: ["ans-a", "ans-b"], packets: ["sample 1", "sample 2"], edges: 2 },
  { step: 2, boxes: ["pick"], packets: ["A: chosen", "B: rejected"], edges: 2 },
  { step: 3, boxes: ["reward"], packets: ["pair A, B"], edges: 1 },
  { step: 4, boxes: ["loss"], packets: ["gap: 1.5000"], edges: 1 },
  { step: 5, boxes: ["update", "ref"], packets: ["reward r: 2", "KL: 3", "update: objective 1.7000"], edges: 3 },
];

const EDGE_WORDS = [
  "Supervised policy to Reference copy: frozen copy",
  "Supervised policy to Sampled answer A: sample 1",
  "Supervised policy to Sampled answer B: sample 2",
  "Sampled answer A to Human pick: A: chosen",
  "Sampled answer B to Human pick: B: rejected",
  "Human pick to Reward model: pair A, B",
  "Reward model to Preference loss: gap: 1.5000",
  "Preference loss to Policy update: reward r: 2",
  "Reference copy skips to Policy update: KL: 3",
  "from Policy update back to Supervised policy: update: objective 1.7000",
];

describe("RLHF figure: step table", () => {
  it("has six steps", () => {
    expect(RLHF_STEPS).toBe(6);
  });

  for (const row of TABLE) {
    it(`step ${row.step}: lit boxes, lit packets and lit edge count match the table`, () => {
      render(<RlhfFlow step={row.step} data={worked()} animate={false} />);
      expect(current()).toEqual(sorted(row.boxes.map((id) => NAME[id])));
      expect(activePackets()).toEqual(sorted(row.packets));
      expect(activeEdges()).toBe(row.edges);
    });
  }

  it("steps differ: six steps give six distinct lit sets", () => {
    const seen = TABLE.map((row) => {
      const { unmount } = render(<RlhfFlow step={row.step} data={worked()} animate={false} />);
      const out = current().join("|");
      unmount();
      return out;
    });
    expect(new Set(seen).size).toBe(TABLE.length);
  });

  it("the sr-only edge list names all ten arrows, the loop and the skip included", () => {
    render(<RlhfFlow step={0} data={worked()} animate={false} />);
    expect(edgeWords()).toEqual(EDGE_WORDS);
    expect(edgeWords().some((t) => t.includes("back to Supervised policy"))).toBe(true);
    expect(edgeWords().some((t) => t.includes("skips to Policy update"))).toBe(true);
  });

  it("one dot per lit edge, and none moves when animate is off", () => {
    for (const row of TABLE) {
      const { container, unmount } = render(<RlhfFlow step={row.step} data={worked()} animate={false} />);
      expect(dots(), `step ${row.step}`).toBe(row.edges);
      expect(movingDots(), `step ${row.step}`).toBe(0);
      unmount();
    }
    // Forward step with animate on: a dot does move (sanity check that the flag is what stops it).
    const { rerender } = render(<RlhfFlow step={0} data={worked()} animate />);
    rerender(<RlhfFlow step={1} data={worked()} animate />);
    expect(movingDots()).toBeGreaterThan(0);
  });
});

describe("RLHF figure: step clamping", () => {
  const lit = (step) => {
    const { unmount } = render(<RlhfFlow step={step} data={worked()} animate={false} />);
    const out = { boxes: current(), packets: activePackets() };
    unmount();
    return out;
  };

  it("step -1 lights the same as step 0", () => {
    expect(lit(-1)).toEqual(lit(0));
  });

  it("step 9 lights the same as step 5", () => {
    expect(lit(9)).toEqual(lit(5));
  });

  it("step 5 is the last stage, not a blank", () => {
    expect(lit(5).boxes).toEqual(sorted(["Policy update", "Reference copy"]));
  });
});

describe("RLHF figure: bound numbers at the right step", () => {
  it("gap and reward scores appear in the reward box from step 3, not before", () => {
    const { rerender } = render(<RlhfFlow step={2} data={worked()} animate={false} />);
    expect(bodyOf("Reward model")).not.toMatch(/gap A − B/);
    rerender(<RlhfFlow step={3} data={worked()} animate={false} />);
    expect(bodyOf("Reward model")).toContain("A: 2");
    expect(bodyOf("Reward model")).toContain("B: 0.5000");
    expect(bodyOf("Reward model")).toContain("gap A − B: 1.5000");
  });

  it("answer texts sit in their own boxes: answers[0] in A, answers[1] in B", () => {
    render(<RlhfFlow step={1} data={worked()} animate={false} />);
    expect(bodyOf("Sampled answer A")).toContain("Shorter blue light scatters more.");
    expect(bodyOf("Sampled answer B")).toContain("The sky reflects the sea.");
  });

  it("P = 0.8176 and loss 0.2014 appear in the preference box from step 4, not before", () => {
    const { rerender } = render(<RlhfFlow step={3} data={worked()} animate={false} />);
    expect(bodyOf("Preference loss")).not.toMatch(/0\.8176/);
    rerender(<RlhfFlow step={4} data={worked()} animate={false} />);
    expect(bodyOf("Preference loss")).toContain("P(A over B): 0.8176");
    expect(bodyOf("Preference loss")).toContain("loss: 0.2014");
  });

  it("objective 1.7000 and the KL term appear in the update box at step 5, not before", () => {
    const { rerender } = render(<RlhfFlow step={4} data={worked()} animate={false} />);
    expect(bodyOf("Policy update")).not.toMatch(/objective/);
    rerender(<RlhfFlow step={5} data={worked()} animate={false} />);
    expect(bodyOf("Policy update")).toContain("reward r: 2");
    expect(bodyOf("Policy update")).toContain("β × KL: 0.1000 × 3");
    expect(bodyOf("Policy update")).toContain("objective: 1.7000");
  });

  it("the preference dialog shows the worked probability and loss as maths text", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<RlhfFlow step={4} data={worked()} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Preference loss/ }));
    const dialog = screen.getByRole("dialog", { name: "Preference loss" });
    expect(dialog.textContent).toContain("σ(1.5000) = 0.8176");
    expect(dialog.textContent).toContain("−ln 0.8176 = 0.2014");
    await user.keyboard("{Escape}");
  });

  // Every box with maths opens a dialog; each prints its bound lines (reward gap, policy-update beta, human pick A and B).
  it("all 8 boxes open a dialog that prints its bound values", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const DIALOGS = {
      "Supervised policy": ["Prompt: Why is the sky blue?", "Both answers below are sampled from this policy."],
      "Sampled answer A": ["Answer A: Shorter blue light scatters more."],
      "Sampled answer B": ["Answer B: The sky reflects the sea."],
      "Human pick": ["Chosen: answer A, Shorter blue light scatters more.", "Rejected: answer B, The sky reflects the sea."],
      "Reward model": ["Score of answer A: 2", "Score of answer B: 0.5000", "= 2 − 0.5000 = 1.5000"],
      "Preference loss": ["σ(1.5000) = 0.8176", "−ln 0.8176 = 0.2014"],
      "Policy update": ["Reward of answer A from the reward model: r = 2", "KL from the reference copy: 3, weight β = 0.1000", "= 2 − 0.1000 × 3 = 1.7000"],
      "Reference copy": ["Copy of the supervised policy, kept fixed.", "The update measures KL = 3 against this copy."],
    };
    render(<RlhfFlow step={5} data={worked()} animate={false} />);
    for (const [label, lines] of Object.entries(DIALOGS)) {
      await user.click(screen.getByRole("button", { name: new RegExp(label) }));
      const dialog = screen.getByRole("dialog", { name: label });
      for (const line of lines) expect(dialog.textContent, `${label}: ${line}`).toContain(line);
      await user.keyboard("{Escape}");
    }
  });

  it("mutating reward A changes the shown gap, probability, loss and objective", () => {
    const { rerender } = render(<RlhfFlow step={5} data={worked()} animate={false} />);
    const before = plainText(document.body);
    rerender(<RlhfFlow step={5} data={worked(3, 0.5, 0.1, 3)} animate={false} />);
    expect(bodyOf("Reward model")).toContain("gap A − B: 2.5000");
    expect(bodyOf("Preference loss")).toContain("P(A over B): 0.9241");
    expect(bodyOf("Preference loss")).toContain("loss: 0.0789");
    expect(bodyOf("Policy update")).toContain("objective: 2.7000");
    expect(plainText(document.body)).not.toBe(before);
    expect(plainText(document.body)).not.toContain("gap A − B: 1.5000");
  });

  it("the packet labels follow the data too", () => {
    const { rerender } = render(<RlhfFlow step={4} data={worked()} animate={false} />);
    expect(activePackets()).toEqual(["gap: 1.5000"]);
    rerender(<RlhfFlow step={4} data={worked(3, 0.5, 0.1, 3)} animate={false} />);
    expect(activePackets()).toEqual(["gap: 2.5000"]);
  });
});

describe("RLHF figure: printed text is clean at every step", () => {
  for (let s = 0; s < RLHF_STEPS; s += 1) {
    it(`step ${s}: no NaN, undefined or {{ in text; numberProblems clean; names plain`, () => {
      const { container, unmount } = render(<RlhfFlow step={s} data={worked()} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${s}`).toEqual([]);
      unmount();
    });
  }

  it("the reference copy and skip edge print the bound KL", () => {
    render(<RlhfFlow step={5} data={worked()} animate={false} />);
    expect(edgeWords()).toContain("Reference copy skips to Policy update: KL: 3");
  });

  it("whole numbers print plain, others at 4 dp, in boxes and the In/Out strip", () => {
    render(<RlhfFlow step={5} data={worked()} animate={false} />);
    expect(bodyOf("Policy update")).toContain("reward r: 2");
    expect(bodyOf("Policy update")).not.toContain("2.0000");
    expect(bodyOf("Policy update")).toContain("β × KL: 0.1000 × 3");
    const strip = screen.getByRole("group", { name: "RLHF: data at this step" }).textContent;
    expect(strip).toContain("reward r = 2");
    expect(strip).toContain("KL = 3");
    expect(strip).toContain("β = 0.1000");
    expect(strip).not.toMatch(/= (2|3)\.0000/);
  });
});

describe("RLHF figure: animate off still renders every step", () => {
  it("each step lights the same boxes with animate off as with it on", () => {
    for (const row of TABLE) {
      const off = render(<RlhfFlow step={row.step} data={worked()} animate={false} />);
      const offBoxes = current();
      off.unmount();
      const on = render(<RlhfFlow step={row.step} data={worked()} animate />);
      expect(offBoxes, `step ${row.step}`).toEqual(current());
      on.unmount();
    }
  });
});

describe("RLHF figure: malformed data throws", () => {
  it("missing data throws", () => {
    expect(() => render(<RlhfFlow data={undefined} />)).toThrow(/RlhfFlow: data.answers needs two answers/);
  });

  it("one answer throws", () => {
    const d = worked();
    expect(() => render(<RlhfFlow data={{ ...d, answers: [d.answers[0]] }} />)).toThrow(/RlhfFlow: data.answers needs two answers/);
  });

  it("no answers array throws", () => {
    expect(() => render(<RlhfFlow data={{ prompt: "x" }} />)).toThrow(/RlhfFlow: data.answers needs two answers/);
  });
});

// Bad data throws (like fill.js): no em dash for a missing number, no "undefined" for missing text.
describe("RLHF figure: bad data throws", () => {
  it("missing kl throws, not an em dash in the update box", () => {
    const { kl: _kl, ...rest } = worked();
    expect(() => render(<RlhfFlow step={5} data={rest} animate={false} />)).toThrow();
  });

  it("missing answer text throws, not the word undefined in the text", () => {
    const d = worked();
    const bad = { ...d, answers: [{ reward: 2 }, d.answers[1]] };
    expect(() => render(<RlhfFlow step={1} data={bad} animate={false} />)).toThrow();
  });
});

describe("RLHF figure: source", () => {
  it("has no colour literals (hex, rgb, hsl)", () => {
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(src).not.toMatch(/\brgba?\(|\bhsla?\(/);
  });
});
