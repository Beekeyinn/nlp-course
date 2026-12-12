// Mock exam core. Pure: no DOM, storage or clock; page passes elapsed ms. Random only via makeRng, so a seed reproduces a paper.
// Exports (contract in docstring at each): EXAM SYLLABUS SAMPLE_PAPER categoryOf weightMap syllabusShares normalizeSeed drawModules buildPaper retryPaper samplePaper coverageRows givenRows normalizeProblem parseNumbers matchPart roundHalf markQuestion scorePaper weakTopics clock pacing.

import { makeRng } from "./attention.js";
import { parseNumbers, parseNumbersAll } from "./answers.js";

export { parseNumbers };

/** Paper rules. tol: absolute marking tolerance. computeCount: target compute questions. forced: modules every random paper must include. */
export const EXAM = Object.freeze({ questions: 6, attempt: 5, marks: 50, marksEach: 10, minutes: 90, minutesEach: 18, computeCount: 3, tol: 1e-3, forced: ["attention", "lstm"] });

// Rows [{ module, weight, problems_min }] from notes/syllabus-map.md section 6; mock-exam row dropped (weight 0).
export const SYLLABUS = Object.freeze(
  [
    ["attention", 0.1636, 5],
    ["lstm", 0.1364, 4],
    ["embeddings", 0.0682, 2],
    ["heatmaps", 0.0409, 2],
    ["tfidf-ngrams", 0.0682, 2],
    ["preprocessing", 0.1091, 3],
    ["evaluation", 0.0818, 2],
    ["foundation-rag", 0.2636, 8],
    ["ethics", 0.0682, 2],
  ].map(([module, weight, problems_min]) => Object.freeze({ module, weight, problems_min })),
);

// [{ n, moduleId, problemId }]: real 21.11.2025 paper, Q1-Q3 compute plus explain, Q4-Q6 theory.
export const SAMPLE_PAPER = Object.freeze(
  [
    ["attention", "exam-q1"],
    ["attention", "exam-q2"],
    ["attention", "exam-q3"],
    ["lstm", "exam-q4"],
    ["embeddings", "exam-q5"],
    ["heatmaps", "exam-q6"],
  ].map(([moduleId, problemId], i) => Object.freeze({ n: i + 1, moduleId, problemId })),
);

/** "essay" when type is "theory" or category is "essay"; else "compute". */
export const categoryOf = (p) => (p.type === "theory" || p.category === "essay" ? "essay" : "compute");

// ---- weights, seeds ----

/** Rows [{ module, weight, problems_min }] -> { module: weight * problems_min }. Object input passes through unchanged. */
export function weightMap(weights) {
  if (Array.isArray(weights)) return Object.fromEntries(weights.map((r) => [r.module, (r.weight ?? 0) * (r.problems_min ?? 1)]));
  return { ...weights };
}

/** Rows -> { module: weight } (syllabus share only, no problems_min). Object input passes through unchanged. */
export function syllabusShares(weights) {
  if (Array.isArray(weights)) return Object.fromEntries(weights.map((r) => [r.module, r.weight ?? 0]));
  return { ...weights };
}

/** number|string -> integer in [0, 2^32), or null when blank or not finite. */
export function normalizeSeed(x) {
  if (x === null || x === undefined || (typeof x === "string" && !x.trim())) return null;
  const n = typeof x === "string" ? Number(x.trim()) : Number(x);
  return Number.isFinite(n) ? Math.floor(Math.abs(n)) % 4294967296 : null;
}

// ---- drawing ----

/**
 * drawModules(eff, order, k, rngOrSeed, capacity?, forced = []) -> { picked, draws: [{ u, total, candidates: [{ module, weight, p }], picked, forced? }] }.
 * forced modules are picked first with no rng (draw has forced: true, u null); then weighted draws without replacement scan `order`: target = u * total, first running sum above it wins.
 * Bag refills only when empty (fewer eligible modules than k).
 */
