// R72 wiring check: behaviour, not registry source text. Used by the per-subject tests.
import { expect } from "vitest";

/** registry[id].load() resolves { subject, bind }, bind(subject) gives { values, compute }, figures are React.lazy. */
export async function expectRegistryWired(id, { figures = ["intuition", "see"] } = {}) {
  const { registry } = await import("../subjects/registry.js");
  const entry = registry[id];
  expect(entry, `${id} is in the registry`).toBeDefined();
  expect(entry.bind, "bind is not a static registry field").toBeUndefined();
  const mod = await entry.load();
  expect(mod.subject.id).toBe(id);
  expect(typeof mod.bind).toBe("function");
  const bound = mod.bind(mod.subject);
  expect(bound.values).toBeTruthy();
  expect(bound).toHaveProperty("compute");
  for (const key of figures) expect(entry.figures[key]?.$$typeof, `${id} ${key} figure`).toBe(Symbol.for("react.lazy"));
}
