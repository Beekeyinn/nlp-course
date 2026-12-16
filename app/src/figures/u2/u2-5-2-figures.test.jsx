// 2.5.2 figures through their real components: Intuition (word radios, two ranked lists, live verdict) and See (SeeIt stepper over Matrix + number lines).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u2-5-2.js";
import { subject } from "../../../../js/units/u2/text/u2-5-2.js";
import { readFileSync } from "node:fs";
import { BLANK_TEXT, notReal } from "../../test/figure-numbers.js";
import Intuition252 from "./u2-5-2-intuition.jsx";
import See252 from "./u2-5-2-see.jsx";

const { values } = bind(subject);
const css = readFileSync("app/src/figures/u2/u2-5-2-intuition.css", "utf8");

// Independent plain-Math reference: distances and cosines from boy to each other word.
const R = {
  man: [1, 7, 1], woman: [9, 7, 1], boy: [1, 2, 1], girl: [9, 2, 1],
  king: [1, 8, 8], queen: [9, 7, 8], prince: [1, 2, 8], princess: [9, 2, 8],
};
const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const norm = (a) => Math.sqrt(dot(a, a));
const dist = (a, b) => Math.sqrt(a.reduce((t, x, i) => t + (x - b[i]) ** 2, 0));
const cosOf = (a, b) => dot(a, b) / (norm(a) * norm(b));
const WORDS = Object.keys(R);

// Expected order (closest first) for a query word, from the reference above.
function expectedOrder(q) {
  const others = WORDS.filter((w) => w !== q);
  const byD = [...others].sort((a, b) => dist(R[q], R[a]) - dist(R[q], R[b]));
  const byC = [...others].sort((a, b) => cosOf(R[q], R[b]) - cosOf(R[q], R[a]));
  return { byD, byC };
}

const radio = (w) => screen.getByRole("radio", { name: w });
const liveText = () => document.querySelector('.u252-verdict[aria-live="polite"][aria-atomic="true"]').textContent;
// Ranked list rows as [word, printed value] for the list whose title is given.
function listRows(container, id) {
  const ol = container.querySelector(`ol[aria-labelledby$="-${id}"]`);
  return [...ol.querySelectorAll("li")].map((li) => [li.querySelector(".u252-word").firstChild.textContent, li.querySelector(".u252-val").textContent]);
}

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  expect(errors).not.toHaveBeenCalled();
  errors.mockRestore();
});

