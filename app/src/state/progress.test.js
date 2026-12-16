import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Fresh module per test: the store reads storage at import.
async function load() {
  vi.resetModules();
  return import("./progress.js");
}
const stored = (k) => localStorage.getItem(k);

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe("carry-over from the old site", () => {
  it("reads marks the old site wrote (same keys, version 2)", async () => {
    localStorage.setItem("nlp.progress", JSON.stringify({ "u4-2-3": true, "u1-1-1": true }));
    localStorage.setItem("nlp.progress.v", "2");
    localStorage.setItem("nlp.last", "u4-2-3");
    const { progress } = await load();
    expect(progress.isDone("u4-2-3")).toBe(true);
    expect(progress.isDone("u1-1-1")).toBe(true);
    expect(progress.isDone("u2-1-1")).toBe(false);
    expect(progress.getLast()).toBe("u4-2-3");
  });

  it("drops unknown ids and falsy values without touching storage", async () => {
    const raw = JSON.stringify({ nope: true, "u1-1-1": false, "u1-1-2": true, "u1-1-check": true });
    localStorage.setItem("nlp.progress", raw);
    localStorage.setItem("nlp.progress.v", "2");
    const { progress, SUBJECT_IDS } = await load();
    expect(SUBJECT_IDS.filter(progress.isDone)).toEqual(["u1-1-2"]);
    expect(stored("nlp.progress")).toBe(raw);
  });

  it("ignores old per-module marks (no version) and does not erase them on read", async () => {
    const raw = JSON.stringify({ preprocessing: true, "u1-1-1": true });
    localStorage.setItem("nlp.progress", raw);
    const { progress } = await load();
    expect(progress.isDone("u1-1-1")).toBe(false);
    expect(stored("nlp.progress")).toBe(raw);
    expect(stored("nlp.progress.v")).toBeNull();
  });

  it("a new mark is written in the old site's shape, and the old module reads it back", async () => {
    const { progress } = await load();
    progress.setDone("u4-2-3", true);
    progress.setDone("u1-1-1", true);
    progress.setDone("u1-1-1", false);
    expect(JSON.parse(stored("nlp.progress"))).toEqual({ "u4-2-3": true });
    expect(stored("nlp.progress.v")).toBe("2");
    vi.resetModules();
    const old = (await import("../../../js/ui/progress.js")).progress;
    expect(old.isDone("u4-2-3")).toBe(true);
    expect(old.isDone("u1-1-1")).toBe(false);
  });

  it("a mark the old module wrote is read by the new store", async () => {
    vi.resetModules();
    const old = (await import("../../../js/ui/progress.js")).progress;
    old.setDone("u3-2-1", true);
    old.setLast("u3-2-1");
    const { progress } = await load();
    expect(progress.isDone("u3-2-1")).toBe(true);
    expect(progress.getLast()).toBe("u3-2-1");
  });

  it("keeps the old checks key and other keys alone", async () => {
    localStorage.setItem("nlp.checks", '{"u1-1":{"right":3,"total":5}}');
    const { progress } = await load();
    progress.setDone("u1-1-1", true);
    expect(stored("nlp.checks")).toBe('{"u1-1":{"right":3,"total":5}}');
  });
});

describe("marks", () => {
  it("counts only the ids asked about, and refuses non-subject ids", async () => {
    const { progress } = await load();
    progress.setDone("u1-1-1", true);
    progress.setDone("u1-1-check", true);
    progress.setDone("u1", true);
    progress.setDone("nope", true);
    expect(progress.count(["u1-1-1", "u1-1-2"])).toBe(1);
    expect(Object.keys(progress.getStudied())).toEqual(["u1-1-1"]);
  });

  it("notifies subscribers and gives a new map identity only when marks change", async () => {
    const { progress } = await load();
    const fn = vi.fn();
    const off = progress.subscribe(fn);
    const before = progress.getStudied();
    progress.setDone("u1-1-1", true);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(progress.getStudied()).not.toBe(before);
    const after = progress.getStudied();
    progress.setLast("u1-1-1");
    expect(progress.getStudied()).toBe(after);
    off();
    progress.setDone("u1-1-1", false);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("stores the last opened subject, ignoring non-subject ids", async () => {
    const { progress } = await load();
    progress.setLast("u4");
    progress.setLast("u4-2-check");
    expect(progress.getLast()).toBeNull();
    progress.setLast("u4-2-3");
    expect(stored("nlp.last")).toBe("u4-2-3");
  });

  it("survives corrupt JSON and blocked storage", async () => {
    localStorage.setItem("nlp.progress", "{oops");
    localStorage.setItem("nlp.progress.v", "2");
    let { progress } = await load();
    expect(progress.count(["u1-1-1"])).toBe(0);
    const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    ({ progress } = await load());
    expect(() => progress.setDone("u1-1-1", true)).not.toThrow();
    expect(progress.isDone("u1-1-1")).toBe(true); // in memory
    get.mockRestore();
    set.mockRestore();
  });
});

describe("other tabs", () => {
  it("reloads on a storage event for its keys and tells subscribers", async () => {
    const { progress } = await load();
    const fn = vi.fn();
    progress.subscribe(fn);
    localStorage.setItem("nlp.progress", JSON.stringify({ "u2-1-1": true }));
    localStorage.setItem("nlp.progress.v", "2");
    window.dispatchEvent(new StorageEvent("storage", { key: "nlp.progress" }));
    expect(progress.isDone("u2-1-1")).toBe(true);
    expect(fn).toHaveBeenCalledTimes(1);

    localStorage.removeItem("nlp.progress");
    window.dispatchEvent(new StorageEvent("storage", { key: null })); // storage cleared
    expect(progress.isDone("u2-1-1")).toBe(false);
  });

  it("ignores events for other keys", async () => {
    const { progress } = await load();
    const fn = vi.fn();
    progress.subscribe(fn);
    window.dispatchEvent(new StorageEvent("storage", { key: "nlp.theme" }));
    expect(fn).not.toHaveBeenCalled();
  });
});
