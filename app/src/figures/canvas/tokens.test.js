import { createElement } from "react";
import { act, render, waitFor } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { dataError, isDataError, readTokens, useForcedColors, useTokenColours } from "./tokens.js";

// The error a call throws, or null: lets a test check the name and the message together.
const thrown = (fn) => {
  try {
    fn();
  } catch (e) {
    return e;
  }
  return null;
};

// Light values on :root, dark values under [data-theme="dark"]: the theme flip is an attribute change on <html>.
const sheet = document.createElement("style");
beforeAll(() => {
  sheet.textContent = `
    :root { --c-q: #1f4fd8; --c-k: #d86a1f; --ink: #111111; }
    [data-theme="dark"] { --c-q: #8fb0ff; --c-k: #ffb27a; --ink: #f5f5f5; }
  `;
  document.head.append(sheet);
});
afterAll(() => sheet.remove());
afterEach(() => {
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.removeProperty("--c-v");
  vi.restoreAllMocks();
});

// .js file: no JSX, so the probe is built with createElement.
const probe = (names) => createElement(Probe, { names });

// Every render's colours, in order, so a test can see a stale frame if one happened.
const renders = [];
function Probe({ names }) {
  const colours = useTokenColours(names);
  renders.push(colours);
  return createElement("output", { "data-testid": "out" }, names.map((n) => `${n}=${colours[n]}`).join(" "));
}

describe("readTokens", () => {
  it("returns each custom property trimmed from the computed style", () => {
    expect(readTokens(["--c-q", "--ink"])).toEqual({ "--c-q": "#1f4fd8", "--ink": "#111111" });
  });

  it("throws a FigureDataError naming a token that is not defined", () => {
    const e = thrown(() => readTokens(["--c-does-not-exist"]));
    expect(isDataError(e)).toBe(true);
    expect(e.message).toBe("Figure: token --c-does-not-exist is missing or empty");
  });

  it("throws for a token that is only whitespace (an empty colour would draw black)", () => {
    document.documentElement.style.setProperty("--c-blank", "   ");
    try {
      expect(isDataError(thrown(() => readTokens(["--c-blank"])))).toBe(true);
    } finally {
      document.documentElement.style.removeProperty("--c-blank");
    }
  });

  it("reads from the element it is given", () => {
    const el = document.createElement("div");
    el.style.setProperty("--c-v", "#2a9d5c");
    document.body.append(el);
    expect(readTokens(["--c-v"], el)).toEqual({ "--c-v": "#2a9d5c" });
    el.remove();
  });
});

describe("useTokenColours", () => {
  it("gives the colours on the first render", () => {
    renders.length = 0;
    const { getByTestId } = render(probe(["--c-q", "--ink"]));
    expect(getByTestId("out")).toHaveTextContent("--c-q=#1f4fd8 --ink=#111111");
    expect(renders[0]).toEqual({ "--c-q": "#1f4fd8", "--ink": "#111111" });
  });

  it("re-reads on a theme flip (data-theme on html)", async () => {
    const { getByTestId } = render(probe(["--c-q"]));
    expect(getByTestId("out")).toHaveTextContent("--c-q=#1f4fd8");
    document.documentElement.setAttribute("data-theme", "dark");
    await waitFor(() => expect(getByTestId("out")).toHaveTextContent("--c-q=#8fb0ff"));
    document.documentElement.setAttribute("data-theme", "light");
    await waitFor(() => expect(getByTestId("out")).toHaveTextContent("--c-q=#1f4fd8"));
  });

  it("a theme flip that changes no value does not re-render", async () => {
    renders.length = 0;
    render(probe(["--c-q"]));
    const before = renders.length;
    await act(async () => {
      document.documentElement.setAttribute("data-theme", "light");
      await Promise.resolve();
    });
    expect(renders.length).toBe(before);
  });

  it("a new name list is read in the same render, so no frame has the new token missing", () => {
    document.documentElement.style.setProperty("--c-v", "#2a9d5c");
    renders.length = 0;
    const { rerender, getByTestId } = render(probe(["--c-q"]));
    renders.length = 0;
    rerender(probe(["--c-q", "--c-v"]));
    expect(renders.length).toBeGreaterThan(0);
    for (const colours of renders) expect(colours["--c-v"]).toBe("#2a9d5c");
    expect(getByTestId("out")).toHaveTextContent("--c-v=#2a9d5c");
  });

  it("a token that is missing throws a FigureDataError from the render, so the figure boundary shows it", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const e = thrown(() => render(probe(["--c-missing"])));
    expect(isDataError(e)).toBe(true);
    expect(e.message).toMatch(/--c-missing is missing or empty/);
  });

  it("a name list with the same names in the same order keeps one snapshot", () => {
    renders.length = 0;
    const { rerender } = render(probe(["--c-q", "--ink"]));
    const first = renders.at(-1);
    rerender(probe(["--c-q", "--ink"]));
    expect(renders.at(-1)).toBe(first);
  });

  it("disconnects its MutationObserver on unmount, so a later flip does nothing", async () => {
    const disconnect = vi.spyOn(MutationObserver.prototype, "disconnect");
    const { unmount } = render(probe(["--c-q"]));
    unmount();
    expect(disconnect).toHaveBeenCalled();
    const count = renders.length;
    document.documentElement.setAttribute("data-theme", "dark");
    await Promise.resolve();
    expect(renders.length).toBe(count);
  });

  it("two figures share one MutationObserver: it connects once and disconnects only at the last unmount", () => {
    const observe = vi.spyOn(MutationObserver.prototype, "observe");
    const disconnect = vi.spyOn(MutationObserver.prototype, "disconnect");
    const a = render(probe(["--c-q"]));
    const b = render(probe(["--ink"]));
    expect(observe).toHaveBeenCalledTimes(1);
    a.unmount();
    expect(disconnect).not.toHaveBeenCalled();
    b.unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});

describe("dataError", () => {
  it("makes an Error named FigureDataError that isDataError recognises", () => {
    const e = dataError("Figure: bad");
    expect(e).toBeInstanceOf(Error);
    expect(e.name).toBe("FigureDataError");
    expect(e.message).toBe("Figure: bad");
    expect(isDataError(e)).toBe(true);
  });

  it("isDataError is false for a plain error, a chunk error, and nothing", () => {
    expect(isDataError(new Error("context lost"))).toBe(false);
    expect(isDataError(Object.assign(new Error("Loading chunk 3 failed."), { name: "ChunkLoadError" }))).toBe(false);
    expect(isDataError(null)).toBe(false);
    expect(isDataError(undefined)).toBe(false);
  });
});

describe("useForcedColors", () => {
  const FORCED = "(forced-colors: active)";
  const Forced = () => createElement("output", { "data-testid": "forced" }, String(useForcedColors()));
  afterEach(() => act(() => setMedia(FORCED, false)));

  it("is false while forced colours are off", () => {
    const { getByTestId } = render(createElement(Forced));
    expect(getByTestId("forced")).toHaveTextContent("false");
  });

  it("follows forced colours live, both ways", () => {
    const { getByTestId } = render(createElement(Forced));
    act(() => setMedia(FORCED, true));
    expect(getByTestId("forced")).toHaveTextContent("true");
    act(() => setMedia(FORCED, false));
    expect(getByTestId("forced")).toHaveTextContent("false");
  });
});
