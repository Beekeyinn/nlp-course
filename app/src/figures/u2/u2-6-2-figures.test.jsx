// 2.6.2 figures through their real components: Intuition (share slider, number box, sense bars, re-ranked neighbours, live line) and See (five-box two-lane Flow in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u2-6-2.js";
import { subject } from "../../../../js/units/u2/text/u2-6-2.js";
import { BLANK_TEXT, PLAIN_NAME, notReal } from "../../test/figure-numbers.js";
import Intuition262 from "./u2-6-2-intuition.jsx";
import See262 from "./u2-6-2-see.jsx";

const { values } = bind(subject);
const slider = () => screen.getByRole("slider", { name: "Finance share of the vector (percent)" });
const number = () => screen.getByRole("spinbutton", { name: "Finance share as a number" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const senseRows = (c) => [...c.querySelectorAll("ul.u262-bars li")].map((li) => [li.querySelector(".u262-key").textContent, li.querySelector(".u262-val").textContent]);
const wordRows = (c) => [...c.querySelectorAll("ol.u262-bars li")].map((li) => [li.querySelector(".u262-key").textContent, li.querySelector(".u262-val").textContent]);
const mixLine = (c) => c.querySelector(".u262-mix").textContent;

// Reference values for the independent check: re-ranked neighbours at each share, from the core (see report).
const RANK_AT = {
  0: [["river", "0.9925"], ["shore", "0.9552"], ["tree", "0.4951"], ["money", "0.0000"], ["loan", "0.0000"]],
  50: [["river", "0.7018"], ["loan", "0.6931"], ["shore", "0.6754"], ["money", "0.6715"], ["tree", "0.3501"]],
  100: [["loan", "0.9802"], ["money", "0.9497"], ["river", "0.0000"], ["shore", "0.0000"], ["tree", "0.0000"]],
};

describe("Intuition figure: share slider and number box", () => {
  it("renders with no console error and starts at 50 percent, the typed 50-50", () => {
    const errors = vi.spyOn(console, "error");
    const { container } = render(<Intuition262 values={values} />);
    expect(slider()).toHaveValue("50");
    expect(number()).toHaveValue(50);
    expect(mixLine(container)).toBe("Finance 50 percent, river 50 percent");
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it("the sense bars print the cosines 0.7071 and 0.7071 at 50 percent", () => {
    const { container } = render(<Intuition262 values={values} />);
    expect(senseRows(container)).toEqual([
      ["Finance sense", "0.7071"],
      ["River sense", "0.7071"],
    ]);
  });

  it("the neighbour list is ranked by the core at 50 percent: river, loan, shore, money, tree", () => {
    const { container } = render(<Intuition262 values={values} />);
    expect(wordRows(container)).toEqual(RANK_AT[50].map(([w, v], i) => [`${i + 1}. ${w}`, v]));
  });

  it("the ranking matches the core at 0 and 100 percent, with the exact-zero ties in input order", () => {
    const { container } = render(<Intuition262 values={values} />);
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(wordRows(container)).toEqual(RANK_AT[0].map(([w, v], i) => [`${i + 1}. ${w}`, v]));
    expect(senseRows(container)).toEqual([
      ["Finance sense", "0.0000"],
      ["River sense", "1.0000"],
    ]);
    fireEvent.change(slider(), { target: { value: "100" } });
    expect(wordRows(container)).toEqual(RANK_AT[100].map(([w, v], i) => [`${i + 1}. ${w}`, v]));
    expect(senseRows(container)).toEqual([
      ["Finance sense", "1.0000"],
      ["River sense", "0.0000"],
    ]);
  });

  it("the ranking at 25 percent matches the core (river, shore, money tie-free)", () => {
    const { container } = render(<Intuition262 values={values} />);
    fireEvent.change(slider(), { target: { value: "25" } });
    expect(wordRows(container).map(([w, v]) => [w.replace(/^\d\. /, ""), v])).toEqual([
      ["river", "0.9416"],
      ["shore", "0.9061"],
      ["tree", "0.4696"],
      ["loan", "0.3100"],
      ["money", "0.3003"],
    ]);
  });

  it("the number box and the slider move together, and the line names the finance and river shares", () => {
    const { container } = render(<Intuition262 values={values} />);
    fireEvent.change(number(), { target: { value: "75" } });
    expect(slider()).toHaveValue("75");
    expect(mixLine(container)).toBe("Finance 75 percent, river 25 percent");
    expect(senseRows(container)[0][1]).toBe("0.9487");
    expect(senseRows(container)[1][1]).toBe("0.3162");
  });

  it("Shift with an arrow key moves the slider by 10 and clamps at 0 and 100", async () => {
    const user = userEvent.setup();
    render(<Intuition262 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("60");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("0");
    fireEvent.change(slider(), { target: { value: "95" } });
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("100");
  });

  it("Shift with an arrow key in the number box moves by 10", async () => {
    const user = userEvent.setup();
    render(<Intuition262 values={values} />);
    number().focus();
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(number()).toHaveValue(40);
    expect(slider()).toHaveValue("40");
  });

  it("an out-of-range entry shows an alert, keeps the last good value, and blur clears the alert", () => {
    const { container } = render(<Intuition262 values={values} />);
    fireEvent.change(number(), { target: { value: "120" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a whole number from 0 to 100. The figure keeps the last good value.");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/whole number from 0 to 100/);
    expect(slider()).toHaveValue("50");
    expect(mixLine(container)).toBe("Finance 50 percent, river 50 percent");
    fireEvent.blur(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).toHaveValue(50);
  });

  it("a fraction is an invalid entry, and an emptied number box is not an error", () => {
    render(<Intuition262 values={values} />);
    fireEvent.change(number(), { target: { value: "12.5" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(slider()).toHaveValue("50");
    fireEvent.change(number(), { target: { value: "" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid", "true");
  });

  it("the live region speaks the full sentence after a keyboard change, with the closest word", async () => {
    const user = userEvent.setup();
    render(<Intuition262 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(liveText()).toBe("Finance share 60 percent. Cosine with the finance sense 0.8321, with the river sense 0.5547. Closest word loan at 0.8155.");
  });

  it("during a pointer drag the live region waits for pointerup, then speaks the final value", () => {
    render(<Intuition262 values={values} />);
    const before = liveText();
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "30" } });
    fireEvent.change(slider(), { target: { value: "35" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(window);
    expect(liveText()).toContain("Finance share 35 percent.");
  });

  it("a drag released outside the slider (pointercancel on window) still speaks", () => {
    render(<Intuition262 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "80" } });
    fireEvent.pointerCancel(window);
    expect(liveText()).toContain("Finance share 80 percent.");
  });

  it("keyboard focus on the number box, then a mouse drag of the slider: silent until pointerup", () => {
    render(<Intuition262 values={values} />);
    number().focus();
    fireEvent.pointerDown(slider());
    fireEvent.blur(number()); // focus moves to the slider on mousedown
    slider().focus();
    const before = liveText();
    fireEvent.change(slider(), { target: { value: "20" } });
    fireEvent.change(slider(), { target: { value: "25" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(slider());
    expect(liveText()).toContain("Finance share 25 percent.");
  });

  it("a key press ends a drag, so the next change speaks; blur of the slider alone does not settle, the window blur does", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Intuition262 values={values} />);
    fireEvent.pointerDown(slider());
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(liveText()).toContain("Finance share 60 percent.");
    fireEvent.change(slider(), { target: { value: "65" } });
    expect(liveText()).toContain("Finance share 65 percent.");
    fireEvent.pointerUp(slider());
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "10" } });
    fireEvent.blur(slider());
    expect(liveText()).toContain("Finance share 65 percent.");
    fireEvent.blur(window);
    expect(liveText()).toContain("Finance share 10 percent.");
    fireEvent.pointerUp(slider());
  });

  it("every printed number is a real number string at every share from 0 to 100, and the controls have plain names", () => {
    const { container } = render(<Intuition262 values={values} />);
    expect(slider()).toHaveAccessibleName(PLAIN_NAME);
    expect(number()).toHaveAccessibleName(PLAIN_NAME);
    for (let p = 0; p <= 100; p += 5) {
      fireEvent.change(slider(), { target: { value: String(p) } });
      expect(notReal(container, ".u262-val"), `share ${p}`).toEqual([]);
      expect(container.querySelectorAll(".u262-val")).toHaveLength(7);
      expect(container.querySelector(".u262-mix").textContent).toBe(`Finance ${p} percent, river ${100 - p} percent`);
      expect(container.textContent, `share ${p}`).not.toMatch(BLANK_TEXT);
      expect(liveText(), `share ${p}`).not.toMatch(/NaN|undefined|null|Infinity/);
    }
  });

  it("the bars and lists are real lists with names, and the bar SVGs are hidden from AT", () => {
    const { container } = render(<Intuition262 values={values} />);
    expect(screen.getByRole("list", { name: "Cosine of the blend with each sense" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Neighbour words, closest first" })).toBeInTheDocument();
    for (const svg of container.querySelectorAll("svg.u262-svg")) expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  it("every bar prints its number as text (no colour-only meaning)", () => {
    const { container } = render(<Intuition262 values={values} />);
    for (const li of container.querySelectorAll("li.u262-bar")) expect(li.querySelector(".u262-val").textContent).toMatch(/^-?\d\.\d{4}$/);
  });
});

describe("See figure: two-lane Flow", () => {
  const STAGES = ["Senses", "Blend", "Neighbours", "Average", "Compare"];
  const PACKETS = ["2 × 4 numbers", "1 × 4 numbers", "1 × 6 numbers"];
  // Box and arrow lit at each step (step 0 lights only the first box).
  const ACTIVE_PACKET = [null, "2 × 4 numbers", "1 × 4 numbers", null, "1 × 6 numbers"];
  const OPS = ["2 vectors", "one vector", "5 words", "kick + bucket", "mean vs die"];
  const OUTS = ["cos 0", "cos 0.7071 to each", "river first, 0.7018", "mean of kick, bucket", "cos 0 with die"];

  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
  const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;

  it("is a group named for the figure, with the five boxes in reading order", () => {
    render(<See262 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "One static vector for two senses, then the mean of an idiom" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
  });

  it("lane 1 (Senses, Blend, Neighbours) sits on one row and lane 2 (Average, Compare) on a second row below it", () => {
    render(<See262 step={0} values={values} animate={false} />);
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const pos = nodes.map((n) => {
      const m = /translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(n.style.transform);
      return { x: Number(m[1]), y: Number(m[2]), w: Number(n.style.width.replace("px", "")) };
    });
    // Flow adds an 8 px pad to every box: compare offsets from the first box, not absolute positions.
    const dy = pos.map((p) => p.y - pos[0].y);
    const dx = pos.map((p) => p.x - pos[0].x);
    expect(dy).toEqual([0, 0, 0, 110, 110]);
    expect(dx).toEqual([0, 290, 580, 0, 290]);
    expect(pos.every((p) => p.w === 160)).toBe(true);
  });

  it("no two boxes overlap: the lanes are 110 apart and a box is 64 tall", () => {
    render(<See262 step={0} values={values} animate={false} />);
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const rects = nodes.map((n) => {
      const m = /translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(n.style.transform);
      return { x: Number(m[1]), y: Number(m[2]), w: 160, h: 64 };
    });
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        const a = rects[i];
        const b = rects[j];
        const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        expect(apart, `${STAGES[i]} vs ${STAGES[j]}`).toBe(true);
      }
    }
  });

  it("draws the three packet labels, each on its arrow, and three arrows", () => {
    render(<See262 step={0} values={values} animate={false} />);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(3);
  });

  it("at each step the current box is aria-current and only the arrow into it lights with its packet", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See262 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual([STAGES[s]]);
      const lit = packets().filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent);
      expect(lit, `step ${s} packets`).toEqual(ACTIVE_PACKET[s] ? [ACTIVE_PACKET[s]] : []);
      expect(litEdges(), `step ${s} arrows`).toBe(ACTIVE_PACKET[s] ? 1 : 0);
      unmount();
    }
  });

  it("a box shows its operation until its step, then its live result", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See262 step={s} values={values} animate={false} />);
      const expected = OPS.map((op, i) => (s >= i ? OUTS[i] : op));
      expect(subs(), `step ${s}`).toEqual(expected);
      unmount();
    }
  });

  it("opening the Blend box shows its live maths; Escape closes it and returns focus to the box", async () => {
    // jsdom does not load figures.css, where .flow-box re-enables pointer events over xyflow's inherited none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See262 step={1} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Blend/ });
    await user.click(box);
    const dialog = screen.getByRole("dialog", { name: "Blend" });
    expect(dialog.textContent).toContain("0.5");
    expect(dialog.textContent).toContain("= 0.7071");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("the Neighbours dialog lists the five cosines in the core ranking order (river first)", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See262 step={2} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Neighbours/ }));
    const dialog = screen.getByRole("dialog", { name: "Neighbours" });
    expect(dialog.textContent).toContain("= 0.7018");
    expect(dialog.textContent).toContain("= 0.3501");
  });

  it("the Average and Compare dialogs show the idiom mean and its cosines", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See262 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Compare/ }));
    const dialog = screen.getByRole("dialog", { name: "Compare" });
    expect(dialog.textContent).toContain("= 0");
    expect(dialog.textContent).toContain("= 0.7071");
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: /Average/ }));
    expect(screen.getByRole("dialog", { name: "Average" }).textContent).toContain("[0.5, 0.5, 0, 0, 0, 0]");
  });

  it("no maths label in any dialog leaks raw TeX (a backslash in an accessible name)", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See262 step={4} values={values} animate={false} />);
    for (const name of [/Neighbours/, /Blend/, /Compare/]) {
      await user.click(screen.getByRole("button", { name }));
      const dialog = screen.getByRole("dialog");
      for (const m of dialog.querySelectorAll('[role="math"]')) {
        expect(m.getAttribute("aria-label") ?? "", name.source).not.toMatch(/\\/);
      }
      await user.keyboard("{Escape}");
    }
  });

  it("SeeIt walks the five steps with captions filled by the bound values, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See262} values={values} label="One static vector for two senses, step by step" />);
    const captions = [];
    for (let i = 0; i < 5; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 5`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 4) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toBe("Two senses of one word, finance and river, have cosine 0: they share no features.");
    expect(captions[2]).toBe("Ranked by cosine with the blend, river comes first at 0.7018 and tree last at 0.3501.");
    expect(captions[4]).toBe("The mean has cosine 0 with die, so the parts alone do not give the meaning of the phrase.");
  });

  it("SeeIt: Back is disabled on the first step and the arrow keys step the figure", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See262} values={values} label="One static vector for two senses, step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(current()).toEqual(["Neighbours"]);
    await user.keyboard("{ArrowLeft}");
    expect(current()).toEqual(["Blend"]);
  });
});

describe("animate=false shows the end state", () => {
  it("SeeIt with animate off on step 4 shows every box at its live result", () => {
    render(<See262 step={4} values={values} animate={false} />);
    const subs = [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
    expect(subs).toEqual(["cos 0", "cos 0.7071 to each", "river first, 0.7018", "mean of kick, bucket", "cos 0 with die"]);
    expect(document.querySelector('.flow-box[aria-current="step"] .flow-label').textContent).toBe("Compare");
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(1);
  });
});

pointerAnnounceSuite(() => render(<Intuition262 values={values} />));
emptyDraftSuite(() => render(<Intuition262 values={values} />));
