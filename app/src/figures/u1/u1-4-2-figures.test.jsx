// 1.4.2 figures through their real components: Intuition (BIO tag picks, live summary) and See (BIO steps 0-2, Lesk steps 3-7, SeeIt stepper).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { subject } from "../../../../js/units/u1/text/u1-4-2.js";
import { bind } from "../../subjects/u1-4-2.js";
import { badNames, numberProblems } from "../../test/figure-numbers.js";
import Intuition142 from "./u1-4-2-intuition.jsx";
import See142 from "./u1-4-2-see.jsx";

const { values } = bind(subject);
const liveText = () => document.querySelector('p[aria-live="polite"][aria-atomic="true"]').textContent;
const pick = (word) => screen.getByLabelText(new RegExp(`^${word}`));
const dataEnt = (c) => [...c.querySelectorAll("li.u142-seg[data-ent]")].map((el) => el.getAttribute("data-ent"));

let errors;
beforeEach(() => {
  errors = [];
  vi.spyOn(console, "error").mockImplementation((...a) => errors.push(a.join(" ")));
  vi.spyOn(console, "warn").mockImplementation((...a) => errors.push(a.join(" ")));
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("Intuition figure: BIO tag picks", () => {
  it("renders with no console errors or warnings, grouped under its label", () => {
    render(<Intuition142 values={values} />);
    expect(screen.getByRole("group", { name: "BIO tags for the words Ram Sita arrived" })).toBeInTheDocument();
    expect(errors).toEqual([]);
  });

  it("one select per word, each named by its word and a tag suffix, all with the five BIO options", () => {
    render(<Intuition142 values={values} />);
    for (const w of ["Ram", "Sita", "arrived"]) {
      const sel = screen.getByLabelText(new RegExp(`^${w}`));
      expect(sel.tagName).toBe("SELECT");
      expect([...sel.options].map((o) => o.value)).toEqual(["O", "B-PER", "I-PER", "B-ORG", "I-ORG"]);
    }
    expect(pick("Ram")).toHaveValue("B-PER");
    expect(pick("arrived")).toHaveValue("O");
  });

  it("initial printed state: 2 entities (Ram, Sita as two PER), 2 B tags, 0 I tags", () => {
    render(<Intuition142 values={values} />);
    expect(liveText()).toBe("Tags B-PER, B-PER, O. 2 entities: Ram, PER; Sita, PER. 2 B tags.");
    expect(screen.getByText(/B tags 2, I tags 0/)).toBeInTheDocument();
    expect(screen.getByText("2", { selector: "strong" })).toBeInTheDocument();
  });

  it("the words regroup into entity boxes with the type printed as a word", () => {
    const { container } = render(<Intuition142 values={values} />);
    expect(dataEnt(container)).toEqual(["PER", "PER"]);
    // Type printed in the strip boxes and again in the entity list below it.
    expect([...container.querySelectorAll("ol.u142-strip .u142-etype")].map((e) => e.textContent)).toEqual(["PER", "PER"]);
    expect([...container.querySelectorAll("ul.u142-ents .u142-etype")].map((e) => e.textContent)).toEqual(["PER", "PER"]);
  });

  it("changing Sita to I-PER joins Ram and Sita into one person and the summary says so", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition142 values={values} />);
    await user.selectOptions(pick("Sita"), "I-PER");
    expect(liveText()).toBe("Tags B-PER, I-PER, O. 1 entity: Ram Sita, PER. 1 B tag.");
    expect(screen.getByText(/B tags 1, I tags 1/)).toBeInTheDocument();
    expect(container.querySelectorAll("li.u142-seg[data-ent]")).toHaveLength(1);
  });

  it("changing Sita to O splits the name: one person and a lone Sita is not an entity", async () => {
    const user = userEvent.setup();
    render(<Intuition142 values={values} />);
    await user.selectOptions(pick("Sita"), "O");
    expect(liveText()).toBe("Tags B-PER, O, O. 1 entity: Ram, PER. 1 B tag.");
  });

  it("an I tag with no matching tag before it is a printed problem, in the list and in the live summary", async () => {
    const user = userEvent.setup();
    render(<Intuition142 values={values} />);
    await user.selectOptions(pick("Ram"), "I-PER");
    const list = screen.getByRole("list", { name: "Tag problems" });
    expect(within(list).getByText(/Ram is tagged I-PER, but no B-PER or I-PER comes right before it/)).toBeInTheDocument();
    expect(liveText()).toContain("Problem: Ram has an I-PER tag with no matching tag before it.");
    expect(liveText()).not.toMatch(/\ba I-/);
    await user.selectOptions(pick("Ram"), "I-ORG");
    expect(liveText()).toContain("Ram has an I-ORG tag");
  });

  it("strict rule: an orphan I is never an entity; I-PER, B-PER, O reads 1 entity", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition142 values={values} />);
    await user.selectOptions(pick("Ram"), "I-PER");
    expect(liveText()).toBe("Tags I-PER, B-PER, O. 1 entity: Sita, PER. 1 B tag. Problem: Ram has an I-PER tag with no matching tag before it.");
    expect(screen.getByText(/Entities read:/)).toHaveTextContent("B tags 1, I tags 1. Entities read: 1.");
    expect(container.querySelectorAll("li.u142-seg[data-ent]")).toHaveLength(1);
    expect(container.querySelectorAll("ul.u142-ents li")).toHaveLength(1);
    expect(container.querySelectorAll(".u142-tok")).toHaveLength(3);
    expect(screen.getByRole("list", { name: "Tag problems" })).toBeInTheDocument();
    expect(within(screen.getByRole("list", { name: "Tag problems" })).getByText(/so it is not counted as an entity/)).toBeInTheDocument();
  });

  it("entity count equals the runs opened by a B tag, for every tag combination containing an orphan I", async () => {
    const user = userEvent.setup();
    const tags = ["O", "B-PER", "I-PER", "B-ORG", "I-ORG"];
    const { container } = render(<Intuition142 values={values} />);
    const words = ["Ram", "Sita", "arrived"];
    for (const a of tags) for (const b of tags) for (const c of tags) {
      const combo = [a, b, c];
      // Orphan I: first tag I, or I after O, or I whose type differs from the tag before it.
      const orphan = combo.some((t, i) => {
        if (!t.startsWith("I-")) return false;
        const prev = combo[i - 1];
        return !prev || prev === "O" || prev.slice(2) !== t.slice(2);
      });
      if (!orphan) continue;
      for (let i = 0; i < 3; i++) await user.selectOptions(pick(words[i]), combo[i]);
      const expected = combo.filter((t) => t.startsWith("B-")).length;
      expect(liveText(), combo.join()).toContain(` ${expected} ${expected === 1 ? "entity" : "entities"}`);
      expect(container.querySelectorAll("li.u142-seg[data-ent]"), combo.join()).toHaveLength(expected);
      expect(container.querySelectorAll("ul.u142-ents li"), combo.join()).toHaveLength(expected);
      expect(liveText(), combo.join()).toContain("Problem:");
      expect(screen.getByRole("list", { name: "Tag problems" }), combo.join()).toBeInTheDocument();
    }
  });

  it("no problem list when every I tag follows a matching tag", () => {
    render(<Intuition142 values={values} />);
    expect(screen.queryByRole("list", { name: "Tag problems" })).toBeNull();
    expect(screen.getByText(/No entities|Entities read:/)).toBeInTheDocument();
  });

  it("every control changes a printed value: each select moves the summary", async () => {
    const user = userEvent.setup();
    render(<Intuition142 values={values} />);
    const before = liveText();
    await user.selectOptions(pick("arrived"), "B-ORG");
    expect(liveText()).not.toBe(before);
    expect(liveText()).toContain("arrived, ORG");
    await user.selectOptions(pick("Ram"), "O");
    expect(liveText()).toContain("Tags O, B-PER, B-ORG.");
  });

  it("Reset restores the start tags and the summary", async () => {
    const user = userEvent.setup();
    render(<Intuition142 values={values} />);
    await user.selectOptions(pick("Sita"), "I-PER");
    await user.click(screen.getByRole("button", { name: "Reset to the example" }));
    expect(liveText()).toBe("Tags B-PER, B-PER, O. 2 entities: Ram, PER; Sita, PER. 2 B tags.");
    expect(pick("Sita")).toHaveValue("B-PER");
  });

  it("the live region is polite and atomic, and stays visually hidden", () => {
    render(<Intuition142 values={values} />);
    const live = document.querySelector('p[aria-live="polite"][aria-atomic="true"]');
    expect(live).toHaveClass("sr-only");
  });

  it("no alert role: an I tag problem is content, not an invalid entry", async () => {
    const user = userEvent.setup();
    render(<Intuition142 values={values} />);
    await user.selectOptions(pick("Ram"), "I-PER");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("See figure: BIO steps 0-2", () => {
  const see = (step) => render(<See142 step={step} values={values} />);
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const box = (label) => [...document.querySelectorAll(".flow-box")].find((el) => el.querySelector(".flow-label").textContent === label);
  const lines = (label) => [...box(label).querySelectorAll(".flow-line")].map((el) => el.textContent);

  it("draws three boxes, Tokens, Tag each token and Entities, with the tag strip under them", () => {
    const { container } = see(0);
    expect(labels()).toEqual(["Tokens", "Tag each token", "Entities"]);
    expect(screen.getByRole("group", { name: "Named entities: tokens, BIO tags, entities" })).toBeInTheDocument();
    expect(container.querySelector("ol.u142-strip")).not.toBeNull();
  });

  it("step 0: bare tokens in the strip, no tags, no entity boxes, only the Tokens box lit", () => {
    const { container } = see(0);
    expect(container.querySelectorAll(".u142-word")).toHaveLength(12);
    expect(container.querySelectorAll(".u142-tag")).toHaveLength(0);
    expect(dataEnt(container)).toEqual([]);
    expect(current()).toEqual(["Tokens"]);
    expect(box("Tokens").querySelector(".flow-sub").textContent).toBe("12 tokens");
    expect(box("Tag each token").querySelector(".flow-sub").textContent).toBe("B, I or O");
  });

  it("step 1: tags on every token, four entity boxes typed ORG, PER, LOC, DATE, and the tag counts inside the Tag box", () => {
    const { container } = see(1);
    expect(container.querySelectorAll(".u142-tag")).toHaveLength(12);
    expect(dataEnt(container)).toEqual(["ORG", "PER", "LOC", "DATE"]);
    expect(current()).toEqual(["Tag each token"]);
    expect(lines("Tag each token")).toEqual(["4 B tags", "2 I tags", "6 O tags"]);
  });

  it("step 2: B tags numbered count 1 to count 4 and the Entities box says 4 entities against 6 tokens that are not O", () => {
    const { container } = see(2);
    expect([...container.querySelectorAll(".u142-count")].map((el) => el.textContent)).toEqual(["count 1", "count 2", "count 3", "count 4"]);
    expect(container.querySelectorAll("[data-b]")).toHaveLength(4);
    expect(current()).toEqual(["Entities"]);
    expect(lines("Entities")).toEqual(["4 entities", "6 tokens not O"]);
  });

  it("the arrows carry the data: tokens into the tagger, the tag counts into the entity count", () => {
    see(0);
    expect([...document.querySelectorAll(".flow-packet")].map((el) => el.textContent)).toEqual(["12 tokens", "4 B, 2 I, 6 O"]);
  });

  it("changing the bound sentence changes the boxes and the strip", () => {
    const changed = { ...values, apple: { ...values.apple, entities: 3, counts: { B: 3, I: 2, O: 7 } } };
    render(<See142 step={2} values={changed} />);
    expect(lines("Entities")[0]).toBe("3 entities");
    expect(lines("Tag each token")[0]).toBe("3 B tags");
  });
});

describe("See figure: Lesk steps 3-7", () => {
  const see = (step) => render(<See142 step={step} values={values} />);
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const box = (label) => [...document.querySelectorAll(".flow-box")].find((el) => el.querySelector(".flow-label").textContent === label);
  const lines = (label) => [...box(label).querySelectorAll(".flow-line")].map((el) => el.textContent);
  const sub = (label) => box(label).querySelector(".flow-sub").textContent;
  const strip = () => document.querySelector('[aria-label="Data at this step"]').textContent;
  const y = (label) => Number(/translate\(\s*-?[\d.]+px,\s*(-?[\d.]+)px/.exec(box(label).closest(".react-flow__node").style.transform)[1]);

  it("draws sentence, context, the two senses in two lanes, and the pick, in a named group", () => {
    see(3);
    expect(screen.getByRole("group", { name: "Lesk: sentence, context, two senses in two lanes, pick" })).toBeInTheDocument();
    expect(labels()).toEqual(["Sentence", "Context", "Sense 1", "Sense 2", "Pick"]);
    expect(y("Sense 2")).toBeGreaterThan(y("Sense 1"));
  });

  it("step 3: the sentence box lists each word with its role in words, and the context box has the two context words", () => {
    see(3);
    expect(current()).toEqual(["Sentence", "Context"]);
    expect(box("Sentence").textContent).toContain("i, stop word. row 2: deposited, context. row 3: money, context. row 4: in, stop word. row 5: the, stop word. row 6: bank, target");
    expect(lines("Context")).toEqual(["deposited, money", "4 words out"]);
    expect(sub("Context")).toBe("2 words");
    expect(strip()).toContain("deposited, money");
  });

  it("step 4: only sense 1 is lit; it shares money with the context and prints overlap 1; sense 2 is still empty", () => {
    see(4);
    expect(current()).toEqual(["Sense 1"]);
    expect(lines("Sense 1")).toEqual(["shares money", "overlap 1"]);
    expect(lines("Sense 2")).toEqual([]);
    expect(strip()).toContain("shared = money");
    expect(strip()).toContain("financial institution that accepts deposits and lends money");
  });

  it("step 5: sense 2 shares nothing and prints overlap 0", () => {
    see(5);
    expect(current()).toEqual(["Sense 2"]);
    expect(lines("Sense 2")).toEqual(["shares nothing", "overlap 0"]);
    expect(lines("Sense 1")).toEqual(["shares money", "overlap 1"]);
  });

  it("step 6: the Pick box compares 1 against 0 and names sense 1; both overlap arrows are lit", () => {
    see(6);
    expect(current()).toEqual(["Pick"]);
    expect(sub("Pick")).toBe("sense 1");
    expect(lines("Pick")).toEqual(["1 against 0"]);
    expect(document.querySelectorAll(".flow-edge[data-active]")).toHaveLength(2);
  });

  it("step 7: word forms matched: deposited and deposits count as one match, overlaps 2 and 0, every Lesk box lit", () => {
    see(7);
    expect(screen.getByRole("group", { name: "Lesk with word forms matched: sentence, context, two senses, pick" })).toBeInTheDocument();
    expect(current()).toEqual(["Sense 1", "Sense 2", "Pick"]);
    expect(lines("Sense 1")).toEqual(["word forms match deposits, money", "overlap 2"]);
    expect(lines("Sense 2")).toEqual(["word forms match nothing", "overlap 0"]);
    expect(lines("Pick")).toEqual(["2 against 0"]);
    expect(strip()).toContain("deposited and deposits share the stem deposit");
    expect(strip()).toContain("sense 1 = 2");
    expect(strip()).not.toMatch(/\d\.\d{4}/);
  });

  it("meaning is printed as words: stop word, target and context are written in the sentence box", () => {
    see(3);
    for (const word of ["stop word", "target", "context"]) expect(box("Sentence").textContent).toContain(word);
  });

  it("changing the bound overlaps changes the boxes", () => {
    const changed = { ...values, dep: { ...values.dep, score1: 5, rows: values.dep.rows.map((r) => ({ ...r, score: r.score + 4 })) } };
    render(<See142 step={6} values={changed} />);
    expect(lines("Pick")).toEqual(["5 against 0"]);
    expect(lines("Sense 1")[1]).toBe("overlap 5");
  });
});

describe("See figure through the SeeIt stepper", () => {
  it("walks 8 steps with 'Step n of 8', one caption per step, no leftover braces, and the caption is live", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<SeeIt steps={subject.seeIt.steps} Figure={See142} values={values} label="Bank sense and NER: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    const captions = [];
    for (let i = 0; i < 8; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 8`)).toBeInTheDocument();
      captions.push(container.querySelector(".seeit-caption").textContent);
      if (i < 7) await user.click(within(fig).getByRole("button", { name: "Next" }));
    }
    expect(container.querySelector(".seeit-caption")).toHaveAttribute("aria-live", "polite");
    expect(new Set(captions).size).toBe(8);
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[2]).toBe("Count the B tags: 4 entities, not the 6 tokens that are not O.");
    expect(captions[6]).toBe("Choose the larger overlap: 1 against 0, so sense 1 wins.");
  });

  it("Back is aria-disabled on the first step and Next on the last; arrow keys step the figure", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See142} values={values} label="Bank sense and NER: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    // Arrow keys reach the figure only from inside it, so focus Next first (keydown bubbles to the figure).
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    expect(screen.getByText("Step 2 of 8")).toBeInTheDocument();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("Step 3 of 8")).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByText("Step 2 of 8")).toBeInTheDocument();
    for (let i = 0; i < 7; i += 1) fireEvent.click(within(fig).getByRole("button", { name: "Next" }));
    expect(within(fig).getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("Step 8 of 8")).toBeInTheDocument();
  });
});

describe("motion", () => {
  it("a forward step draws the moving dot; animate=false and the same step again do not", () => {
    const dots = () => document.querySelectorAll(".flow-dot");
    const { rerender } = render(<See142 step={3} values={values} animate />);
    rerender(<See142 step={4} values={values} animate />);
    expect(dots()[0].className).toBe("flow-dot flow-dot-move");
    rerender(<See142 step={5} values={values} animate={false} />);
    for (const d of dots()) expect(d.className).toBe("flow-dot");
  });

  it("step 7 renders the same text at animate true and false", () => {
    const a = render(<See142 step={7} values={values} />).container.textContent;
    const b = render(<See142 step={7} values={values} animate={false} />).container.textContent;
    expect(a).toBe(b);
  });
});

describe("printed numbers are real numbers", () => {
  it("Intuition: B, I and entity counts are real whole numbers for every tag on every word, and no control name leaks markup", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition142 values={values} />);
    const check = (label) => {
      expect(numberProblems(container), label).toEqual([]);
      expect(container.querySelector(".u142-count-line").textContent, label).toMatch(/^B tags \d+, I tags \d+\. Entities read: \d+\.$/);
      expect(liveText(), label).toMatch(/^Tags [\w, -]+\. \d+ entit(y|ies): .+\. \d+ B tags?\./);
      expect(badNames(container), label).toEqual([]);
    };
    check("start");
    for (const w of values.ram.tokens) {
      for (const tag of ["O", "B-PER", "I-PER", "B-ORG", "I-ORG"]) {
        await user.selectOptions(pick(w), tag);
        check(`${w} ${tag}`);
      }
    }
  });

  it("See: every count, overlap and packet is a real number at every step", () => {
    for (let s = 0; s <= 7; s += 1) {
      const { container, unmount } = render(<See142 step={s} values={values} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      for (const c of container.querySelectorAll(".u142-count")) expect(c.textContent, `step ${s}`).toMatch(/^count \d+$/);
      for (const l of container.querySelectorAll(".flow-line")) {
        if (/overlap|against|B tags|I tags|O tags|entities|not O|words out/.test(l.textContent)) expect(l.textContent, `step ${s}`).toMatch(/\d/);
      }
      for (const p of container.querySelectorAll(".flow-packet")) expect(p.textContent, `step ${s}`).toMatch(/\d/);
      unmount();
    }
  });
});
