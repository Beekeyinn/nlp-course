// Family toy (BERT, GPT, T5, LLaMA) for the Unit 5 bind modules. Pure; imports only js/core/lm.js.
import { FAM_VEC, FAM_WORDS, famForward } from "../../../js/core/lm.js";

export const FAM_KINDS = ["bert", "gpt", "t5", "llama"];

// True when any number inside v is NaN or +-Infinity.
const bad = (v) => (Array.isArray(v) ? v.some(bad) : v && typeof v === "object" ? Object.values(v).some(bad) : typeof v === "number" && !Number.isFinite(v));

// Deep copy minus every array that holds a non-finite number (causal `mask`, `att.scaled`).
const clean = (v) =>
  Array.isArray(v)
    ? bad(v) ? undefined : v.map(clean)
    : v && typeof v === "object"
      ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)]).filter(([, x]) => x !== undefined))
      : v;

// famForward + words + tokens, all numbers finite. Drops gpt/llama `mask`, `att.scaled` (-Infinity).
// Throws on a token outside the toy vocabulary (famForward would give it a zero vector).
export function familyData(kind, tokens) {
  if (!FAM_KINDS.includes(kind)) throw new Error(`familyData: unknown kind "${kind}"`);
  if (!Array.isArray(tokens) || tokens.length === 0) throw new Error("familyData: tokens must be a non-empty array");
  const unknown = tokens.filter((t) => !Object.hasOwn(FAM_VEC, t));
  if (unknown.length) throw new Error(`familyData: unknown token ${unknown.map((t) => `"${t}"`).join(", ")}; allowed: ${FAM_WORDS.join(", ")}`);
  return { ...clean(famForward(kind, tokens)), words: [...FAM_WORDS], tokens: [...tokens] };
}
