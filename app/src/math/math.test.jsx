import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { act, render, screen, waitFor } from "@testing-library/react";
import { computeAccessibleName } from "dom-accessibility-api";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { speakTex, stackFormula } from "../../../js/shared/mathtext-core.js";
import { Formula } from "./Formula.jsx";
import { glueRanges, MathText, renderTex } from "./MathText.jsx";

const here = dirname(fileURLToPath(import.meta.url));
const cssText = readFileSync(resolve(here, "math.css"), "utf8");

const mathNodes = (root) => root.querySelectorAll("[role='math']");

// math.css parsed without comments: each rule -> its selectors and [prop, value] pairs.
const cssRules = [...cssText.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
  selectors: m[1].split(",").map((s) => s.trim()),
  decls: m[2]
    .split(";")
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => {
      const i = d.indexOf(":");
      return [d.slice(0, i).trim(), d.slice(i + 1).trim()];
    }),
}));

/** Last value of prop in the rules whose selector list contains selector exactly. */
function cssValue(selector, prop) {
  const hits = cssRules
    .filter((r) => r.selectors.includes(selector))
    .flatMap((r) => r.decls)
    .filter(([p]) => p === prop);
  return hits.length ? hits[hits.length - 1][1] : undefined;
}

/** ResizeObserver stub: records every instance, its observed elements and disconnect calls. */
function makeObserverStub(log) {
  return class {
    constructor(cb) {
      this.cb = cb;
      this.observed = [];
      this.disconnected = false;
      log.push(this);
    }
    observe(el) {
      this.observed.push(el);
    }
    unobserve() {}
    disconnect() {
      this.disconnected = true;
    }
  };
}

describe("MathText", () => {
  it("wraps inline TeX in one role=math span with a spoken label and a hidden KaTeX layer", () => {
    const { container } = render(<MathText text="a $x^2$ b" />);
    expect(container.firstChild.nodeType).toBe(Node.TEXT_NODE);
    expect(container.firstChild.textContent).toBe("a ");
    expect(container.lastChild.textContent).toBe(" b");

    const nodes = mathNodes(container);
    expect(nodes).toHaveLength(1);
    expect(nodes[0]).toHaveAttribute("aria-label", speakTex("x^2"));
    expect(nodes[0].querySelector(':scope > span[aria-hidden="true"] .katex')).not.toBeNull();
  });

  it("treats \\$ as a literal dollar and renders only the real $...$ pair", () => {
    const { container } = render(<MathText text={"\\$5 and $y$"} />);
    expect(container.textContent).toContain("$5 and ");
    expect(mathNodes(container)).toHaveLength(1);
  });

  it("shows invalid TeX as its raw source in code.math-error without throwing", () => {
    const { container } = render(<MathText text={"$\\frac{$"} />);
    const err = container.querySelector("code.math-error");
    expect(err).not.toBeNull();
    expect(err.textContent).toBe("\\frac{");
    expect(mathNodes(container)).toHaveLength(0);
  });

  it("renders a valid segment next to an invalid one", () => {
    const { container } = render(<MathText text={"$a$ and $\\frac{$"} />);
    expect(mathNodes(container)).toHaveLength(1);
    expect(container.querySelector("code.math-error")?.textContent).toBe("\\frac{");
  });

  it("escapes HTML in plain text so no elements are created", () => {
    const { container } = render(<MathText text="<script>x</script> <b>hi</b>" />);
    expect(container.textContent).toBe("<script>x</script> <b>hi</b>");
    expect(container.querySelector("script, b")).toBeNull();
  });

  it("gives concept macros their colour class", () => {
    const cases = [
      ["$\\q{x}$", "c-q"],
      ["$\\attn{x}$", "c-attn"],
      ["$\\gatelo{x}$", "c-gate-lo"],
    ];
    for (const [text, cls] of cases) {
      const { container, unmount } = render(<MathText text={text} />);
      expect(container.querySelector(`.${cls}`), `${text} -> .${cls}`).not.toBeNull();
      unmount();
    }
  });

  it("returns identical markup when the same text renders twice (cache is harmless)", () => {
    const first = render(<MathText text="p $x^2$ q $y$" />).container.innerHTML;
    const second = render(<MathText text="p $x^2$ q $y$" />).container.innerHTML;
    expect(second).toBe(first);
    expect(renderTex("x^2", false)).toBe(renderTex("x^2", false));
    expect(renderTex("\\frac{", false)).toBeNull();
    expect(renderTex("\\frac{", false)).toBeNull();
  });
});

