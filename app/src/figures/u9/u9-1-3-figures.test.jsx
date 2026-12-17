// 9.1.3 figures through their real components: Intuition (two checkboxes, records table, epsilon slider, density plot, live lines) and See (eight-stage Flow, then the panels and SeeIt).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u9/text/u9-1-3.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u9-1-3.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import Intuition913, { Noise } from "./u9-1-3-intuition.jsx";
import See913 from "./u9-1-3-see.jsx";

const { values } = bind(subject);
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const ageBox = () => screen.getByRole("checkbox", { name: /Widen the age band/ });
const postBox = () => screen.getByRole("checkbox", { name: /Cut the postcode/ });
const sizes = () => [...document.querySelectorAll(".u913 tbody tr")].map((tr) => tr.querySelector("td:last-child").textContent);
const out = () => document.querySelector(".u913-out").textContent;
const epsBox = () => screen.getByRole("spinbutton", { name: "Privacy budget as a number" });
const names = () => [...document.querySelectorAll(".cplot-name")].map((el) => el.textContent);

describe("Intuition: widen the columns", () => {
  it("is a stack of two labelled groups with two checkboxes, one slider, one box and no image", () => {
    const { container } = render(<Intuition913 values={values} />);
    expect(screen.getByRole("group", { name: "Group the six records by age band and postcode" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Noise added to a count query for a chosen privacy budget" })).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
    expect(screen.getAllByRole("slider")).toHaveLength(1);
    expect(screen.getAllByRole("spinbutton")).toHaveLength(1);
  });

  it("starts as given: groups 3, 2, 1, k 1, and only the lone record is called smallest", () => {
    render(<Intuition913 values={values} />);
    expect(ageBox()).not.toBeChecked();
    expect(postBox()).not.toBeChecked();
    expect(sizes()).toEqual(["3", "3", "3", "2", "2", "1, smallest"]);
    expect(out()).toBe("Groups: 3, 2, 1. k = 1.");
    expect(document.body.textContent).toContain("The six records are illustrative, not real people.");
  });

  it("one column alone leaves k 1; both give groups 3, 3, k 3", async () => {
    const user = userEvent.setup();
    render(<Intuition913 values={values} />);
    await user.click(ageBox());
    expect(out()).toBe("Groups: 3, 2, 1. k = 1.");
    await user.click(ageBox());
    await user.click(postBox());
    expect(out()).toBe("Groups: 3, 2, 1. k = 1.");
    await user.click(ageBox());
    expect(out()).toBe("Groups: 3, 3. k = 3; all groups equal.");
  });

  it("the postcode column shows 44xxx and no digit is changed", async () => {
    const user = userEvent.setup();
    render(<Intuition913 values={values} />);
    await user.click(postBox());
    const posts = [...document.querySelectorAll(".u913 tbody tr")].map((tr) => tr.querySelectorAll("td")[1].textContent);
    expect(posts).toEqual(Array(6).fill("44xxx"));
  });

  it("tie: when every group is equal no row says smallest and each says equal", async () => {
    const user = userEvent.setup();
    render(<Intuition913 values={values} />);
    await user.click(ageBox());
    await user.click(postBox());
    expect(sizes()).toEqual(Array(6).fill("3, equal"));
    expect(document.body.textContent).not.toMatch(/smallest\b.*smallest\b/s);
    expect(sizes().some((s) => s.includes("smallest"))).toBe(false);
  });

  it("the live regions speak the start state once each, then the change", async () => {
    const user = userEvent.setup();
    render(<Intuition913 values={values} />);
    expect(lives()).toEqual(["Age bands as given, postcodes as given: groups 3, 2, 1, k = 1.", "ε = 0.5: scale 2, peak density 0.25."]);
    await user.click(ageBox());
    await user.click(postBox());
    expect(lives()[0]).toBe("Age bands widened to 40-59, postcodes cut to 44xxx: groups 3, 3, k = 3.");
  });

  it("the epsilon box moves the scale, the peak and the plot; epsilon 1 draws one curve", async () => {
    const user = userEvent.setup();
    render(<Intuition913 values={values} />);
    expect(epsBox()).toHaveValue(0.5);
    expect(document.querySelector(".u913-out code").textContent).toBe("1 / 0.5 = 2");
    expect(names()).toEqual(["ε = 0.5", "ε = 1"]);
    expect(screen.getByRole("group", { name: /against ε = 1 as a dashed line/ })).toBeInTheDocument();
    await user.clear(epsBox());
    await user.type(epsBox(), "0.25");
    expect(document.querySelector(".u913-out code").textContent).toBe("1 / 0.25 = 4");
    expect(lives()[1]).toBe("ε = 0.25: scale 4, peak density 0.125.");
    await user.clear(epsBox());
    await user.type(epsBox(), "1");
    expect(names()).toEqual(["ε = 1"]);
    expect(screen.queryByRole("group", { name: /dashed/ })).toBeNull();
    expect(screen.getByRole("group", { name: /which is ε = 1/ })).toBeInTheDocument();
  });

  it("the plot prints its peak mark and the axis names", () => {
    render(<Intuition913 values={values} />);
    expect(document.querySelector(".cplot-mark text").textContent).toBe("peak 0.25");
    expect(screen.getByRole("group", { name: /Density of the Laplace noise/ })).toBeInTheDocument();
    expect(document.body.textContent).toContain("The count query and the ε values are illustrative.");
  });

  it("prints only real numbers, plain control names and no slide, exam or blank text", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition913 values={values} />);
    const check = (where) => {
      expect(numberProblems(container), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      expect(plainText(container), where).not.toMatch(SLIDE_REF);
      expect(plainText(container), where).not.toMatch(EXAM_REF);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    await user.click(ageBox());
    await user.click(postBox());
    check("tied");
  });
});

// The first live region of Intuition913 belongs to the checkboxes, so the range contract runs on the slider part alone.
pointerAnnounceSuite(() => render(<Noise values={values} />));
emptyDraftSuite(() => render(<Intuition913 values={values} />));

describe("See figure: eight stages", () => {
  const STAGES = ["Records", "Columns", "Group", "Find k", "Widen", "Group again", "Find k again", "Noise"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
  const panelOn = () => [...document.querySelectorAll(".u913-panel")].findIndex((p) => p.hasAttribute("data-on"));

  it("draws the eight stages in order under the flow's accessible name", () => {
    render(<See913 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: /Privacy of six records and a count query/ })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
  });

  it("each step marks its own box current", () => {
    const { rerender } = render(<See913 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See913 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([STAGES[step]]);
    }
  });

  it("each box shows its live result once reached", () => {
    render(<See913 step={7} values={values} animate={false} />);
    expect(subs()).toEqual(["6 records", "3 bands, 2 postcodes", "sizes 3, 2, 1", "k = 1", "40-59, 44xxx", "sizes 3, 3", "k = 3", "scale 2, 1"]);
  });

  it("the panels switch with the step", () => {
    const { rerender } = render(<See913 step={0} values={values} animate={false} />);
    for (const [step, panel] of [[0, 0], [1, 0], [2, 1], [3, 1], [4, 2], [5, 3], [6, 3], [7, 4]]) {
      rerender(<See913 step={step} values={values} animate={false} />);
      expect(panelOn(), `step ${step}`).toBe(panel);
    }
  });

  it("tie: the widened tables never call a row smallest; the unwidened one calls only R6", () => {
    render(<See913 step={6} values={values} animate={false} />);
    const text = (i) => document.querySelectorAll(".u913-panel")[i].textContent;
    expect(text(1)).toContain("1, smallest");
    expect(text(3)).not.toContain("smallest");
    expect(text(3)).toContain("3, equal");
    expect(text(2)).toContain("44xxx");
  });

  it("the Noise dialog shows the live scales and no rule", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See913 step={7} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^Noise\b/ }));
    const dialog = screen.getByRole("dialog", { name: "Noise" });
    expect(dialog.textContent).toContain("ε = 0.5: 1 / 0.5 = 2");
    expect(dialog.textContent).toContain("ε = 1: 1 / 1 = 1");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("SeeIt walks eight filled captions and Play is idle on load", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See913} values={values} label="Privacy: step by step" />);
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    const captions = [];
    for (let i = 0; i < 8; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 8`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 7) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[2]).toBe("Group identical rows: the group sizes are 3, 2, 1.");
    expect(captions[4]).toContain("postcodes 44600 and 44700 become 44xxx");
    expect(captions[6]).toBe("Take the smallest group again: k = 3.");
  });

  it("numberProblems is clean at every step; no slide or blank text; names plain", () => {
    const { container, rerender } = render(<See913 step={0} values={values} animate={false} />);
    for (let step = 0; step < STAGES.length; step += 1) {
      rerender(<See913 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(plainText(container), `step ${step}`).not.toMatch(SLIDE_REF);
      expect(badNames(container), `step ${step}`).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, `step ${step}`).toHaveAccessibleName(PLAIN_NAME);
    }
  });
});
