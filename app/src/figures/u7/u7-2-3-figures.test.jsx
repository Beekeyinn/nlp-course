// 7.2.3 figures, real components: Intuition (word picker, merges slider), See (six-stage Flow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u7/text/u7-2-3.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u7-2-3.js";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import Intuition723, { Merges } from "./u7-2-3-intuition.jsx";
import See723 from "./u7-2-3-see.jsx";

const { values } = bind(subject);
const lives = () => [...document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')].map((el) => el.textContent);
const pick = (name) => screen.getByRole("radio", { name });
const dds = () => [...document.querySelectorAll(".vbars .sr-only dd")].map((d) => d.textContent);

describe("Intuition: word picker", () => {
  it("starts on नेपाल: 3 cluster boxes holding 5 cards, with bytes and kind printed", () => {
    render(<Intuition723 values={values} />);
    expect(document.querySelectorAll(".u723-cluster")).toHaveLength(3);
    expect(document.querySelectorAll(".u723-cp")).toHaveLength(5);
    expect(document.querySelector(".u723-out").textContent).toBe("नेपाल is 5 code points, 3 clusters and 15 UTF-8 bytes.");
    expect(document.querySelector(".u723-cp .u723-bytes").textContent).toBe("3 bytes: E0 A4 A8");
    expect([...document.querySelectorAll(".u723-kind")].map((k) => k.textContent)).toEqual(["letter", "mark", "letter", "mark", "letter"]);
    expect(lives()[0]).toBe("नेपाल: 5 code points, 3 clusters, 15 bytes.");
  });

  it("सुन्दर keeps न, the virama and द together in one cluster; the virama is dashed and named", async () => {
    const user = userEvent.setup();
    render(<Intuition723 values={values} />);
    await user.click(pick("सुन्दर"));
    const boxes = [...document.querySelectorAll(".u723-cluster")];
    expect(boxes).toHaveLength(3);
    expect(boxes[1].querySelectorAll(".u723-cp")).toHaveLength(3);
    expect([...boxes[1].querySelectorAll(".u723-kind")].map((k) => k.textContent)).toEqual(["letter", "virama", "letter"]);
    expect(boxes[1].querySelector('.u723-cp[data-kind="virama"]')).not.toBeNull();
    expect(lives()[0]).toBe("सुन्दर: 6 code points, 3 clusters, 18 bytes.");
  });

  it("हो is a single cluster and 1 cluster is singular", async () => {
    const user = userEvent.setup();
    render(<Intuition723 values={values} />);
    await user.click(pick("हो"));
    expect(document.querySelectorAll(".u723-cluster")).toHaveLength(1);
    expect(document.querySelector(".u723-out").textContent).toBe("हो is 2 code points, 1 cluster and 6 UTF-8 bytes.");
  });
});

describe("Intuition: merges slider", () => {
  const slider = () => screen.getByRole("slider", { name: /Merges learned/ });

  it("starts at 60 merges: English-only 48 and 5 tokens, both-trained 4 and 5, with fertility", () => {
    render(<Intuition723 values={values} />);
    expect(slider().value).toBe("60");
    expect(dds()).toEqual(["48 tokens, fertility 12", "5 tokens, fertility 1", "4 tokens, fertility 1", "5 tokens, fertility 1"]);
    expect(lives()[1]).toBe("60 merges. English only: Nepali 48 tokens, English 5 tokens. English and Nepali: Nepali 4 tokens, English 5 tokens.");
  });

  it("at 10 merges the both-trained Nepali sentence costs 22 tokens, fertility 5.5", () => {
    render(<Intuition723 values={values} />);
    fireEvent.change(slider(), { target: { value: "10" } });
    expect(dds()[2]).toBe("22 tokens, fertility 5.5");
    expect(dds()[0]).toBe("48 tokens, fertility 12");
    expect(lives()[1]).toContain("10 merges.");
  });

  it("at 0 merges every byte is a token in both groups", () => {
    render(<Intuition723 values={values} />);
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(dds().filter((t) => t.startsWith("48 tokens"))).toHaveLength(2);
    expect(lives()[1]).toContain("0 merges.");
  });
});

describe("figure hygiene", () => {
  it("Intuition prints only real numbers and has plain control names", () => {
    const { container } = render(<Intuition723 values={values} />);
    expect(numberProblems(container)).toEqual([]);
    expect(badNames(container)).toEqual([]);
  });

  it("the See-it walks the six captions with the live values on each step", async () => {
    const user = userEvent.setup();
    render(<SeeIt steps={subject.seeIt.steps} Figure={See723} values={values} label="Devanagari tokenisation: step by step" />);
    expect(document.body.textContent).toContain("4 words");
    for (let i = 0; i < 5; i += 1) await user.click(screen.getByRole("button", { name: /next/i }));
    expect(document.body.textContent).toContain("4 tokens");
    expect(document.body.textContent).toContain("48 tokens");
  });

  it("every See-it step prints only real numbers", () => {
    for (let s = 0; s < subject.seeIt.steps.length; s += 1) {
      const { container, unmount } = render(<See723 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(badNames(container), `step ${s}`).toEqual([]);
      unmount();
    }
  });

  it("each stage prints its live result once reached", () => {
    render(<See723 step={5} values={values} animate={false} />);
    const body = document.body.textContent;
    for (const t of ["4 words", "19 code points", "12 clusters", "51 bytes", "48 tokens, fertility 12", "4 tokens, fertility 1"]) expect(body).toContain(t);
  });
});

describe("Intuition: word picker, keyboard and speech", () => {
  const radios = () => [...document.querySelectorAll('input[type="radio"]')];
  const current = () => document.querySelector(".u723-clusters");

  it("offers five radio buttons named by the five picker words, with नेपाल checked first", () => {
    render(<Intuition723 values={values} />);
    expect(radios().map((r) => r.closest("label").textContent)).toEqual(["नेपाल", "सुन्दर", "नेपालको", "देश", "हो"]);
    expect(pick("नेपाल")).toBeChecked();
    expect(pick("नेपाल")).toHaveAccessibleName("नेपाल");
  });

  it("picking नेपालको prints its three counts in the sentence and the live region, and lists 4 clusters", async () => {
    const user = userEvent.setup();
    render(<Intuition723 values={values} />);
    await user.click(pick("नेपालको"));
    expect(document.querySelector(".u723-out").textContent).toBe("नेपालको is 7 code points, 4 clusters and 21 UTF-8 bytes.");
    expect(lives()[0]).toBe("नेपालको: 7 code points, 4 clusters, 21 bytes.");
    expect(document.querySelectorAll(".u723-cluster")).toHaveLength(4);
    expect(document.querySelectorAll(".u723-cp")).toHaveLength(7);
  });

  it("the arrow keys move the word choice across the radio group", async () => {
    const user = userEvent.setup();
    render(<Intuition723 values={values} />);
    pick("नेपाल").focus();
    await user.keyboard("{ArrowRight}");
    expect(pick("सुन्दर")).toBeChecked();
    expect(document.querySelector(".u723-out").textContent).toContain("सुन्दर is 6 code points, 3 clusters and 18 UTF-8 bytes.");
  });

  it("lang=ne sits on the Devanagari only: the sentence word and each code-point character, never the list or its English labels", () => {
    render(<Intuition723 values={values} />);
    expect(document.querySelector('.u723-out [lang="ne"]').textContent).toBe("नेपाल");
    expect(current().hasAttribute("lang")).toBe(false);
    expect(current().getAttribute("aria-label")).toBe("Grapheme clusters of the chosen word");
    const chars = [...current().querySelectorAll(".u723-ch")];
    expect(chars).toHaveLength(5);
    for (const c of chars) expect(c.getAttribute("lang")).toBe("ne");
    expect(current().querySelectorAll('[lang="ne"]')).toHaveLength(5);
  });

  it("the picker names its controls plainly and speaks no maths; numberProblems is clean after each pick", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition723 values={values} />);
    for (const r of radios()) {
      await user.click(r);
      expect(numberProblems(container), r.value).toEqual([]);
    }
    expect(badNames(container)).toEqual([]);
    expect(screen.getByRole("group", { name: "Pick a word to see its code points, clusters and bytes" })).toHaveAccessibleName(PLAIN_NAME);
  });

  it("every printed card carries its code point, its bytes and its kind, and no card is blank", () => {
    render(<Intuition723 values={values} />);
    const cards = [...document.querySelectorAll(".u723-cp")];
    for (const c of cards) {
      expect(c.querySelector(".u723-ch").textContent.trim(), "char").not.toBe("");
      expect(c.querySelector(".u723-hex").textContent, "hex").toMatch(/^U\+[0-9A-F]{4,6}$/);
      expect(c.querySelector(".u723-bytes").textContent, "bytes").toMatch(/^\d+ bytes?: [0-9A-F]{2}( [0-9A-F]{2})*$/);
    }
  });
});

