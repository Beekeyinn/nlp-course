// 5.1.3 bind: raw numbers top level, values.f 4-dp strings, values.c count strings, values.s display words. Numbers from js/core.
import { headParams } from "../../../js/core/foundation.js";
import { MODEL_PRESETS, loraSummary, modelParams } from "../../../js/core/lm.js";
import { fmtTree } from "./fmt-tree.js";

// Compute input: not the worked 3-class task.
const ALT = { width: 1024, classes: 5 };

// Route names for the decision walk. Display only.
const NAMES = { head: "feature extraction", lora: "LoRA", full: "full fine-tuning" };

// Counts: 10000 and up get thousands separators, smaller stay bare (site rule, as 5.1.4).
const commas = (n) => (n >= 10000 ? n.toLocaleString("en-US") : String(n));
const counts = (o) =>
  Object.fromEntries(
    Object.entries(o)
      .filter(([, v]) => Number.isInteger(v))
      .map(([k, v]) => [k, commas(v)]),
  );

export function bind(subject) {
  const { examples: ex, facts } = subject.data;
  const bert = MODEL_PRESETS.bert;
  const d = bert.dModel;
  const total = modelParams(bert).total;
  const pct = (n) => (100 * n) / total;

  // Convention: feature extraction trains the head; LoRA and full counts leave the head out (modelParams skips biases and norms, so adding the head to it would fake precision).
  const classes = ex.task.classes;
  const head = { classes, weights: d * classes, params: headParams(d, classes) };
  head.pct = pct(head.params);

  // LoRA on d x d matrices (query and value), every layer. a: A is r x k. b: B is d x r.
  const { r, targets } = ex.lora;
  const ls = loraSummary({ d, k: d, r, targets, layers: bert.layers });
  const lora = { r, targets, a: r * d, b: d * r, perMatrix: ls.perMatrix, perLayer: ls.perLayer, total: ls.total, adapted: ls.adapted, pct: pct(ls.total) };

  const full = { total, frozen: 0, pct: pct(total) };

  // Decision walk, order of the theory list: most adaptation and resources, then memory or tasks, else the quick head baseline.
  // The figure draws two question boxes: keep scenario.resources "limited".
  const sc = ex.scenario;
  const q1 = sc.resources === "plenty";
  const q2 = sc.memory === "tight" || sc.tasks === "many";
  const route = q1 ? "full" : q2 ? "lora" : "head";
  const trained = { head: head.params, lora: lora.total, full: total };
  const pick = { count: trained[route], pct: pct(trained[route]) };

  // Compute question: head for the alternative input, and the three real mistakes.
  const alt = {
    right: headParams(ALT.width, ALT.classes),
    noBias: ALT.width * ALT.classes, // bias forgotten
    added: ALT.width + ALT.classes, // width and classes added
    fewer: ALT.classes - 1,
    minusOne: headParams(ALT.width, ALT.classes - 1), // one class too few
  };

  const raw = {
    layers: bert.layers,
    dModel: d,
    classes,
    r,
    targets,
    total, // counted: published about 110 million stays in facts and values.published, never joined
    published: facts.bertBasePublished.value,
    head,
    lora,
    full,
    pick,
    alt,
  };

  // values.s = display strings (the only strings among the values, with the facts unit and cite): published size, scenario words, walk answers, route name.
  const s = {
    pubTotal: `${facts.bertBasePublished.value / 1e6} million`,
    resources: sc.resources,
    memory: sc.memory,
    tasks: sc.tasks,
    q1: q1 ? "yes" : "no",
    q2: q2 ? "yes" : "no",
    pick: NAMES[route],
  };

  const c = { total: commas(total), head: counts(head), lora: counts(lora), full: counts(full), pick: { count: commas(pick.count) } };

  // Ascending, as the text's options and why: added, one class too few, no bias, right.
  const options = [alt.added, alt.minusOne, alt.noBias, alt.right];

  return {
    values: { ...raw, facts, f: fmtTree(raw), c, s },
    compute: { input: { ...ALT }, options, labels: { width: "encoder width", classes: "number of classes" } },
  };
}