export function drawModules(eff, order, k, rngOrSeed, capacity = null, forced = []) {
  const rng = typeof rngOrSeed === "function" ? rngOrSeed : makeRng(rngOrSeed);
  const eligible = order.filter((m) => eff[m] > 0);
  const left = capacity ? { ...capacity } : null;
  const picked = [];
  const draws = [];
  for (const f of forced.filter((m) => eligible.includes(m) && (!left || left[m] > 0)).slice(0, k)) {
    picked.push(f);
    draws.push({ u: null, total: null, candidates: [], picked: f, forced: true });
    if (left) left[f] -= 1;
  }
  let bag = eligible.filter((m) => !picked.includes(m));
  while (picked.length < k && eligible.length) {
    if (left) bag = bag.filter((m) => left[m] > 0);
    if (!bag.length) bag = eligible.filter((m) => !left || left[m] > 0);
    if (!bag.length) break;
    const total = bag.reduce((s, m) => s + eff[m], 0);
    const u = rng();
    const target = u * total;
    let acc = 0;
    let pick = bag[bag.length - 1];
    for (const m of bag) {
      acc += eff[m];
      if (target < acc) {
        pick = m;
        break;
      }
    }
    draws.push({ u, total, candidates: bag.map((m) => ({ module: m, weight: eff[m], p: eff[m] / total })), picked: pick });
    picked.push(pick);
    if (left) left[pick] -= 1;
    bag = bag.filter((m) => m !== pick);
  }
  return { picked, draws };
}

// Fisher-Yates in place, j from n-1 down to 1, r = floor(rng() * (j + 1)).
function shuffle(arr, rng) {
  for (let j = arr.length - 1; j > 0; j--) {
    const r = Math.floor(rng() * (j + 1));
    [arr[j], arr[r]] = [arr[r], arr[j]];
  }
  return arr;
}

const countBy = (ids) => ids.reduce((c, m) => ((c[m] = (c[m] ?? 0) + 1), c), {});

/**
 * buildPaper(pools, weights, seed, { questions = 6, computeCount = 3, marksEach = 10, mode = "random", forced = EXAM.forced }) -> { mode, seed, questions, draws, eff, coverage }.
 * forced modules present in pools (attention, lstm) take the first slots, no rng. rng order: weighted draws for the rest, flexible-slot shuffle, problem picks. Compute first.
 */
export function buildPaper(pools, weights, seed, opts = {}) {
  const { questions: k = EXAM.questions, computeCount = EXAM.computeCount, marksEach = EXAM.marksEach, mode = "random", forced = EXAM.forced } = opts;
  const s = normalizeSeed(seed) ?? 1;
  const rng = makeRng(s);
  const order = Object.keys(pools).filter((m) => pools[m]?.length);
  const w = weightMap(weights);
  let eff = Object.fromEntries(order.map((m) => [m, Math.max(0, w[m] ?? 0)]));
  if (order.every((m) => !(eff[m] > 0))) eff = Object.fromEntries(order.map((m) => [m, 1]));
  const capacity = Object.fromEntries(order.map((m) => [m, pools[m].length]));
  const { picked, draws } = drawModules(eff, order, k, rng, capacity, forced);

  const used = new Set();
  const items = (m, cat) => pools[m].filter((p) => categoryOf(p) === cat && !used.has(`${m}/${p.id}`));
  const cat = new Array(picked.length);
  const flex = [];
  let forcedCompute = 0;
  picked.forEach((m, i) => {
    const c = items(m, "compute").length > 0;
    const e = items(m, "essay").length > 0;
    if (c && !e) {
      cat[i] = "compute";
      forcedCompute++;
    } else if (e && !c) cat[i] = "essay";
    else flex.push(i);
  });
  shuffle(flex, rng);
  const needCompute = Math.max(0, Math.min(computeCount - forcedCompute, flex.length));
  flex.forEach((i, j) => (cat[i] = j < needCompute ? "compute" : "essay"));

  const chosen = [];
  picked.forEach((m, i) => {
    let c = cat[i];
    let list = items(m, c);
    if (!list.length) {
      c = c === "compute" ? "essay" : "compute";
      list = items(m, c);
    }
    if (!list.length) return;
    const pref = list.filter((p) => p.marks === marksEach);
    const from = pref.length ? pref : list;
    const p = from[Math.floor(rng() * from.length)];
    used.add(`${m}/${p.id}`);
    chosen.push({ moduleId: m, problemId: p.id, category: c, marks: marksEach, sourceMarks: p.marks ?? marksEach, scale: marksEach / (p.marks || marksEach), drawIndex: i });
  });
  chosen.sort((a, b) => (a.category === b.category ? 0 : a.category === "compute" ? -1 : 1) || a.drawIndex - b.drawIndex);
  const qs = chosen.map((q, i) => ({ n: i + 1, ...q }));
  return { mode, seed: s, questions: qs, draws, eff, coverage: countBy(qs.map((q) => q.moduleId)) };
}