describe("Intuition: merges slider, keyboard and the both-trained count", () => {
  const slider = () => screen.getByRole("slider", { name: /Merges learned/ });
  const dds = () => [...document.querySelectorAll(".vbars .sr-only dd")].map((d) => d.textContent);

  it("Shift with the left arrow drops the merges by 10, from 60 to 50, and speaks the new count", async () => {
    const user = userEvent.setup();
    render(<Intuition723 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider().value).toBe("50");
    expect(lives()[1]).toContain("50 merges.");
    expect(dds()[2]).toBe("4 tokens, fertility 1");
  });

  it("at 30 merges the both-trained Nepali sentence costs 12 tokens, fertility 3, while English-only stays at 48", () => {
    render(<Intuition723 values={values} />);
    fireEvent.change(slider(), { target: { value: "30" } });
    expect(dds()[0]).toBe("48 tokens, fertility 12");
    expect(dds()[2]).toBe("12 tokens, fertility 3");
  });

  it("the merges group is named plainly and numberProblems is clean at the start and at 0 merges", () => {
    const { container } = render(<Intuition723 values={values} />);
    expect(numberProblems(container)).toEqual([]);
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(numberProblems(container)).toEqual([]);
    expect(screen.getByRole("group", { name: /How many merges the tokenizer has learned/ })).toHaveAccessibleName(PLAIN_NAME);
  });
});

