// 3.4.2 beam panel through its real component, with the real bind() output.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u3/text/u3-4-2.js";
import { bind } from "../../subjects/u3-4-2.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { BLANK_TEXT, PLAIN_NAME } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import Beam342 from "./u3-4-2-beam.jsx";
import Intuition342 from "./u3-4-2-intuition.jsx";

const { values } = bind(subject);
afterEach(cleanup);

const rowsOf = (name) => within(screen.getByRole("table", { name })).getAllByRole("row").slice(1).map((r) => [...r.children].map((c) => c.textContent.replace(/\s+/g, " ").trim()));
const live = (c) => c.querySelector('[aria-live="polite"]').textContent;

describe("beam panel", () => {
  it("step 1 at width 2 keeps both first tokens; step 2 keeps We are 0.3600 and I am 0.2400 and drops the rest", () => {
    render(<Beam342 values={values} />);
    expect(rowsOf("Step 1: sentences scored, best first")).toEqual([
      ["I", "0.6000", "Kept"],
      ["We", "0.4000", "Kept"],
    ]);
    expect(rowsOf("Step 2: sentences scored, best first")).toEqual([
      ["We are", "Marked 0.3600", "Kept"],
      ["I am", "0.2400", "Kept"],
      ["I was", "0.2100", "Dropped"],
      ["I <EOS>", "0.1500", "Dropped"],
      ["We were", "0.0240", "Dropped"],
      ["We <EOS>", "0.0160", "Dropped"],
    ]);
  });

  it("width 1 is greedy: the beam answer equals the greedy one, I am 0.2400", () => {
    render(<Beam342 values={values} />);
    fireEvent.change(screen.getByRole("slider", { name: "Beam width" }), { target: { value: "1" } });
    const cmp = rowsOf("Greedy decoding and beam search compared");
    expect(cmp[2]).toEqual(["Sentence found", "I am", "I am"]);
    expect(cmp[3]).toEqual(["Its probability", "0.2400", "0.2400"]);
    expect(rowsOf("Step 1: sentences scored, best first")[1]).toEqual(["We", "0.4000", "Dropped"]);
  });

  it("width 2 compares I am 0.2400 with We are 0.3600; width 3 also keeps I was", () => {
    render(<Beam342 values={values} />);
    let cmp = rowsOf("Greedy decoding and beam search compared");
    expect(cmp[0]).toEqual(["Sentences kept per step", "1", "2"]);
    expect(cmp[2]).toEqual(["Sentence found", "I am", "We are"]);
    expect(cmp[3]).toEqual(["Its probability", "0.2400", "0.3600"]);
    fireEvent.change(screen.getByRole("spinbutton", { name: "Beam width as a number" }), { target: { value: "3" } });
    cmp = rowsOf("Greedy decoding and beam search compared");
    expect(cmp[1]).toEqual(["Forward passes per step", "1", "3"]);
    expect(rowsOf("Step 2: sentences scored, best first")[2]).toEqual(["I was", "0.2100", "Kept"]);
  });

  it("the comparison table has a caption and names its columns by the chosen width", () => {
    render(<Beam342 values={values} />);
    const table = screen.getByRole("table", { name: "Greedy decoding and beam search compared" });
    expect(within(table).getAllByRole("columnheader").map((h) => h.textContent.trim())).toEqual(["Criterion", "Greedy", "Beam search, width 2"]);
  });

  it("the slider has a plain name and the live summary reads both answers", () => {
    const { container } = render(<Beam342 values={values} />);
    for (const el of [screen.getByRole("slider"), screen.getByRole("spinbutton")]) expect(el).toHaveAccessibleName(PLAIN_NAME);
    expect(live(container)).toBe("Beam width 2. Greedy: I am, probability 0.2400. Beam: We are, probability 0.3600.");
    expect(container.textContent).not.toMatch(BLANK_TEXT);
  });

  it("without a table it says so and prints nothing broken", () => {
    const { container } = render(<Beam342 values={{}} />);
    expect(container.textContent).toBe("The decoding table is not available.");
  });

  it("sits under the context-size panel in the 3.4.2 Intuition figure", () => {
    render(<Intuition342 values={values} />);
    expect(screen.getByRole("group", { name: "Greedy decoding and beam search on a small table" })).toBeInTheDocument();
  });
});

pointerAnnounceSuite(() => render(<Beam342 values={values} />));
emptyDraftSuite(() => render(<Beam342 values={values} />));