/** buildPaper over only the listed modules (mode "retry", nothing forced); module reuse allowed when fewer than 6 modules. */
export function retryPaper(pools, weights, moduleIds, seed, opts = {}) {
  const only = Object.fromEntries(moduleIds.filter((m) => pools[m]?.length).map((m) => [m, pools[m]]));
  return buildPaper(only, weights, seed, { ...opts, mode: "retry", forced: [] });
}

/** Fixed 21.11.2025 paper from pools -> { mode: "sample", seed: null, questions, draws: [], eff: {}, missing, coverage }. */
export function samplePaper(pools) {
  const questions = [];
  const missing = [];
  for (const s of SAMPLE_PAPER) {
    const p = pools[s.moduleId]?.find((x) => x.id === s.problemId);
    if (!p) {
      missing.push(s);
      continue;
    }
    questions.push({ n: questions.length + 1, moduleId: s.moduleId, problemId: s.problemId, category: categoryOf(p), marks: EXAM.marksEach, sourceMarks: p.marks ?? EXAM.marksEach, scale: EXAM.marksEach / (p.marks || EXAM.marksEach), drawIndex: questions.length });
  }
  return { mode: "sample", seed: null, questions, draws: [], eff: {}, missing, coverage: countBy(questions.map((q) => q.moduleId)) };
}

/** [{ moduleId, weight, expected, count, share }] per module; expected = weight * questions, share = count / questions. */
export function coverageRows(paper, weights, moduleIds = null) {
  const sh = syllabusShares(weights);
  const ids = moduleIds ?? Object.keys(sh);
  const n = paper.questions.length || 1;
  return ids.map((moduleId) => {
    const count = paper.coverage?.[moduleId] ?? 0;
    return { moduleId, weight: sh[moduleId] ?? 0, expected: (sh[moduleId] ?? 0) * n, count, share: count / n };
  });
}

// ---- display of a problem's given data ----

const tidy = (v) => (typeof v === "number" ? (Number.isInteger(v) ? String(v) : String(+v.toFixed(6))) : v);
const isNums = (a) => Array.isArray(a) && a.every((x) => typeof x === "number");

function showValue(v) {
  if (typeof v === "number") return { text: String(tidy(v)), multiline: false };
  if (typeof v === "boolean") return { text: v ? "yes" : "no", multiline: false };
  if (typeof v === "string") return { text: `"${v}"`, multiline: v.length > 60 || v.includes("\n") };
  if (v === null || v === undefined) return { text: "not defined", multiline: false };
  if (isNums(v)) return { text: `[${v.map(tidy).join(", ")}]`, multiline: false };
  if (Array.isArray(v) && v.every(isNums)) return { text: v.map((r) => `[${r.map(tidy).join(", ")}]`).join("\n"), multiline: true };
  if (Array.isArray(v)) return { text: v.map(oneLine).join("\n"), multiline: true };
  return { text: Object.entries(v).map(([k, x]) => `${k} = ${oneLine(x)}`).join("\n"), multiline: true };
}