describe("See figure: stages, current box, Play and captions", () => {
  const FLOW_NAME = "A Nepali sentence counted as words, code points, clusters and bytes, then tokenized, six stages";
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const activeEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;

  it("draws six stages in order under the flow's accessible name", () => {
    render(<See723 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: FLOW_NAME })).toBeInTheDocument();
    expect(labels()).toEqual(["Words", "Code points", "Clusters", "UTF-8 bytes", "English-only tokens", "Both-trained tokens"]);
    expect(document.querySelectorAll(".flow-box")).toHaveLength(6);
  });

  it("the current box follows each step: Words first, then each count, and the both-trained box last", () => {
    const { rerender } = render(<See723 step={0} values={values} animate={false} />);
    const want = ["Words", "Code points", "Clusters", "UTF-8 bytes", "English-only tokens", "Both-trained tokens"];
    for (let step = 0; step < want.length; step += 1) {
      rerender(<See723 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([want[step]]);
    }
    expect(activeEdges()).toBe(1);
  });

  it("Play is idle on load: the see-it figure offers Play, not Pause, and the step stays at the first", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See723} values={values} label="Devanagari tokenisation: idle on load" />);
    expect(screen.getByText("Step 1 of 6")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(screen.getByRole("button", { name: /^Play/ })).toBeInTheDocument();
  });

  it("the See-it captions fill with the live counts and carry no leftover braces", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See723} values={values} label="Devanagari tokenisation: step by step" />);
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toContain("4 words");
    expect(captions[3]).toContain("51 bytes");
    expect(captions[4]).toContain("48 tokens");
    expect(captions[5]).toContain("4 tokens");
  });

  it("the end state (animate off, last step) prints both tokenizers' live results and no slide or exam wording", () => {
    const { container } = render(<See723 step={5} values={values} animate={false} />);
    const body = document.body.textContent;
    expect(body).toContain("48 tokens, fertility 12");
    expect(body).toContain("4 tokens, fertility 1");
    expect(plainText(container)).not.toMatch(SLIDE_REF);
    expect(plainText(container)).not.toMatch(EXAM_REF);
    expect(plainText(container)).not.toMatch(BLANK_TEXT);
  });
});

// The picker's live region comes first in the page, and the shared suite reads the first one. So the press and
// release contract runs on the merges part alone (its slider, number box and its own live region); the full figure takes the empty-draft contract.
pointerAnnounceSuite(() => render(<Merges values={values} />));
emptyDraftSuite(() => render(<Intuition723 values={values} />));
