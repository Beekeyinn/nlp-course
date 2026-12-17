// 9.3.3 figures through their real components: Intuition (two helpful-count sliders, ValueBars, live line) and See (six-stage Flow, rows, bars).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u9/text/u9-3-3.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u9-3-3.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import Intuition933 from "./u9-3-3-intuition.jsx";
import See933 from "./u9-3-3-see.jsx";

const { values } = bind(subject);

const live = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const box = (name) => screen.getByRole("spinbutton", { name: `${name} as a number` });
const bars = () => [...document.querySelectorAll(".vbars-visual .vbars-row")].map((r) => [r.querySelector(".vbars-label").textContent, r.querySelector(".vbars-val").textContent]);

describe("Intuition: two helpful-count sliders feeding four bars", () => {
  it("is one labelled group with two sliders and the illustrative mark", () => {
    render(<Intuition933 values={values} />);
    expect(screen.getByRole("group", { name: "Helpful rate per task type, the overall rate and the mean of the two rates" })).toBeInTheDocument();
    expect(screen.getAllByRole("slider")).toHaveLength(2);
    expect(box("Helpful routine answers")).toHaveValue(82);
    expect(box("Helpful sensitive answers")).toHaveValue(2);
    expect(screen.getByText("The task types and the counts are illustrative.")).toBeInTheDocument();
  });

  it("starts on the worked numbers: 0.8632, 0.4, overall 0.84, mean 0.6316", () => {
    render(<Intuition933 values={values} />);
    expect(bars()).toEqual([
      ["Routine rate", "0.8632"],
      ["Sensitive rate", "0.4"],
      ["Overall rate, counts pooled" + "overall", "0.84"],
      ["Mean of the two rates", "0.6316"],
    ]);
    expect(live()[0]).toContain("Overall rate 0.84. Mean of the two rates 0.6316.");
  });

  it("typing a sensitive count moves the sensitive rate a lot and the overall rate a little", async () => {
    const user = userEvent.setup();
    render(<Intuition933 values={values} />);
    const b = box("Helpful sensitive answers");
    await user.clear(b);
    await user.type(b, "0");
    expect(bars()[1]).toEqual(["Sensitive rate", "0"]);
    expect(bars()[2][1]).toBe("0.82");
    expect(live()[0]).toContain("Sensitive: 0 of 5 helpful, rate 0");
  });

  it("bad typed text is refused and the counts stay", async () => {
    const user = userEvent.setup();
    render(<Intuition933 values={values} />);
    const b = box("Helpful sensitive answers");
    await user.clear(b);
    await user.type(b, "9");
    expect(bars()[1][1]).toBe("0.4");
  });

  it("has no unnamed, blank or NaN text and no source wording", () => {
    const { container } = render(<Intuition933 values={values} />);
    expect(numberProblems(container)).toEqual([]);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
    expect(badNames(container)).toEqual([]);
    expect(container.textContent).not.toMatch(SLIDE_REF);
    expect(container.textContent).not.toMatch(EXAM_REF);
    expect(PLAIN_NAME).toBeDefined();
  });
});

describe("See figure: six stages, one current box, the step's values in a dialog", () => {
  const LABELS = ["Rated", "Split", "Count", "Rate", "Pool", "Report"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
  const rows = () => [...document.querySelectorAll(".u9r-row")];

  it("draws six stages in order under the flow's accessible name", () => {
    render(<See933 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Rating an assistant by task type, six stages" })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
  });

  it("at each step the matching box is current", () => {
    const { rerender } = render(<See933 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See933 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([LABELS[step]]);
    }
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See933 step={0} values={values} animate={false} />);
    expect(subs()[1]).toBe("sort by task type");
    rerender(<See933 step={5} values={values} animate={false} />);
    expect(subs()).toEqual(["100 answers", "95 and 5", "82 and 2", "0.8632 and 0.4", "0.84", "0.84 and 0.4"]);
  });

  it("each box's dialog shows its own values", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See933 step={5} values={values} animate={false} />);
    const want = {
      Rated: ["Rated answers: 100"],
      Split: ["routine: 95", "sensitive: 5", "95 + 5 = 100"],
      Count: ["routine: 82 helpful", "82 + 2 = 84"],
      Rate: ["routine: 82 / 95 = 0.8632", "sensitive: 2 / 5 = 0.4"],
      Pool: ["84 / 100 = 0.84"],
      Report: ["Overall: 0.84", "sensitive: 0.4"],
    };
    for (const [name, parts] of Object.entries(want)) {
      await user.click(screen.getByRole("button", { name: (n) => n.startsWith(`${name} `) }));
      const dialog = screen.getByRole("dialog", { name });
      for (const part of parts) expect(dialog.textContent, `${name}: ${part}`).toContain(part);
      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog")).toBeNull();
    }
  });

  it("every row and the bars stay in the DOM at every step, so the height never changes", () => {
    const { rerender } = render(<See933 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See933 step={step} values={values} animate={false} />);
      expect(rows(), `step ${step}`).toHaveLength(6);
      expect(rows().filter((r) => r.getAttribute("aria-hidden") !== "true"), `step ${step}`).toHaveLength(step + 1);
      expect(document.querySelector(".u933-bars").getAttribute("aria-hidden") === "true", `step ${step}`).toBe(step < 5);
    }
  });

  it("the rows print the worked sums and the bars the three rates", () => {
    render(<See933 step={5} values={values} animate={false} />);
    expect(rows().map((r) => r.textContent)).toEqual([
      "Rated100 answers",
      "By type95 routine, 5 sensitive",
      "Helpful82 routine, 2 sensitive",
      "Rates0.8632 routine, 0.4 sensitive",
      "Pooled84 / 100 = 0.84",
      "Reportoverall 0.84; sensitive 0.4",
    ]);
    expect(bars().map((b) => b[1])).toEqual(["0.8632", "0.4", "0.84"]);
  });

  it("has no blank or NaN text and no source wording", () => {
    const { container } = render(<See933 step={5} values={values} animate={false} />);
    expect(numberProblems(container)).toEqual([]);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
    expect(container.textContent).not.toMatch(SLIDE_REF);
  });
});

describe("through SeeIt: Next walks the six captions", () => {
  it("fills every caption with numbers, and Play is idle on load", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See933} values={values} label="Assistants: step by step" />);
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toBe("Collect the rated answers: 100 in all.");
    expect(captions[4]).toBe("Pool the counts: 84 / 100 = 0.84, so most of the weight is routine.");
    expect(captions[5]).toBe("Report both: overall 0.84, and 0.4 for the sensitive type on its own.");
  });
});

pointerAnnounceSuite(() => render(<Intuition933 values={values} />));
emptyDraftSuite(() => render(<Intuition933 values={values} />));