// Nested value on one line: [1, 2], {a: 1, b: [2]}, "text".
function oneLine(v) {
  if (Array.isArray(v)) return `[${v.map(oneLine).join(", ")}]`;
  if (v && typeof v === "object") return `{${Object.entries(v).map(([k, x]) => `${k}: ${oneLine(x)}`).join(", ")}}`;
  return showValue(v).text;
}

/** given object -> [{ name, text, multiline }] for display. */
export function givenRows(given) {
  return Object.entries(given ?? {}).map(([name, v]) => ({ name, ...showValue(v) }));
}

// ---- problem normalisation (module problems have slightly different shapes) ----

const flat = (v) =>
  [].concat(v)
    .flat(Infinity)
    .map((x) => (typeof x === "boolean" ? Number(x) : x));

const clone = (g) => {
  try {
    return structuredClone(g);
  } catch {
    return g;
  }
};

const AUTO_ROW = /worked|numeric|calculat|comput/i;
const AUTO_SHARE = 0.4;

/**
 * normalizeProblem(p, moduleId) -> { moduleId, id, category, mode, marks, title, tag, source, prompt, ask, given, parts: [{ label }], expected(), rubric, rubricIsFallback, autoRow, mistakes }.
 * mode: rubric and parts "mixed"; parts only "numeric"; else "essay". expected() -> (number|string)[][]; autoRow: rubric row marked from numbers, else -1.
 * mixed with no row matching AUTO_ROW gets a synthetic last row "Numeric answers (auto-marked)" worth AUTO_SHARE (40%) of the final marks, so correct numbers always earn.
 */
export function normalizeProblem(p, moduleId) {
  const given = p.given ?? {};
  const own = Array.isArray(p.parts) ? p.parts : [];
  const parts = own.length || typeof p.answer !== "function" || p.type === "theory" ? own : [{ label: "Answer", answer: () => p.answer() }];
  const hasRubric = Array.isArray(p.modelAnswer) && p.modelAnswer.length > 0;
  const mode = hasRubric ? (parts.length ? "mixed" : "essay") : parts.length ? "numeric" : "essay";
  const marks = p.marks ?? EXAM.marksEach;
  const rows = hasRubric
    ? p.modelAnswer.map((r) => ({ part: r.part, marks: r.marks, text: r.text ?? "", tex: r.tex ?? "", inWords: r.inWords ?? "", earn: r.earn ?? "" }))
    : mode === "essay"
      ? [{ part: "Overall (self-mark against the topic)", marks, text: "", tex: "", inWords: "", earn: "Tick when your answer covers the topic with a definition, a reason and an example." }]
      : null;
  let autoRow = mode === "mixed" ? rows.findIndex((r) => AUTO_ROW.test(r.part)) : -1;
  const rubric = rows;
  if (mode === "mixed" && autoRow < 0) {
    const sum = rows.reduce((t, r) => t + r.marks, 0);
    const earn = "Marked automatically from the numbers you typed in the answer boxes.";
    rows.push({ part: "Numeric answers (auto-marked)", marks: Math.round((sum * AUTO_SHARE * 100) / (1 - AUTO_SHARE)) / 100, text: "", tex: "", inWords: "", earn });
    autoRow = rows.length - 1;
  }
  return {
    moduleId,
    id: p.id,
    category: categoryOf(p),
    mode,
    marks,
    title: p.title ?? p.id,
    tag: p.tag ?? "",
    source: p.source ?? "",
    prompt: p.prompt ?? "",
    ask: p.ask ?? "",
    given: givenRows(given),
    parts: parts.map((x) => ({ label: x.label })),
    expected: () =>
      parts.map((x) => {
        try {
          return flat(x.answer(clone(given)));
        } catch {
          return [];
        }
      }),
    rubric,
    rubricIsFallback: !hasRubric && mode === "essay",
    autoRow,
    mistakes: Array.isArray(p.mistakes) ? p.mistakes : [],
  };
}

