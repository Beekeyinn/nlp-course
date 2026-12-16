// The inline pre-paint script in app/index.html: runs it against jsdom, so the stored choice shows before React mounts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const html = readFileSync(join(process.cwd(), "app/index.html"), "utf8");
const script = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1];
const root = document.documentElement;
const run = () => new Function(script)();

const reset = () => {
  localStorage.clear();
  delete root.dataset.theme;
  delete root.dataset.motion;
};
beforeEach(reset);
afterEach(reset);

describe("app/index.html pre-paint script", () => {
  it("is an inline script, and the page declares both colour schemes", () => {
    expect(script).toBeTruthy();
    expect(html).toMatch(/<meta name="color-scheme" content="dark light"/);
  });

  it("applies a stored light theme before first paint", () => {
    localStorage.setItem("nlp.theme", "light");
    run();
    expect(root.dataset.theme).toBe("light");
  });

  it("defaults to dark with nothing stored or an unknown value (same default as the app)", () => {
    run();
    expect(root.dataset.theme).toBe("dark");
    localStorage.setItem("nlp.theme", "sepia");
    run();
    expect(root.dataset.theme).toBe("dark");
  });

  it("applies a stored reduced-motion choice, and nothing otherwise", () => {
    run();
    expect(root.dataset.motion).toBeUndefined();
    localStorage.setItem("nlp.motion", "reduced");
    run();
    expect(root.dataset.motion).toBe("reduced");
  });

  it("does not throw when storage is blocked", () => {
    const orig = Object.getOwnPropertyDescriptor(window, "localStorage");
    Object.defineProperty(window, "localStorage", { configurable: true, get: () => { throw new Error("blocked"); } });
    try {
      expect(run).not.toThrow();
    } finally {
      Object.defineProperty(window, "localStorage", orig);
    }
  });
});
