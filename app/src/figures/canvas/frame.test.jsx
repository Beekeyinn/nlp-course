import { createRef } from "react";
import { render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Fallback, Frame } from "./Frame.jsx";

// jsdom has no layout: clientWidth and scrollWidth are stubbed so useOverflow can see a sideways overflow.
const stubLayout = ({ clientWidth, scrollWidth }) => {
  const orig = Object.getOwnPropertyDescriptors(Element.prototype);
  Object.defineProperty(Element.prototype, "clientWidth", { configurable: true, get: () => clientWidth });
  Object.defineProperty(Element.prototype, "scrollWidth", { configurable: true, get: () => scrollWidth });
  return () => {
    for (const k of ["clientWidth", "scrollWidth"]) {
      if (orig[k]) Object.defineProperty(Element.prototype, k, orig[k]);
      else delete Element.prototype[k];
    }
  };
};

let restore = () => {};
afterEach(() => {
  restore();
  restore = () => {};
});

const base = { label: "Loss chart", caption: "Each point is one update." };

describe("Frame: DOM twin of a canvas figure", () => {
  it("is a named figure with a visible caption", () => {
    render(<Frame {...base}>picture</Frame>);
    const fig = screen.getByRole("figure", { name: "Loss chart" });
    expect(within(fig).getByText("Each point is one update.").tagName).toBe("FIGCAPTION");
  });

  it("puts the canvas slot inside the stage and passes stage props to it", () => {
    render(
      <Frame {...base} stage={{ role: "group", tabIndex: 0, "aria-label": "Loss chart. Left and Right arrows change the step." }}>
        <span>picture</span>
      </Frame>,
    );
    const group = screen.getByRole("group", { name: "Loss chart. Left and Right arrows change the step." });
    expect(group).toHaveAttribute("tabindex", "0");
    expect(group).toHaveClass("gfx-stage");
    expect(within(group).getByText("picture")).toBeInTheDocument();
  });

  it("renders no stage role when no stage props are given", () => {
    render(<Frame {...base}>picture</Frame>);
    expect(screen.queryByRole("group")).toBeNull();
    const stage = screen.getByText("picture"); // the text node sits directly in the stage box
    expect(stage).toHaveClass("gfx-stage");
    expect(stage).not.toHaveAttribute("tabindex");
  });

  it("renders the controls slot between the stage and the text", () => {
    render(<Frame {...base} controls={<button type="button">Next step</button>}>picture</Frame>);
    expect(screen.getByRole("button", { name: "Next step" })).toBeInTheDocument();
  });

  it("prints the describe text and the legend values in words", () => {
    render(
      <Frame
        {...base}
        describe="Step 2: weight 0.5, loss 6.25."
        legend={[
          { id: "loss", label: "Loss", value: "6.25", swatch: "--c-q", shape: "dot" },
          { id: "w", label: "Weight", value: "0.5", swatch: "--c-k", shape: "bar" },
        ]}
      >
        picture
      </Frame>,
    );
    expect(screen.getByText("Step 2: weight 0.5, loss 6.25.")).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Loss chart, values" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Loss6.25");
    expect(items[1]).toHaveTextContent("Weight0.5");
  });

  it("swatches are decorative and carry their shape and token", () => {
    render(
      <Frame {...base} legend={[{ id: "loss", label: "Loss", value: "6.25", swatch: "--c-q", shape: "dot" }]}>
        picture
      </Frame>,
    );
    const swatch = document.querySelector(".gfx-swatch");
    expect(swatch).toHaveAttribute("aria-hidden", "true");
    expect(swatch).toHaveAttribute("data-shape", "dot");
    expect(swatch.style.getPropertyValue("--swatch")).toBe("var(--c-q)");
  });

  it("renders no legend list when the legend is empty", () => {
    render(<Frame {...base} legend={[]}>picture</Frame>);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("shows a note with role note when one is given", () => {
    render(<Frame {...base} note="The drawing is not available here.">picture</Frame>);
    expect(screen.getByRole("note")).toHaveTextContent("The drawing is not available here.");
  });

  it("puts the status in a polite live region that is visually hidden", () => {
    render(<Frame {...base} status="Step 3 of 8. Loss 0.5.">picture</Frame>);
    const live = document.querySelector('[aria-live="polite"]');
    expect(live).toHaveTextContent("Step 3 of 8. Loss 0.5.");
    expect(live).toHaveClass("sr-only");
  });

  it("attaches rootRef to the figure element", () => {
    const ref = createRef();
    render(<Frame {...base} rootRef={ref}>picture</Frame>);
    expect(ref.current).toBe(screen.getByRole("figure", { name: "Loss chart" }));
  });

  it("names the text region and makes it keyboard-focusable only while it scrolls sideways", () => {
    restore = stubLayout({ clientWidth: 300, scrollWidth: 520 });
    render(<Frame {...base} describe="A long line of values.">picture</Frame>);
    const region = screen.getByRole("group", { name: "Loss chart (scrolls sideways)" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveClass("gfx-body");
  });

  it("does not name the text region when nothing overflows", () => {
    restore = stubLayout({ clientWidth: 300, scrollWidth: 300 });
    render(<Frame {...base} describe="Short.">picture</Frame>);
    expect(screen.queryByRole("group", { name: /scrolls sideways/ })).toBeNull();
  });

  it("an empty status leaves the live region empty", () => {
    render(<Frame {...base} status="">picture</Frame>);
    expect(document.querySelector('[aria-live="polite"]').textContent).toBe("");
  });

  it("the note comes before the stage in the DOM, so a plain figure reads its reason before the plain twin", () => {
    render(
      <Frame {...base} note="The drawing is not available here.">
        <span>picture</span>
      </Frame>,
    );
    const note = screen.getByRole("note");
    const stage = document.querySelector(".gfx-stage");
    expect(note.compareDocumentPosition(stage) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe("Frame: the plain twin (Fallback)", () => {
  it("is a named, focusable group only while it scrolls sideways", () => {
    restore = stubLayout({ clientWidth: 300, scrollWidth: 520 });
    render(
      <Fallback label="Loss chart">
        <table>
          <caption>Loss by step</caption>
        </table>
      </Fallback>,
    );
    const region = screen.getByRole("group", { name: "Loss chart, plain version (scrolls sideways)" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveClass("gfx-fallback");
    expect(within(region).getByRole("table", { name: "Loss by step" })).toBeInTheDocument();
  });

  it("while it fits, it is not a group and takes no focus stop", () => {
    restore = stubLayout({ clientWidth: 300, scrollWidth: 300 });
    render(
      <Fallback label="Loss chart">
        <p>Short values.</p>
      </Fallback>,
    );
    expect(screen.queryByRole("group")).toBeNull();
    const box = screen.getByText("Short values.").parentElement;
    expect(box).toHaveClass("gfx-fallback");
    expect(box).not.toHaveAttribute("tabindex");
  });

  it("the note and the plain twin both render in a plain figure, note first", () => {
    restore = stubLayout({ clientWidth: 300, scrollWidth: 300 });
    render(
      <Frame {...base} note="The drawing is not available here." status="">
        <Fallback label="Loss chart">
          <p>Plain values.</p>
        </Fallback>
      </Frame>,
    );
    const note = screen.getByRole("note");
    const plain = document.querySelector(".gfx-fallback");
    expect(note.compareDocumentPosition(plain) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe("Frame: hosted root, legend words and status", () => {
  it("hosted: the root is a div group named by the label, with a paragraph caption and no figure", () => {
    render(<Frame {...base} hosted>picture</Frame>);
    expect(screen.queryByRole("figure")).toBeNull();
    const group = screen.getByRole("group", { name: "Loss chart" });
    expect(group.tagName).toBe("DIV");
    expect(within(group).getByText("Each point is one update.").tagName).toBe("P");
  });

  it("the legend is a named list, and each row says its kind in a hidden word from its shape", () => {
    render(
      <Frame
        {...base}
        legend={[
          { id: "q", label: "q", value: "(1, 0)", swatch: "--c-q", shape: "bar" },
          { id: "p", label: "p", value: "(0, 1)", swatch: "--c-k", shape: "dot" },
        ]}
      >
        picture
      </Frame>,
    );
    const items = within(screen.getByRole("list", { name: "Loss chart, values" })).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("vector, q(1, 0)");
    expect(items[1]).toHaveTextContent("point, p(0, 1)");
    expect(items[0].querySelector(".sr-only")).toHaveTextContent("vector,");
  });

  it("kind overrides the shape's word, and kind '' says no word for that row", () => {
    render(
      <Frame
        {...base}
        legend={[
          { id: "s", label: "Series", value: "9", swatch: "--ink", shape: "dot", kind: "series" },
          { id: "a", label: "Axes", value: "x axis x", swatch: "--ink-muted", shape: "bar", kind: "" },
        ]}
      >
        picture
      </Frame>,
    );
    const items = within(screen.getByRole("list", { name: "Loss chart, values" })).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("series, Series9");
    expect(items[0].querySelector(".sr-only")).toHaveTextContent("series,");
    expect(items[1].querySelector(".sr-only")).toBeNull();
    expect(items[1]).toHaveTextContent("Axesx axis x");
  });

  it("a repeated status with a new statusKey is a new live node, so it is spoken again", () => {
    const { rerender } = render(<Frame {...base} status="Step 3 of 8." statusKey={1}>picture</Frame>);
    const first = document.querySelector('[aria-live="polite"] span');
    rerender(<Frame {...base} status="Step 3 of 8." statusKey={2}>picture</Frame>);
    const second = document.querySelector('[aria-live="polite"] span');
    expect(second).toHaveTextContent("Step 3 of 8.");
    expect(second).not.toBe(first);
  });

  it("the same status with the same statusKey keeps its node, so it is not spoken twice", () => {
    const { rerender } = render(<Frame {...base} status="Step 3 of 8." statusKey={1}>picture</Frame>);
    const first = document.querySelector('[aria-live="polite"] span');
    rerender(<Frame {...base} status="Step 3 of 8." statusKey={1}>picture</Frame>);
    expect(document.querySelector('[aria-live="polite"] span')).toBe(first);
  });
});

const CSS = "./canvas.css";
describe("canvas.css: touch, size and disabled look", () => {
  // The file name is a variable: vitest rewrites new URL(<literal>, import.meta.url) to an http asset URL.
  const css = () => readFileSync(fileURLToPath(new URL(CSS, import.meta.url)), "utf8");

  it("the 3D view pans on a vertical swipe and pinch-zooms the page (touch-action)", () => {
    expect(css()).toMatch(/\.gfx-view \{[^}]*touch-action: pan-y pinch-zoom/);
  });

  it("the Konva box sets no touch-action: the view above is the only touch surface", () => {
    expect(css()).not.toMatch(/\.gfx-box \{[^}]*touch-action/);
  });

  it("the view is capped at min(70vh, 36rem) tall", () => {
    expect(css()).toMatch(/\.gfx-view \{[^}]*max-height: min\(70vh, 36rem\)/);
  });

  it("a loading placeholder in the stage has the same cap, so it does not jump on load", () => {
    expect(css()).toMatch(/\.gfx-stage > \.gfx-loading \{[^}]*max-height: min\(70vh, 36rem\)/);
  });

  it("the note's focus ring sits inside its box (negative outline-offset)", () => {
    expect(css()).toMatch(/\.gfx-note:focus-visible \{[^}]*outline-offset: calc\(var\(--ring-w\) \* -1\)/);
  });

  it("the plain twin scrolls sideways inside its own box, never the page", () => {
    expect(css()).toMatch(/\.gfx-fallback \{[^}]*overflow-x: auto/);
  });

  it("an aria-disabled step control looks disabled (muted text, line border)", () => {
    expect(css()).toMatch(/\.gfx \.ctl\[aria-disabled="true"\] \{[^}]*color: var\(--ink-muted\)/);
    expect(css()).toMatch(/\.gfx \.ctl\[aria-disabled="true"\] \{[^}]*border-color: var\(--line\)/);
  });
});