describe("Intuition figure: word radios and two ranked lists", () => {
  it("renders with the real bind() output and starts on boy, with eight native radios", () => {
    render(<Intuition252 values={values} />);
    const group = screen.getByRole("group", { name: "Rank the other words by closeness to" });
    expect(within(group).getAllByRole("radio")).toHaveLength(8);
    expect(radio("boy")).toBeChecked();
    expect(radio("girl")).not.toBeChecked();
  });

  it("default verdict for boy: man is nearest by both measures, queen is farthest by distance and number 2 by cosine", () => {
    render(<Intuition252 values={values} />);
    expect(liveText()).toBe(
      "Boy. By distance man is closest (5.0000) and queen is farthest (11.7473). By cosine man is closest (0.9147) and girl is last (0.6163). Queen is farthest by distance but number 2 of 7 by cosine.",
    );
  });

  it("every word: both ranked lists match the independent reference in order and printed value", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition252 values={values} />);
    for (const q of WORDS) {
      await user.click(radio(q));
      const { byD, byC } = expectedOrder(q);
      expect(listRows(container, "d").map((r) => r[0]), `distance ${q}`).toEqual(byD);
      expect(listRows(container, "c").map((r) => r[0]), `cosine ${q}`).toEqual(byC);
      for (const [w, printed] of listRows(container, "d")) expect(printed, `${q}->${w}`).toBe(dist(R[q], R[w]).toFixed(4));
      for (const [w, printed] of listRows(container, "c")) expect(printed, `${q}->${w}`).toBe(cosOf(R[q], R[w]).toFixed(4));
    }
  });

  it("the verdict updates on every change and names the two measures", async () => {
    const user = userEvent.setup();
    render(<Intuition252 values={values} />);
    await user.click(radio("girl"));
    expect(liveText()).toMatch(/^Girl\. By distance woman is closest \(5\.0000\)/);
    await user.click(radio("queen"));
    expect(liveText()).toMatch(/^Queen\. /);
  });

  it("keyboard: ArrowDown on the checked radio moves the selection and updates the verdict", async () => {
    const user = userEvent.setup();
    render(<Intuition252 values={values} />);
    radio("boy").focus();
    await user.keyboard("{ArrowDown}");
    expect(radio("girl")).toBeChecked();
    expect(liveText()).toMatch(/^Girl\. /);
  });

  it("every printed number is a real number string for every word", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition252 values={values} />);
    for (const q of WORDS) {
      await user.click(radio(q));
      expect(notReal(container, ".u252-val"), q).toEqual([]);
      expect(notReal(container, ".u252-rank"), q).toEqual([]);
      expect(container.querySelectorAll(".u252-val")).toHaveLength(14);
      expect(container.textContent, q).not.toMatch(BLANK_TEXT);
    }
  });

  it("each list is an ordered list labelled by its title, and bars are hidden from assistive tech", () => {
    const { container } = render(<Intuition252 values={values} />);
    const lists = container.querySelectorAll("ol.u252-rows");
    expect(lists).toHaveLength(2);
    for (const ol of lists) {
      expect(ol).toHaveAttribute("role", "list");
      expect(ol.getAttribute("aria-labelledby")).toBeTruthy();
      expect(ol.querySelectorAll("li")).toHaveLength(7);
      for (const svg of ol.querySelectorAll("svg")) expect(svg).toHaveAttribute("aria-hidden", "true");
    }
    expect(screen.getByText("By distance")).toBeInTheDocument();
    expect(screen.getByText("shorter bar is closer")).toBeInTheDocument();
    expect(screen.getByText("longer bar is closer")).toBeInTheDocument();
  });
});

