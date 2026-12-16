// familyData: finite numbers only, words and tokens kept, causal -Infinity dropped, guards, import surface.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FAM_WORDS, famForward } from "../../../js/core/lm.js";
import { FAM_KINDS, familyData } from "./u5-family.js";

const TOKENS = ["the", "cat", "sat", "on", "the", "mat"];
const SRC = readFileSync(join(__dirname, "u5-family.js"), "utf8");

// Every number under v is finite; nulls and strings are allowed.
function nonFinite(v, path = "$") {
  if (typeof v === "number") return Number.isFinite(v) ? [] : [`${path} = ${v}`];
  if (Array.isArray(v)) return v.flatMap((x, i) => nonFinite(x, `${path}[${i}]`));
  if (v && typeof v === "object") return Object.entries(v).flatMap(([k, x]) => nonFinite(x, `${path}.${k}`));
  return [];
}

describe("familyData: kinds and numbers", () => {
  it("FAM_KINDS lists the four families in order", () => {
    expect(FAM_KINDS).toEqual(["bert", "gpt", "t5", "llama"]);
  });

  it.each(FAM_KINDS)("%s: every number in the result is finite (recursive)", (kind) => {
    expect(nonFinite(familyData(kind, TOKENS))).toEqual([]);
  });

  it("gpt and llama raw output carries -Infinity, so the drop is real", () => {
    expect(nonFinite(famForward("gpt", TOKENS)).length).toBeGreaterThan(0);
    expect(nonFinite(famForward("llama", TOKENS)).length).toBeGreaterThan(0);
  });

  it.each(["gpt", "llama"])("%s: drops the -Infinity keys (mask, att.scaled)", (kind) => {
    const d = familyData(kind, TOKENS);
    expect(d.mask).toBeUndefined();
    expect(d.att).not.toHaveProperty("scaled");
    expect(d.att.weights).toHaveLength(6);
  });

  it("bert and t5 keep att.scaled (finite)", () => {
    expect(familyData("bert", TOKENS).att.scaled).toHaveLength(6);
    expect(familyData("t5", TOKENS).enc.scaled).toHaveLength(6);
  });

  it.each(FAM_KINDS)("%s: values equal famForward on every finite field", (kind) => {
    const d = familyData(kind, TOKENS);
    const raw = famForward(kind, TOKENS);
    expect(d.logits).toEqual(raw.logits);
    expect(d.probs).toEqual(raw.probs);
    expect(d.best).toBe(raw.best);
    expect(d.headRow).toBe(raw.headRow);
    // t5 has no top-level att; its attention lives in enc, msa and cross.
    if (kind === "t5") expect(d.enc.weights).toEqual(raw.enc.weights);
    else expect(d.att.weights).toEqual(raw.att.weights);
  });
});

describe("familyData: words, tokens, inputs", () => {
  it.each(FAM_KINDS)("%s: keeps words (FAM_WORDS) and tokens, copies both", (kind) => {
    const d = familyData(kind, TOKENS);
    expect(d.words).toEqual(FAM_WORDS);
    expect(d.words).not.toBe(FAM_WORDS);
    expect(d.tokens).toEqual(TOKENS);
    expect(d.tokens).not.toBe(TOKENS);
  });

  it("does not mutate the token array it was given", () => {
    const tokens = [...TOKENS];
    familyData("llama", tokens);
    expect(tokens).toEqual(TOKENS);
  });

  it("throws on empty tokens", () => {
    expect(() => familyData("bert", [])).toThrow(/familyData: tokens must be a non-empty array/);
  });

  it("throws when tokens is not an array", () => {
    expect(() => familyData("gpt", "the cat")).toThrow(/familyData: tokens must be a non-empty array/);
  });

  it("throws on a token outside the toy vocabulary and lists the allowed words", () => {
    const err = (() => { try { familyData("gpt", ["the", "zebra", "sat"]); } catch (e) { return e.message; } return ""; })();
    expect(err).toMatch(/familyData: unknown token "zebra"; allowed: /);
    for (const w of FAM_WORDS) expect(err).toContain(w);
  });

  it("names every unknown token; inherited property names are not words", () => {
    expect(() => familyData("bert", ["the", "toString", "xyz"])).toThrow(/unknown token "toString", "xyz"/);
  });

  it("throws on an unknown kind", () => {
    expect(() => familyData("rnn", TOKENS)).toThrow(/familyData: unknown kind "rnn"/);
  });
});

describe("familyData: source surface", () => {
  it("imports only js/core/lm.js", () => {
    const specs = [...SRC.matchAll(/(?:from\s+|import\s+)["']([^"']+)["']/g)].map((m) => m[1]);
    expect(specs).toEqual(["../../../js/core/lm.js"]);
  });
});