describe("math.css", () => {
  it.each([
    ["c-q", "var(--c-q)"],
    ["c-k", "var(--c-k)"],
    ["c-v", "var(--c-v)"],
    ["c-attn", "var(--c-w)"],
    ["c-gate-lo", "var(--c-gate-lo)"],
    ["c-gate-hi", "var(--c-gate-hi)"],
  ])(".%s colour is exactly %s", (cls, token) => {
    expect(cssValue(`.${cls}`, "color")).toBe(token);
  });

  it("contains no hex colour or rgb() literals", () => {
    expect(cssText).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(cssText).not.toMatch(/rgba?\(/i);
  });

  it(".math-error uses the ink and surface-2 tokens and no --c-bad", () => {
    expect(cssValue(".math-error", "color")).toBe("var(--ink)");
    expect(cssValue(".math-error", "background")).toBe("var(--surface-2)");
    expect(cssText).not.toContain("--c-bad");
  });

  it(".formula uses the medium radius token", () => {
    expect(cssValue(".formula", "border-radius")).toBe("var(--r-m)");
  });

  it(".in-words uses the small font and tight line-height tokens", () => {
    expect(cssValue(".in-words", "font-size")).toBe("var(--fs-s)");
    expect(cssValue(".in-words", "line-height")).toBe("var(--lh-tight)");
  });

  it(".in-words-label uses the strong weight token", () => {
    expect(cssValue(".in-words-label", "font-weight")).toBe("var(--fw-strong)");
  });

  it("never puts a spacing token inside a border-radius declaration", () => {
    const radii = cssRules.flatMap((r) => r.decls).filter(([p]) => /radius/.test(p));
    expect(radii.length).toBeGreaterThan(0);
    for (const [, value] of radii) expect(value).not.toContain("var(--sp-");
  });
});

describe("Formula", () => {
  it("renders a display formula with an aria-label, a KaTeX display box and an In words line", () => {
    const { container } = render(<Formula tex="x^2" inWords="square of $x$" />);
    const formula = container.querySelector(".formula [role='math']");
    expect(formula).not.toBeNull();
    expect(formula).toHaveAttribute("aria-label", speakTex("x^2"));
    const wrapper = formula.querySelector(':scope > span[aria-hidden="true"]');
    expect(wrapper).not.toBeNull();
    expect(wrapper.querySelector(".katex-display")).not.toBeNull();

    const words = container.querySelector(".in-words");
    expect(words).not.toBeNull();
    expect(words.tagName).toBe("P");
    expect(words.textContent.startsWith("In words:")).toBe(true);
    const nested = words.querySelector("[role='math']");
    expect(nested).toHaveAttribute("aria-label", speakTex("x"));
  });

  it.each([
    ["undefined", undefined],
    ["empty string", ""],
  ])("omits the In words line when inWords is %s", (_, inWords) => {
    const { container } = render(<Formula tex="x^2" inWords={inWords} />);
    expect(container.querySelector(".in-words")).toBeNull();
  });

  it("shows invalid TeX as code.math-error and no formula box", () => {
    const { container } = render(<Formula tex={"\\frac{"} />);
    expect(container.querySelector("code.math-error")?.textContent).toBe("\\frac{");
    expect(container.querySelector(".formula")).toBeNull();
  });

  it("escapes HTML in inWords", () => {
    const { container } = render(<Formula tex="x" inWords="<b>x</b>" />);
    expect(container.querySelector("b")).toBeNull();
    expect(container.querySelector(".in-words").textContent).toContain("<b>x</b>");
  });
});

describe("Formula with \\qquad (stacked)", () => {
  it("renders a \\qquad formula as an aligned block with one row per equation", () => {
    const { container } = render(<Formula tex={"a=1\\qquad b=2"} inWords="w" />);
    // KaTeX 0.19 lays aligned rows out as one .mtable (not .mtr); the plain one-line render has none.
    expect(container.querySelector(".katex-display .mtable")).not.toBeNull();
    const plain = render(<Formula tex="a=1 b=2" inWords="w" />);
    expect(plain.container.querySelector(".katex-display .mtable")).toBeNull();
    expect(container.querySelector("code.math-error")).toBeNull();
  });

  it("names the stacked formula with a non-empty spoken label", () => {
    const { container } = render(<Formula tex={"y=a+b\n=c+d\n=e"} />);
    const math = container.querySelector(".formula [role='math']");
    const label = math.getAttribute("aria-label");
    expect(label).toBeTruthy();
    expect(label).toBe(speakTex(stackFormula("y=a+b\n=c+d\n=e")));
    expect(label).toContain("c+d");
  });

  it.each([
    ["a=1\\qquad b=2"],
    ["y=a+b\n=c+d\n=e"],
    ["f(x)=\\begin{cases}1&x>0\\\\0&\\text{else}\\end{cases}"],
  ])("KaTeX renders every stacked sample without error: %s", (src) => {
    const stacked = stackFormula(src);
    expect(renderTex(stacked, true)).not.toBeNull();
  });
});

describe("Formula overflow scroller", () => {
  let sizes;
  let saved;
  let savedFonts;

  const setSize = (scrollWidth, clientWidth) => {
    sizes.scrollWidth = scrollWidth;
    sizes.clientWidth = clientWidth;
  };
  const restoreProp = (key, desc) => {
    if (desc) Object.defineProperty(HTMLElement.prototype, key, desc);
    else delete HTMLElement.prototype[key];
  };
  /** Installs a fake document.fonts; addEventListener/removeEventListener are spies. */
  const installFonts = (ready) => {
    const fonts = { ready, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
    return fonts;
  };

  beforeEach(() => {
    sizes = { scrollWidth: 0, clientWidth: 0 };
    saved = {
      scrollWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth"),
      clientWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth"),
      ResizeObserver: globalThis.ResizeObserver,
    };
    savedFonts = Object.getOwnPropertyDescriptor(document, "fonts");
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
      configurable: true,
      get: () => sizes.scrollWidth,
    });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get: () => sizes.clientWidth,
    });
  });

  afterEach(() => {
    restoreProp("scrollWidth", saved.scrollWidth);
    restoreProp("clientWidth", saved.clientWidth);
    globalThis.ResizeObserver = saved.ResizeObserver;
    if (savedFonts) Object.defineProperty(document, "fonts", savedFonts);
    else delete document.fonts;
    vi.restoreAllMocks();
  });

  it("1: an overflowing scroller is focusable and named; the role=math element carries neither", async () => {
    setSize(500, 100);
    const { container } = render(<Formula tex="x" inWords="w" />);
    const scroller = container.querySelector(".formula-scroll");
    await waitFor(() => expect(scroller).toHaveAttribute("tabindex", "0"));
    expect(scroller).toHaveAttribute("role", "group");
    expect(scroller).toHaveAttribute("aria-label", "Formula (scrolls sideways)");

    const math = scroller.querySelector(":scope > [role='math']");
    expect(math).not.toBeNull();
    expect(math).not.toHaveAttribute("tabindex");
    expect(math.getAttribute("role")).toBe("math");
    expect(math).toHaveAttribute("aria-label", speakTex("x"));
  });

  it("2: not overflowing by default, so the scroller has no tabindex, role or aria-label", () => {
    const { container } = render(<Formula tex="x" inWords="w" />);
    const scroller = container.querySelector(".formula-scroll");
    expect(scroller).not.toBeNull();
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("3a: re-measures when document.fonts.ready resolves after mount", async () => {
    let resolveReady;
    installFonts(new Promise((resolve) => (resolveReady = resolve)));
    setSize(100, 100);
    const { container } = render(<Formula tex="x" inWords="w" />);
    const scroller = container.querySelector(".formula-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");

    setSize(500, 100);
    resolveReady();
    await waitFor(() => expect(scroller).toHaveAttribute("tabindex", "0"));
    expect(scroller).toHaveAttribute("role", "group");
    expect(scroller).toHaveAttribute("aria-label", "Formula (scrolls sideways)");
  });

  it("3b: re-measures on the loadingdone listener", () => {
    const fonts = installFonts(new Promise(() => {}));
    setSize(100, 100);
    const { container } = render(<Formula tex="x" inWords="w" />);
    const scroller = container.querySelector(".formula-scroll");
    const handler = fonts.addEventListener.mock.calls.find(([type]) => type === "loadingdone")?.[1];
    expect(handler).toBeTypeOf("function");
    expect(scroller).not.toHaveAttribute("tabindex");

    setSize(500, 100);
    act(() => handler());
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("role", "group");
  });

  it("3c: re-measures when the rendered html changes (prop change)", () => {
    setSize(100, 100);
    const { container, rerender } = render(<Formula tex="x" inWords="w" />);
    expect(container.querySelector(".formula-scroll")).not.toHaveAttribute("tabindex");

    setSize(500, 100);
    rerender(<Formula tex="y" inWords="w" />);
    const scroller = container.querySelector(".formula-scroll");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("aria-label", "Formula (scrolls sideways)");
  });

  it("3d: invalid TeX to valid TeX while overflowing shows the scroller with its attributes", async () => {
    const { container, rerender } = render(<Formula tex={"\\frac{"} />);
    expect(container.querySelector("code.math-error")).not.toBeNull();
    expect(container.querySelector(".formula")).toBeNull();

    setSize(500, 100);
    rerender(<Formula tex="\\frac{x}{y}" />);
    const scroller = container.querySelector(".formula-scroll");
    expect(scroller).not.toBeNull();
    await waitFor(() => expect(scroller).toHaveAttribute("tabindex", "0"));
    expect(scroller).toHaveAttribute("role", "group");
    expect(scroller).toHaveAttribute("aria-label", "Formula (scrolls sideways)");
  });

  it("3e: a 1px overshoot is tolerated; a 2px overshoot counts as overflow", async () => {
    setSize(101, 100);
    const first = render(<Formula tex="x" inWords="w" />);
    expect(first.container.querySelector(".formula-scroll")).not.toHaveAttribute("tabindex");
    first.unmount();

    setSize(102, 100);
    const second = render(<Formula tex="x" inWords="w" />);
    await waitFor(() =>
      expect(second.container.querySelector(".formula-scroll")).toHaveAttribute("tabindex", "0"),
    );
  });

  it("3f: observes the scroller and its first child; the callback re-measures", () => {
    const observers = [];
    globalThis.ResizeObserver = makeObserverStub(observers);
    setSize(100, 100);
    const { container } = render(<Formula tex="x" inWords="w" />);
    const scroller = container.querySelector(".formula-scroll");
    const math = scroller.firstElementChild;

    expect(observers).toHaveLength(1);
    expect(observers[0].observed).toContain(scroller);
    expect(observers[0].observed).toContain(math);
    expect(scroller).not.toHaveAttribute("tabindex");

    setSize(500, 100);
    act(() => observers[0].cb([], observers[0]));
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("aria-label", "Formula (scrolls sideways)");
  });

  it("4: unmount disconnects the observer, removes the loadingdone listener, and a late fonts.ready warns nothing", async () => {
    const observers = [];
    globalThis.ResizeObserver = makeObserverStub(observers);
    let resolveReady;
    const fonts = installFonts(new Promise((resolve) => (resolveReady = resolve)));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { unmount } = render(<Formula tex="x" inWords="w" />);
    const handler = fonts.addEventListener.mock.calls.find(([type]) => type === "loadingdone")?.[1];
    expect(handler).toBeTypeOf("function");

    unmount();
    expect(observers[0].disconnected).toBe(true);
    expect(fonts.removeEventListener).toHaveBeenCalledWith("loadingdone", handler);

    resolveReady();
    await new Promise((resolve) => setTimeout(resolve, 0));
    const warnings = errorSpy.mock.calls
      .map((args) => String(args[0]))
      .filter((message) => /unmounted|not wrapped in act/i.test(message));
    expect(warnings).toEqual([]);
  });

  it("5: without ResizeObserver the hook does not throw and the formula is present", () => {
    globalThis.ResizeObserver = undefined;
    let view;
    expect(() => {
      view = render(<Formula tex="x" inWords="w" />);
    }).not.toThrow();
    expect(view.container.querySelector(".formula")).not.toBeNull();
  });
});

