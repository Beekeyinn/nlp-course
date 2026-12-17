// 9.3.1 figures through their real components: Intuition (patch controls, grid, bars, expert boxes, live lines) and See (seven-stage StageFlow, then the panels and SeeIt).
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u9/text/u9-3-1.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u9-3-1.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import Intuition931 from "./u9-3-1-intuition.jsx";
import See931 from "./u9-3-1-see.jsx";

const { values } = bind(subject);
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const sliders = () => ({
  side: screen.getByRole("slider", { name: "Image side in pixels" }),
  patch: screen.getByRole("slider", { name: "Patch side in pixels" }),
  images: screen.getByRole("slider", { name: "Images" }),
  k: screen.getByRole("slider", { name: "Experts chosen" }),
});
const perImage = () => document.querySelector(".u931-out").textContent;
const barTexts = () => [...document.querySelectorAll(".vbars-visual .vbars-val")].map((el) => el.textContent);
const experts = () => [...document.querySelectorAll(".u931-expert")].map((el) => [el.textContent, el.hasAttribute("data-on")]);
const gridLines = () => document.querySelector(".u931-line").getAttribute("d");

describe("Intuition: patches and experts", () => {
  it("is a stack of two labelled groups with four sliders and four number boxes, one image role (the grid)", () => {
    const { container } = render(<Intuition931 values={values} />);
    expect(screen.getByRole("group", { name: "Cut an image into patches and count the tokens" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Choose how many experts run for one token" })).toBeInTheDocument();
    expect(screen.getAllByRole("slider")).toHaveLength(4);
    expect(screen.getAllByRole("spinbutton")).toHaveLength(4);
    expect(container.querySelectorAll('[role="img"]')).toHaveLength(1);
  });

  it("marks the sizes, counts and expert number as illustrative", () => {
    render(<Intuition931 values={values} />);
    expect(screen.getByText("The image sizes, patch sizes and image counts are illustrative.")).toBeInTheDocument();
    expect(document.body.textContent).toContain("The number of experts is illustrative.");
  });

  it("starts on the worked example: 14 x 14 = 196, 196 and 588 in the bars, 2 of 8 experts", () => {
    render(<Intuition931 values={values} />);
    expect(perImage()).toBe("14 × 14 = 196 tokens per image");
    expect(barTexts()).toEqual(["196", "588"]);
    expect(experts().filter(([, on]) => on)).toHaveLength(2);
    expect(document.querySelector(".u931-experts + .u931-out").textContent).toBe("2 / 8 = 0.25");
  });

  it("the live regions speak the start state once each", () => {
    render(<Intuition931 values={values} />);
    expect(lives()).toEqual(["Image 224 by 224, patches 16 by 16: 14 by 14 = 196 tokens per image, 588 tokens for 3 images.", "2 of 8 experts run: 2 / 8 = 0.25."]);
  });

  it("the grid is drawn exactly: 14 x 14 patches have 13 lines each way", () => {
    render(<Intuition931 values={values} />);
    expect((gridLines().match(/V/g) ?? []).length).toBe(13);
    expect((gridLines().match(/H/g) ?? []).length).toBe(13);
  });

  it("a smaller patch gives more tokens: patch 8 gives 28 x 28 = 784 and 2352 for three images", () => {
    render(<Intuition931 values={values} />);
    fireEvent.change(sliders().patch, { target: { value: "0" } });
    expect(perImage()).toBe("28 × 28 = 784 tokens per image");
    expect(barTexts()).toEqual(["784", "2352"]);
    expect((gridLines().match(/V/g) ?? []).length).toBe(27);
    expect(lives()[0]).toContain("patches 8 by 8: 28 by 28 = 784 tokens per image, 2352 tokens for 3 images.");
  });

  it("a smaller image gives fewer tokens: side 32 with patch 16 gives 2 x 2 = 4", () => {
    render(<Intuition931 values={values} />);
    fireEvent.change(sliders().side, { target: { value: "0" } });
    expect(perImage()).toBe("2 × 2 = 4 tokens per image");
    expect(barTexts()).toEqual(["4", "12"]);
  });

  it("one patch for the whole image reads token, not tokens", () => {
    render(<Intuition931 values={values} />);
    fireEvent.change(sliders().side, { target: { value: "0" } });
    fireEvent.change(sliders().patch, { target: { value: "2" } });
    expect(perImage()).toBe("1 × 1 = 1 token per image");
  });

  it("the image count scales the total only", () => {
    render(<Intuition931 values={values} />);
    fireEvent.change(sliders().images, { target: { value: "5" } });
    expect(barTexts()).toEqual(["196", "980"]);
    fireEvent.change(sliders().images, { target: { value: "1" } });
    expect(barTexts()).toEqual(["196", "196"]);
    expect(lives()[0]).toContain("196 tokens for 1 image.");
  });

  it("the expert slider lights the first k boxes and moves the fraction", () => {
    render(<Intuition931 values={values} />);
    fireEvent.change(sliders().k, { target: { value: "5" } });
    expect(experts().map(([, on]) => on)).toEqual([true, true, true, true, true, false, false, false]);
    expect(document.querySelector(".u931-experts + .u931-out").textContent).toBe("5 / 8 = 0.625");
    expect(lives()[1]).toBe("5 of 8 experts run: 5 / 8 = 0.625.");
  });

  it("each expert prints a word, active or idle, never colour alone", () => {
    render(<Intuition931 values={values} />);
    expect(experts().map(([t]) => t)).toEqual(["Expert 1active", "Expert 2active", "Expert 3idle", "Expert 4idle", "Expert 5idle", "Expert 6idle", "Expert 7idle", "Expert 8idle"]);
  });

  it("the patch box takes listed sizes only: 32 is accepted, 15 is refused with a message", async () => {
    const user = userEvent.setup();
    render(<Intuition931 values={values} />);
    const box = screen.getByRole("spinbutton", { name: "Patch side in pixels as a number" });
    await user.clear(box);
    await user.type(box, "32");
    expect(perImage()).toBe("7 × 7 = 49 tokens per image");
    await user.clear(box);
    await user.type(box, "15");
    expect(screen.getAllByRole("alert").some((a) => a.textContent.includes("8, 16, 32"))).toBe(true);
  });

  it("every control changes a printed value", () => {
    render(<Intuition931 values={values} />);
    let last = document.body.textContent;
    for (const [name, v] of [["side", "1"], ["patch", "0"], ["images", "4"], ["k", "6"]]) {
      fireEvent.change(sliders()[name], { target: { value: v } });
      expect(document.body.textContent, name).not.toBe(last);
      last = document.body.textContent;
    }
  });

  it("prints real numbers, plain control names and no source wording", () => {
    const { container } = render(<Intuition931 values={values} />);
    expect(numberProblems(container)).toEqual([]);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
    expect(plainText(container)).not.toMatch(SLIDE_REF);
    expect(plainText(container)).not.toMatch(EXAM_REF);
    expect(badNames(container)).toEqual([]);
    for (const s of screen.getAllByRole("slider")) expect(s).toHaveAccessibleName(PLAIN_NAME);
  });
});

pointerAnnounceSuite(() => render(<Intuition931 values={values} />));
emptyDraftSuite(() => render(<Intuition931 values={values} />));

describe("See figure: seven stages, one current box, the step's values in a dialog", () => {
  const LABELS = ["Image", "Patches", "Tokens", "Images", "Join", "Transformer", "Router (in a layer)"];
  const FLOW_NAME = "One image turned into tokens and read by a shared Transformer, seven stages";
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box")].map((b) => b.querySelector(".flow-sub")?.textContent);
  const shown = () => [...document.querySelectorAll(".u931-panel")].filter((p) => p.getAttribute("aria-hidden") !== "true");

  it("draws seven stages in order under the flow's accessible name", () => {
    render(<See931 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: FLOW_NAME })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
  });

  it("at each step the matching box is current", () => {
    const { rerender } = render(<See931 step={0} values={values} animate={false} />);
    for (let step = 0; step < LABELS.length; step += 1) {
      rerender(<See931 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([LABELS[step]]);
    }
  });

  it("each box shows its job until its step, then its live result", () => {
    const { rerender } = render(<See931 step={0} values={values} animate={false} />);
    expect(subs()[1]).toBe("cut into squares");
    rerender(<See931 step={6} values={values} animate={false} />);
    expect(subs()).toEqual(["224 × 224", "14 × 14 grid", "196 per image", "588 tokens", "588 + text", "588 + text in", "2 of 8"]);
  });

  it("exactly one panel shows at a time, and the panel follows the step", () => {
    const { rerender } = render(<See931 step={0} values={values} animate={false} />);
    const expected = [0, 0, 1, 1, 2, 2, 3];
    for (let step = 0; step < 7; step += 1) {
      rerender(<See931 step={step} values={values} animate={false} />);
      const open = shown();
      expect(open, `step ${step}`).toHaveLength(1);
      expect([...document.querySelectorAll(".u931-panel")].indexOf(open[0]), `step ${step}`).toBe(expected[step]);
    }
  });

  it("the image is cut from step 1 on, and the grid has 13 lines each way", () => {
    const { rerender } = render(<See931 step={0} values={values} animate={false} />);
    expect(document.querySelector(".u931-line")).toBeNull();
    rerender(<See931 step={1} values={values} animate={false} />);
    expect((document.querySelector(".u931-line").getAttribute("d").match(/V/g) ?? []).length).toBe(13);
  });

  it("the sequence lists three images of 196 tokens and the text", () => {
    render(<See931 step={4} values={values} animate={false} />);
    const rows = [...document.querySelectorAll(".u9r-row")].map((r) => r.textContent);
    expect(rows).toEqual(["Image 1196 patch tokens", "Image 2196 patch tokens", "Image 3196 patch tokens", "TextWhat is in each photo? (its own tokens)"]);
  });

  it("the bars read 196 and 588, and the experts read 2 active of 8", () => {
    render(<See931 step={3} values={values} animate={false} />);
    expect([...document.querySelectorAll(".vbars-visual .vbars-val")].map((el) => el.textContent)).toContain("588");
    expect(experts().filter(([, on]) => on)).toHaveLength(2);
  });

  it("panels 1 to 3 print an illustrative mark", () => {
    render(<See931 step={0} values={values} animate={false} />);
    const text = [...document.querySelectorAll(".u931-panel")].map((p) => p.textContent);
    text.forEach((t, i) => expect(t, `panel ${i}`).toMatch(/illustrative/));
  });

  it("every step is free of broken numbers and source wording", () => {
    const { container, rerender } = render(<See931 step={0} values={values} animate={false} />);
    for (let step = 0; step < 7; step += 1) {
      rerender(<See931 step={step} values={values} animate={false} />);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(plainText(container), `step ${step}`).not.toMatch(SLIDE_REF);
    }
  });

  it("SeeIt walks seven captions filled with numbers", async () => {
    const user = userEvent.setup();
    render(<SeeIt steps={subject.seeIt.steps} Figure={See931} values={values} label="Image tokens: step by step" />);
    expect(document.body.textContent).toContain("Start with the image: 224 pixels high and 224 wide.");
    for (let i = 0; i < 6; i += 1) await user.click(screen.getByRole("button", { name: /next/i }));
    expect(document.body.textContent).toContain("so 0.25 of that layer's parameters run.");
    expect(document.body.textContent).not.toMatch(/\{\{|NaN|undefined/);
  });
});
