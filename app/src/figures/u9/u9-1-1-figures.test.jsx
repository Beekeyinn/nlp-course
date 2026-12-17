// 9.1.1 figures through their real components: Intuition (four risk selects, TallyList, live line) and See (six-stage Flow, then the panels and SeeIt).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u9/text/u9-1-1.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u9-1-1.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import Intuition911 from "./u9-1-1-intuition.jsx";
import See911 from "./u9-1-1-see.jsx";

const { values } = bind(subject);

const live = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const pick = (id) => screen.getAllByRole("combobox").find((s) => s.labels[0].textContent.startsWith(`${id}. `));
const words = () => [...document.querySelectorAll(".tally-word")].map((el) => el.textContent);
const tally = (cls) => document.querySelector(`.tally-${cls}`).textContent;

describe("Intuition: four cards with a risk select each", () => {
  it("is one labelled group of four selects, each named by its card, and no image", () => {
    const { container } = render(<Intuition911 values={values} />);
    expect(screen.getByRole("group", { name: "Name the main risk of four cases and compare with the key" })).toBeInTheDocument();
    expect(screen.getAllByRole("combobox")).toHaveLength(4);
    expect(pick("a")).toHaveAccessibleName("a. A chatbot cites a law with a non-existent section number.");
    expect(container.querySelector('[role="img"]')).toBeNull();
  });

  it("each select offers a blank choice and the four risks in code order", () => {
    render(<Intuition911 values={values} />);
    const opts = within(pick("a")).getAllByRole("option").map((o) => o.textContent);
    expect(opts).toEqual(["Choose the main risk", "Bias", "Data leakage", "Hallucination", "Misinformation"]);
  });

  it("starts with no pick: every card says No pick, 0 of 4, and prints the illustrative mark", () => {
    render(<Intuition911 values={values} />);
    expect(words()).toEqual(["No pick", "No pick", "No pick", "No pick"]);
    expect(tally("hit")).toBe("0");
    expect(tally("total")).toBe("4");
    expect(tally("ratio")).toBe("0");
    expect(screen.getByText("The four cases are illustrative.")).toBeInTheDocument();
    expect(live()[0]).toBe("0 of 4 cards match; 0 of 4 picked.");
  });

  it("a right pick is a Match and a wrong pick is a Miss, with the count and share following", async () => {
    const user = userEvent.setup();
    render(<Intuition911 values={values} />);
    await user.selectOptions(pick("a"), "Hallucination");
    expect(words()[0]).toBe("Match");
    expect(tally("hit")).toBe("1");
    expect(tally("ratio")).toBe("0.25");
    await user.selectOptions(pick("c"), "Data leakage");
    expect(words()).toEqual(["Match", "No pick", "Miss", "No pick"]);
    expect(tally("hit")).toBe("1");
    expect(live()[0]).toBe("Card c: Data leakage, miss. 1 of 4 cards match; 2 of 4 picked.");
  });

  it("the key picks reach 4 of 4 and the share 1", async () => {
    const user = userEvent.setup();
    render(<Intuition911 values={values} />);
    await user.selectOptions(pick("a"), "Hallucination");
    await user.selectOptions(pick("b"), "Bias");
    await user.selectOptions(pick("c"), "Misinformation");
    await user.selectOptions(pick("d"), "Data leakage");
    expect(words()).toEqual(["Match", "Match", "Match", "Match"]);
    expect(tally("hit")).toBe("4");
    expect(tally("ratio")).toBe("1");
  });

  it("clearing a pick takes the match back and speaks it", async () => {
    const user = userEvent.setup();
    render(<Intuition911 values={values} />);
    await user.selectOptions(pick("b"), "Bias");
    expect(tally("hit")).toBe("1");
    await user.selectOptions(pick("b"), "");
    expect(tally("hit")).toBe("0");
    expect(words()[1]).toBe("No pick");
    expect(live()[0]).toBe("Card b: pick cleared. 0 of 4 cards match; 0 of 4 picked.");
  });

  it("the tally never shows the key itself", async () => {
    const user = userEvent.setup();
    render(<Intuition911 values={values} />);
    await user.selectOptions(pick("a"), "Bias");
    expect(document.querySelector(".tally").textContent).not.toMatch(/Hallucination/);
  });
});