describe("See figure: SeeIt stepper over the table and number lines", () => {
  const steps = subject.seeIt.steps;
  const See = () => <SeeIt steps={steps} Figure={See252} values={values} label="Boy against girl and queen" />;
  const next = () => fireEvent.click(screen.getByRole("button", { name: "Next" }));
  const back = () => fireEvent.click(screen.getByRole("button", { name: "Back" }));
  const caption = () => document.querySelector(".seeit-caption").textContent;
  const marked = (c) => [...c.querySelectorAll("td[data-highlight]")].map((td) => td.textContent.trim());
  const marks = (c) => c.querySelectorAll(".u252s-mark").length;

  it("step 1: girl distance is computed; girl cosine and queen cells show a pending mark for screen readers", () => {
    const { container } = render(<See />);
    expect(caption()).toBe(
      "Boy against girl: the gaps are [-8, 0, 0], their squares add up to 64, so the distance is 8.",
    );
    expect(marked(container)).toEqual(["Marked 8"]);
    expect(container.querySelectorAll("td[data-highlight]")).toHaveLength(1);
    expect(container.querySelectorAll(".sr-only").length).toBeGreaterThan(0);
    expect(screen.getAllByText("not computed yet").length).toBeGreaterThanOrEqual(3);
    expect(marks(container)).toBe(1);
  });

  it("steps through all five captions, with the highlighted cell and the marker count per step", () => {
    const { container } = render(<See />);
    const expectedMarks = [1, 2, 3, 4, 4];
    for (let i = 0; i < 5; i++) {
      expect(screen.getByText(`Step ${i + 1} of 5`)).toBeInTheDocument();
      expect(marks(container), `marks at step ${i}`).toBe(expectedMarks[i]);
      if (i < 4) next();
    }
    expect(screen.getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
  });

  it("the highlighted cell moves through girl-distance, queen-distance, girl-cosine, queen-cosine, and none at the end", () => {
    const { container } = render(<See />);
    const rowLabel = (td) => td.closest("tr").querySelector("th").textContent;
    const colIndex = (td) => [...td.parentElement.children].indexOf(td);
    const where = () => {
      const td = container.querySelector("td[data-highlight]");
      return td ? [rowLabel(td), container.querySelectorAll("thead th")[colIndex(td)].textContent] : null;
    };
    expect(where()).toEqual(["girl", "Distance to boy"]);
    next();
    expect(where()).toEqual(["queen", "Distance to boy"]);
    next();
    expect(where()).toEqual(["girl", "Cosine with boy"]);
    next();
    expect(where()).toEqual(["queen", "Cosine with boy"]);
    next();
    expect(where()).toBeNull();
  });

  it("the verdict sentence and the closer rings appear only on the last step", () => {
    const { container } = render(<See />);
    for (let i = 0; i < 4; i++) {
      expect(container.querySelector(".u252s-result"), `step ${i}`).toBeNull();
      expect(container.querySelectorAll(".u252s-ring"), `step ${i}`).toHaveLength(0);
      next();
    }
    expect(container.querySelector(".u252s-result")).toBeInTheDocument();
  });

  it("the end state names both verdicts and rings the closer marker", () => {
    const { container } = render(<See />);
    for (let i = 0; i < 4; i++) next();
    expect(caption()).toBe("Compare: of these two words, distance picks girl (8 against 11.7473) and cosine picks queen (0.9086 against 0.6163).");
    expect(container.querySelector(".u252s-result").textContent).toBe("Of these two words, girl is closer by distance and queen is closer by cosine.");
    expect(container.querySelectorAll(".u252s-ring")).toHaveLength(2);
    expect([...container.querySelectorAll(".u252s-svg text")].map((t) => t.textContent).filter((t) => t.includes("closer"))).toEqual([
      "girl 8, closer",
      "queen 0.9086, closer",
    ]);
  });

  it("animate=false shows the end state directly, with no motion and no pending marks", () => {
    const { container } = render(<See252 step={4} values={values} animate={false} />);
    expect(container.querySelector(".u252s-result")).toBeInTheDocument();
    expect(container.querySelectorAll(".u252s-pending")).toHaveLength(0);
  });

  it("the table is a real table with column headers, a sr-only corner, and no empty data cell", () => {
    const { container } = render(<See252 step={4} values={values} />);
    const table = container.querySelector("table.matrix");
    expect(table).toBeInTheDocument();
    expect(table.querySelector("caption").textContent).toBe("Boy = [1, 2, 1] against girl and queen");
    const heads = [...table.querySelectorAll("thead th")];
    expect(heads[0].querySelector(".sr-only").textContent).toBe("Word");
    expect(heads.slice(1).map((th) => th.getAttribute("scope"))).toEqual(["col", "col", "col", "col", "col"]);
    for (const th of table.querySelectorAll("tbody th")) expect(th.getAttribute("scope")).toBe("row");
    for (const td of table.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("the number lines are hidden from assistive tech; the table carries every printed value", () => {
    const { container } = render(<See252 step={4} values={values} />);
    for (const svg of container.querySelectorAll("svg")) expect(svg).toHaveAttribute("aria-hidden", "true");
    const cells = [...container.querySelectorAll("tbody td")].map((td) => td.textContent.trim());
    expect(cells).toContain("8"); // whole numbers print plain
    expect(cells.join(" ")).toContain("11.7473");
    expect(cells.join(" ")).toContain("0.6163");
    expect(cells.join(" ")).toContain("0.9086");
  });

  it("every printed number at every step is a real number string", () => {
    const { container } = render(<See />);
    for (let i = 0; i < 5; i++) {
      const cells = [...container.querySelectorAll("tbody td")].filter((td) => !td.querySelector(".u252s-pending")).map((td) => td.textContent.trim().replace(/^Marked /, ""));
      expect(cells.length).toBeGreaterThanOrEqual(7);
      for (const t of cells) expect(t, `step ${i}`).toMatch(/^-?\d+(\.\d+)?$/);
      for (const t of container.querySelectorAll(".u252s-svg text")) expect(t.textContent, `step ${i}`).not.toMatch(BLANK_TEXT);
      if (i < 4) next();
    }
  });

  it("number-line labels are 15 viewbox units, which is at least 10 CSS px when the svg is 222px wide (320px screen)", () => {
    for (const cls of ["u252s-text", "u252s-faint"]) {
      const px = Number(new RegExp(`\\.${cls} \\{[^}]*font-size: (\\d+)px`).exec(css)[1]);
      expect((px * 222) / 320, cls).toBeGreaterThanOrEqual(10);
    }
  });
});
