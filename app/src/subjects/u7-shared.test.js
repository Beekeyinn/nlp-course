// u7-shared: toyBpe counts on the research inputs and its guards, units() shape and counts.
import { describe, expect, it } from "vitest";
import { DEFAULT_EN, DEFAULT_NE, TRAIN_TEXT } from "../../../js/modules/preprocessing/data.js";
import { toyBpe, units } from "./u7-shared.js";

describe("toyBpe: research inputs", () => {
  it("Nepali sentence, English-only merges at 30: 48", () => {
    expect(toyBpe({ text: DEFAULT_NE, corpus: "en", merges: 30 })).toBe(48);
  });

  it("Nepali sentence, both corpora at 60: 4", () => {
    expect(toyBpe({ text: DEFAULT_NE, corpus: "both", merges: 60 })).toBe(4);
  });

  it("English sentence, English-only merges at 30: 5", () => {
    expect(toyBpe({ text: DEFAULT_EN, corpus: "en", merges: 30 })).toBe(5);
  });

  it("English sentence, both corpora at 60: 5", () => {
    expect(toyBpe({ text: DEFAULT_EN, corpus: "both", merges: 60 })).toBe(5);
  });

  it("both-corpus sweep matches research finding 5", () => {
    const ks = [0, 10, 20, 30, 40, 50, 60];
    expect(ks.map((k) => toyBpe({ text: DEFAULT_NE, corpus: "both", merges: k }))).toEqual([48, 22, 20, 12, 12, 4, 4]);
    expect(ks.map((k) => toyBpe({ text: DEFAULT_EN, corpus: "both", merges: k }))).toEqual([24, 22, 15, 15, 5, 5, 5]);
  });

  it("zero merges counts the raw bytes of the whitespace tokens", () => {
    expect(toyBpe({ text: DEFAULT_EN, corpus: "en", merges: 0 })).toBe(24);
  });

  it("the same call twice gives the same count (training is cached and deterministic)", () => {
    const a = toyBpe({ text: DEFAULT_NE, corpus: "both", merges: 60 });
    expect(toyBpe({ text: DEFAULT_NE, corpus: "both", merges: 60 })).toBe(a);
  });

  it("merges at the ceiling of 200 is accepted", () => {
    expect(() => toyBpe({ text: DEFAULT_NE, corpus: "both", merges: 200 })).not.toThrow();
  });
});

describe("toyBpe: bad input throws", () => {
  it.each([[-1], [201], [1.5], ["3"], [undefined], [null]])("merges %s", (merges) => {
    expect(() => toyBpe({ text: DEFAULT_EN, corpus: "en", merges })).toThrow(/merges must be a whole number from 0 to 200/);
  });

  it.each([[5], [null], [undefined]])("text %s", (text) => {
    expect(() => toyBpe({ text, corpus: "en", merges: 3 })).toThrow(/text must be a string/);
  });

  it.each([[""], ["   "], ["enn"], ["Both"], ["english"], [undefined], [null], [TRAIN_TEXT.en]])("corpus %j is not a known key", (corpus) => {
    expect(() => toyBpe({ text: DEFAULT_EN, corpus, merges: 3 })).toThrow(/corpus must be 'en' or 'both'/);
  });
});

describe("units", () => {
  it("shape is text, codePoints, clusters, bytes only", () => {
    expect(Object.keys(units(DEFAULT_EN)).sort()).toEqual(["bytes", "clusters", "codePoints", "text"]);
  });

  it("Nepali research sentence: 19 code points, 12 clusters, 51 bytes", () => {
    expect(units(DEFAULT_NE)).toEqual({ text: DEFAULT_NE, codePoints: 19, clusters: 12, bytes: 51 });
  });

  it("compute key sentence: 14 code points, 9 clusters, 38 bytes", () => {
    expect(units("मेरो देश नेपाल")).toEqual({ text: "मेरो देश नेपाल", codePoints: 14, clusters: 9, bytes: 38 });
  });

  it("English is one byte per code point", () => {
    expect(units(DEFAULT_EN)).toEqual({ text: DEFAULT_EN, codePoints: 28, clusters: 28, bytes: 28 });
  });

  it("a combining sequence is two code points and one cluster", () => {
    expect(units("é")).toEqual({ text: "é", codePoints: 2, clusters: 1, bytes: 3 });
  });

  it("a Devanagari word: code points and clusters differ, bytes are 3 per code point", () => {
    expect(units("नेपाल")).toEqual({ text: "नेपाल", codePoints: 5, clusters: 3, bytes: 15 });
  });

  it("non-string input is read as its String()", () => {
    expect(units(12)).toEqual({ text: "12", codePoints: 2, clusters: 2, bytes: 2 });
  });
});