describe("See figure: six stages, one current box, the step's values in a dialog", () => {
  const LABELS = ["Draft", "Review", "Bias and data", "Disclosure", "Decide", "Owner"];
  const FLOW_NAME = "Review of an AI-written summary, six stages";
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
  const shown = () => [...document.querySelectorAll(".u911-panel")].filter((p) => p.getAttribute("aria-hidden") !== "true");

  it("draws six stages in order under the flow's accessible name", () => {
    render(<See911 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: FLOW_NAME })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
  });

  it("at each step the matching box is current", () => {
    const { rerender } = render(<See911 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See911 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([LABELS[step]]);
    }
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See911 step={0} values={values} animate={false} />);
    expect(subs()[1]).toBe("check each fact");
    rerender(<See911 step={5} values={values} animate={false} />);
    expect(subs()).toEqual(["3 citations", "0 of 3 found", "0 flags, 0 private", "AI use stated: yes", "3 open issues", "the author"]);
  });

  it("each box's dialog shows its own values", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See911 step={5} values={values} animate={false} />);
    const want = {
      Draft: ["Citations in the draft: 3"],
      Review: ["Citations found: 0 of 3", "Missing: 3 − 0 = 3"],
      "Bias and data": ["Bias flags: 0", "Private data items: 0"],
      Disclosure: ["AI use stated: yes", "Disclosure issues: 0"],
      Decide: ["3 + 0 + 0 + 0 = 3", "Decision: sent back, not published"],
      Owner: ["Accountable: the author"],
    };
    for (const [name, parts] of Object.entries(want)) {
      await user.click(screen.getByRole("button", { name: (n) => n.startsWith(`${name} `) }));
      const dialog = screen.getByRole("dialog", { name });
      for (const part of parts) expect(dialog.textContent, `${name}: ${part}`).toContain(part);
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).toBeNull();
    }
  });

  it("one panel is exposed at every step and all three stay in the DOM, so the height never changes", () => {
    const { rerender } = render(<See911 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See911 step={step} values={values} animate={false} />);
      expect(document.querySelectorAll(".u911-panel"), `step ${step}`).toHaveLength(3);
      expect(shown(), `step ${step}`).toHaveLength(1);
    }
  });

  it("the citations are Not checked at the draft, then Not found after the review, with 0 of 3 found", () => {
    const { rerender } = render(<See911 step={0} values={values} animate={false} />);
    const panelWords = () => [...shown()[0].querySelectorAll(".tally-word")].map((el) => el.textContent);
    expect(panelWords()).toEqual(["Not checked", "Not checked", "Not checked"]);
    rerender(<See911 step={1} values={values} animate={false} />);
    expect(panelWords()).toEqual(["Not found", "Not found", "Not found"]);
    expect(shown()[0].querySelector(".tally-hit").textContent).toBe("0");
    expect(shown()[0].querySelector(".tally-total").textContent).toBe("3");
    expect(shown()[0].querySelector(".tally-ratio").textContent).toBe("0");
  });

  it("the case tally reveals its rows stage by stage", () => {
    const { rerender } = render(<See911 step={2} values={values} animate={false} />);
    const rows = () => [...document.querySelectorAll(".u9r-row")].filter((r) => !r.hasAttribute("data-wait")).map((r) => r.querySelector(".u9r-id").textContent);
    expect(rows()).toEqual(["Bias flags", "Private data items"]);
    rerender(<See911 step={3} values={values} animate={false} />);
    expect(rows()).toEqual(["Bias flags", "Private data items", "AI use stated"]);
    rerender(<See911 step={4} values={values} animate={false} />);
    expect(rows()).toEqual(["Bias flags", "Private data items", "AI use stated", "Open issues", "Decision"]);
    rerender(<See911 step={5} values={values} animate={false} />);
    expect(rows()).toHaveLength(6);
    const text = shown()[0].textContent;
    expect(text).toContain("3 + 0 + 0 + 0 = 3");
    expect(text).toContain("sent back, not published");
  });

  it("SeeIt walks six captions filled with numbers, and the step counter follows", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See911} values={values} label="Ethical issues: step by step" />);
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toBe("An AI tool drafts a summary of a paper with 3 citations.");
    expect(captions[1]).toBe("A person checks each citation: 0 of 3 exist, so 3 are missing.");
    expect(captions[4]).toBe("The open issues add up to 3, so the draft is sent back, not published.");
  });

  it("Play is idle on load: Play is offered and the step stays at the first", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See911} values={values} label="Ethical issues: idle on load" />);
    expect(screen.getByText("Step 1 of 6")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("numberProblems is clean at every step, with plain control names", () => {
    const { container, rerender } = render(<See911 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See911 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });

  it("prints the illustrative mark", () => {
    render(<See911 step={0} values={values} animate={false} />);
    expect(screen.getByText("The case is illustrative.")).toBeInTheDocument();
  });
});

describe("Figure text: no leaked placeholders, source words or exam words", () => {
  it("the Intuition and See figures print none", () => {
    const intuition = render(<Intuition911 values={values} />);
    expect(numberProblems(intuition.container)).toEqual([]);
    expect(plainText(intuition.container)).not.toMatch(SLIDE_REF);
    expect(plainText(intuition.container)).not.toMatch(EXAM_REF);
    expect(plainText(intuition.container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
    intuition.unmount();
    const see = render(<See911 step={5} values={values} animate={false} />);
    expect(plainText(see.container)).not.toMatch(SLIDE_REF);
    expect(plainText(see.container)).not.toMatch(EXAM_REF);
    expect(plainText(see.container)).not.toMatch(/\{\{|\}\}|NaN|undefined/);
  });
});