// ---- marking ----

/** Nearest 0.5. */
export const roundHalf = (x) => Math.round(x * 2) / 2;

/** matchPart(text, want, tol) -> { hits, total, ok, got, want, perValue }. Position by position; ambiguous commas pick the reading whose length equals want; absolute tol or 1e-6 relative; strings compare case-insensitive. */
export function matchPart(text, want, tol = EXAM.tol) {
  const total = want.length;
  if (want.some((x) => typeof x === "string")) {
    const got = String(text ?? "")
      .split(/[,;\n]+/)
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean);
    const perValue = want.map((w, i) => got[i] === String(w).trim().toLowerCase());
    const hits = perValue.filter(Boolean).length;
    return { hits, total, ok: total > 0 && hits === total && got.length === total, got, want, perValue };
  }
  const readings = parseNumbersAll(text);
  const got = readings.find((r) => r.length === total) ?? readings[0];
  const perValue = want.map((w, i) => Number.isFinite(got[i]) && Math.abs(got[i] - w) <= Math.max(tol, 1e-6 * Math.abs(w)));
  const hits = perValue.filter(Boolean).length;
  return { hits, total, ok: total > 0 && hits === total && got.length === total, got, want, perValue };
}

/** Numeric marks: share of correct numbers across all parts times max, to the nearest half mark. */
function markNumeric(spec, response, { max, tol }) {
  const exp = spec.expected();
  const parts = exp.map((want, i) => matchPart(response.parts?.[i] ?? "", want, tol));
  const hits = parts.reduce((s, p) => s + p.hits, 0);
  const total = parts.reduce((s, p) => s + p.total, 0);
  const fraction = total ? hits / total : 0;
  return { hits, total, fraction, parts, earned: roundHalf(max * fraction) };
}

/** Rubric marks: ticked rows earn marks scaled so the rubric adds up to max. The auto row earns by numeric fraction. */
function markRubric(spec, response, numeric, max) {
  const rows = spec.rubric;
  const sum = rows.reduce((s, r) => s + r.marks, 0) || 1;
  const scale = max / sum;
  const out = rows.map((r, i) => {
    const full = r.marks * scale;
    if (i === spec.autoRow && numeric) return { earned: roundHalf(full * numeric.fraction), max: full, auto: true };
    const on = Boolean(response.ticks?.[i]);
    return { earned: on ? full : 0, max: full, auto: false };
  });
  return { rows: out, earned: roundHalf(Math.min(max, out.reduce((s, r) => s + r.earned, 0))) };
}

/**
 * markQuestion(spec, response { skipped?, parts: string[], ticks: boolean[] }, { max, tol }) -> { earned, max, numeric, rubric }.
 * numeric mode: share of correct numbers; mixed or essay: ticked rubric rows scaled to max, autoRow (matched or synthetic, see normalizeProblem) earns by numeric share.
 */
export function markQuestion(spec, response, { max = EXAM.marksEach, tol = EXAM.tol } = {}) {
  if (response.skipped) return { earned: 0, max, numeric: null, rubric: null };
  const numeric = spec.parts.length ? markNumeric(spec, response, { max, tol }) : null;
  if (spec.mode === "numeric") return { earned: numeric.earned, max, numeric, rubric: null };
  const rubric = markRubric(spec, response, numeric, max);
  return { earned: rubric.earned, max, numeric, rubric };
}

/**
 * scorePaper(paper, awards [{ skipped, earned }], { attempt = 5 }) -> { perQuestion: [{ n, moduleId, max, earned, status, lost }], total, max, counted, notCounted, skipped }.
 * Best `attempt` non-skipped questions count (earned desc, then lower n); status "counted"|"not-counted"|"skipped"; lost only on counted.
 */
