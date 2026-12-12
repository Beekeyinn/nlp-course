// Loads every other module's problems once and normalises them. A module that fails to load is skipped and reported, not fatal.
import { normalizeProblem } from "../../core/mockexam.js";
import { modules } from "../registry.js";
import { withRubric } from "./rubrics.js";

const SELF = "mock-exam";

/** -> { pools, titles, failed: [{ id, message }], glossary (all modules merged), find(moduleId, problemId), rawOf(moduleId, problemId) }. */
export async function loadPools() {
  const list = modules.filter((m) => m.id !== SELF);
  const loaded = await Promise.all(
    list.map(async (m) => {
      try {
        const mod = await import(`../${m.id}.js`);
        return { m, problems: mod.problems ?? [], glossary: mod.glossary ?? {} };
      } catch (err) {
        return { m, error: err };
      }
    }),
  );
  const pools = {};
  const raw = {};
  const failed = [];
  const glossary = {};
  for (const r of loaded) {
    if (r.error) failed.push({ id: r.m.id, message: String(r.error?.message ?? r.error) });
    else Object.assign(glossary, r.glossary);
    if (!r.error && r.problems.length) {
      raw[r.m.id] = r.problems;
      pools[r.m.id] = r.problems.map((p) => normalizeProblem(withRubric(p), r.m.id));
    }
  }
  const titles = Object.fromEntries(modules.map((m) => [m.id, m.title]));
  return {
    pools,
    titles,
    failed,
    glossary,
    find: (moduleId, problemId) => pools[moduleId]?.find((p) => p.id === problemId),
    rawOf: (moduleId, problemId) => raw[moduleId]?.find((p) => p.id === problemId),
  };
}