describe("spoken labels through the components", () => {
  it("MathText: a concept-macro expression speaks its arguments only", () => {
    const { container } = render(<MathText text="$\q{Q}\k{K}^T$" />);
    const node = container.querySelector("[role='math']");
    expect(node).not.toBeNull();
    expect(node).toHaveAttribute("aria-label", speakTex("\\q{Q}\\k{K}^T"));
    expect(node.getAttribute("aria-label")).not.toMatch(/\bq Q\b|attn|gatelo|hid/);
  });

  it("Formula: \\attn{\\alpha} is spoken as alpha", () => {
    const { container } = render(<Formula tex="\attn{\alpha}" />);
    const node = container.querySelector(".formula [role='math']");
    expect(node).not.toBeNull();
    const label = node.getAttribute("aria-label");
    expect(label).toContain("alpha");
    expect(label).not.toContain("attn");
  });
});

// Assistive tech must meet each expression once, as its spoken form: no KaTeX MathML text, no TeX annotation.
describe("maths in accessible names (computeAccessibleName)", () => {
  // KaTeX's own layers carry the glyph text and the TeX source; both must stay out of every name.
  const RAW = /\\mathrm|\\frac|\\sqrt|\\operatorname|\\q\{|\\k\{|annotation|<math|[_^{}\\]/;
  // dom-accessibility-api pads inline spans with spaces; speech does not.
  const name = (el) => computeAccessibleName(el).replace(/\s+/g, " ").trim();

  it("a label with $x_t$ names its input with the plain spoken form and no raw TeX", () => {
    render(
      <>
        <label htmlFor="in">
          Input <MathText text="$x_t$" />
        </label>
        <input id="in" />
      </>,
    );
    const got = name(screen.getByRole("textbox"));
    expect(got).toBe(`Input ${speakTex("x_t")}`);
    expect(got).toMatch(/^Input x/);
    expect(got).not.toMatch(RAW);
  });

  it("the KaTeX layer really holds MathML and the TeX source, so the hiding is what keeps it out", () => {
    const { container } = render(<MathText text={"$\\mathrm{DF}$"} />);
    const layer = container.querySelector("[role='math'] > span[aria-hidden='true']");
    expect(layer.querySelector(".katex-mathml")).not.toBeNull();
    expect(layer.textContent).toContain("\\mathrm{DF}"); // annotation text lives here
    expect(name(container.querySelector("[role='math']"))).toBe("DF");
  });

  it.each([
    ["a label with a fraction", "Share $\\frac{a}{b}$", (ui) => ui.getByLabelText(/Share/)],
    ["a label with \\mathrm", "Documents with the term $(\\mathrm{DF})$", (ui) => ui.getByLabelText(/Documents/)],
    ["a label with a concept macro", "Weight $\\q{W}$", (ui) => ui.getByLabelText(/Weight/)],
  ])("%s: the input name has no raw TeX", (_, text, find) => {
    const ui = render(
      <>
        <label htmlFor="f">
          <MathText text={text} />
        </label>
        <input id="f" />
      </>,
    );
    const got = name(find(ui));
    expect(got).not.toMatch(RAW);
    expect(got.length).toBeGreaterThan(0);
  });

  it("a button, a legend, a heading and a summary give maths once, in spoken words", () => {
    render(
      <>
        <button type="button">
          Reset <MathText text="$x_t$" />
        </button>
        <fieldset>
          <legend>
            Weights <MathText text="$W_{hh}$" />
          </legend>
          <input aria-label="inner" />
        </fieldset>
        <h3>
          Gate <MathText text="$z_t$" />
        </h3>
        <details>
          <summary>
            Show <MathText text={"$\\sqrt{d_k}$"} />
          </summary>
        </details>
      </>,
    );
    expect(name(screen.getByRole("button"))).toBe(`Reset ${speakTex("x_t")}`);
    expect(name(screen.getByRole("group", { name: /Weights/ }))).toBe(`Weights ${speakTex("W_{hh}")}`);
    expect(name(screen.getByRole("heading"))).toBe(`Gate ${speakTex("z_t")}`);
    expect(name(document.querySelector("summary"))).toBe(`Show ${speakTex("\\sqrt{d_k}")}`);
    for (const el of [screen.getByRole("button"), screen.getByRole("heading"), document.querySelector("summary")]) {
      expect(name(el)).not.toMatch(RAW);
    }
  });

  it("a dialog named by a heading that holds maths speaks the maths once (aria-labelledby)", () => {
    render(
      <div role="dialog" aria-labelledby="t">
        <h2 id="t">
          Softmax of <MathText text={"$\\frac{QK^{\\top}}{\\sqrt{d_k}}$"} />
        </h2>
      </div>,
    );
    const got = name(screen.getByRole("dialog"));
    expect(got).toBe(`Softmax of ${speakTex("\\frac{QK^{\\top}}{\\sqrt{d_k}}")}`);
    expect(got).not.toMatch(RAW);
  });

  it("a Formula is one named math node whose name is the spoken form", () => {
    const { container } = render(<Formula tex={"\\frac{a}{b}"} inWords="a over b" />);
    const node = container.querySelector(".formula [role='math']");
    expect(name(node)).toBe(speakTex("\\frac{a}{b}"));
    expect(node.querySelector(":scope > span[aria-hidden='true']")).not.toBeNull();
  });

  it("no element outside an aria-hidden layer exposes KaTeX markup: every .katex sits under aria-hidden", () => {
    const { container } = render(
      <>
        <MathText text={"a $x_t$ b $\\frac{p}{q}$"} />
        <Formula tex="E = mc^2" />
      </>,
    );
    const katexNodes = container.querySelectorAll(".katex");
    expect(katexNodes.length).toBeGreaterThanOrEqual(3);
    for (const k of katexNodes) expect(k.closest("[aria-hidden='true']")).not.toBeNull();
  });
});

describe("glueRanges", () => {
  const cut = (t) => glueRanges(t).map(([a, b]) => t.slice(a, b));
  it("G1. outermost balanced group is one range; '= ' takes its lhs word and spaces", () => {
    expect(cut("m = [[1, 1], [1, 2]] end")).toEqual(["m = [[1, 1], [1, 2]]"]);
    expect(cut("v = 0.3302 ok")).toEqual(["v = 0.3302"]);
    expect(cut(" = 0.3302")).toEqual([" = 0.3302"]); // maths lhs: MathText moves it inside
    expect(cut("= 1")).toEqual(["= 1"]);
  });
  it("G2. no brackets and no '=' gives no ranges; ranges never overlap", () => {
    expect(cut("plain words only")).toEqual([]);
    const r = glueRanges("a = [1, 2] = 3 [4] = [5, [6]]");
    for (let i = 1; i < r.length; i++) expect(r[i][0]).toBeGreaterThanOrEqual(r[i - 1][1]);
  });
});