export function scorePaper(paper, awards, { attempt = EXAM.attempt } = {}) {
  const qs = paper.questions;
  const attempted = qs.map((q, i) => ({ q, i, a: awards[i] ?? { skipped: false, earned: 0 } })).filter((x) => !x.a.skipped);
  attempted.sort((x, y) => y.a.earned - x.a.earned || x.q.n - y.q.n);
  const counted = new Set(attempted.slice(0, attempt).map((x) => x.i));
  const perQuestion = qs.map((q, i) => {
    const a = awards[i] ?? { skipped: false, earned: 0 };
    const status = a.skipped ? "skipped" : counted.has(i) ? "counted" : "not-counted";
    return { n: q.n, moduleId: q.moduleId, max: q.marks, earned: a.skipped ? 0 : a.earned, status, lost: status === "counted" ? q.marks - a.earned : 0 };
  });
  const total = perQuestion.filter((p) => p.status === "counted").reduce((s, p) => s + p.earned, 0);
  const max = Math.min(attempt, qs.length) * (qs[0]?.marks ?? EXAM.marksEach);
  return {
    perQuestion,
    total,
    max,
    counted: perQuestion.filter((p) => p.status === "counted").map((p) => p.n),
    notCounted: perQuestion.filter((p) => p.status === "not-counted").map((p) => p.n),
    skipped: perQuestion.filter((p) => p.status === "skipped").map((p) => p.n),
  };
}

/** weakTopics(scored, weights) -> [{ moduleId, lost, questions, weight, priority }]; priority = lost * syllabus weight, descending, ties by lost then id. */
export function weakTopics(scored, weights) {
  const sh = syllabusShares(weights);
  const by = {};
  for (const p of scored.perQuestion) {
    if (p.status !== "counted" || !(p.lost > 0)) continue;
    const t = (by[p.moduleId] ??= { moduleId: p.moduleId, lost: 0, questions: [] });
    t.lost += p.lost;
    t.questions.push(p.n);
  }
  return Object.values(by)
    .map((t) => ({ ...t, weight: sh[t.moduleId] ?? 0, priority: t.lost * (sh[t.moduleId] ?? 0) }))
    .sort((a, b) => b.priority - a.priority || b.lost - a.lost || a.moduleId.localeCompare(b.moduleId));
}

// ---- time arithmetic (caller supplies elapsed milliseconds) ----

/** "MM:SS", ceil to whole seconds, never negative. */
export function clock(ms) {
  const t = Math.ceil(Math.max(0, ms) / 1000);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

/**
 * pacing(elapsedMs, answered, { minutes = 90, slotMinutes = 18 }) -> { elapsedMs, remainingMs, timeUp, slot (1..5), slotStartMin, slotEndMin, slotLeftMs, expectedDone, status, fraction }.
 * expectedDone = whole slots finished; status "time up"|"ahead" (answered > expectedDone)|"on pace"|"behind".
 */
export function pacing(elapsedMs, answered, { minutes = EXAM.minutes, slotMinutes = EXAM.minutesEach } = {}) {
  const total = minutes * 60000;
  const slotMs = slotMinutes * 60000;
  const slots = Math.round(minutes / slotMinutes);
  const e = Math.max(0, elapsedMs);
  const timeUp = e >= total;
  const slot = Math.min(slots, Math.floor(e / slotMs) + 1);
  const expectedDone = Math.min(slots, Math.floor(e / slotMs));
  const status = timeUp ? "time up" : answered > expectedDone ? "ahead" : answered === expectedDone ? "on pace" : "behind";
  return {
    elapsedMs: e,
    remainingMs: Math.max(0, total - e),
    timeUp,
    slot,
    slotStartMin: (slot - 1) * slotMinutes,
    slotEndMin: slot * slotMinutes,
    slotLeftMs: Math.max(0, slot * slotMs - e),
    expectedDone,
    status,
    fraction: Math.min(1, e / total),
  };
}
