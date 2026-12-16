// 1.4.3 binding: rules ported from the old DOM figure. Raw numbers top level, values.f 4-dp strings, values.s display strings (sentences, labels, joined words; tests skip them).
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// The page's hand rules. Exported: the Intuition figure runs the same ones on typed text.
export const pluralRule = (w) => (/s$/i.test(w) ? "plural" : null);
export const greetingRule = (t) => /\b(?:hello|hi)\b/i.exec(t)?.[0] ?? null;
export const dateRule = (t) => /\d{4}-\d{2}-\d{2}/.exec(t)?.[0] ?? null;
export const goodRule = (t) => (/\bgood\b/i.test(t) ? "positive" : null);

// [text, correct label]. The sentiment rule is scored on these.
const STREAM = [
  ["The movie is good", "positive"],
  ["The food was good", "positive"],
  ["The movie is not good", "negative"],
  ["Not a good idea", "negative"],
  ["Terrible acting", "negative"],
];
const DATE_TEXT = "Exam on 2026-11-21 at 17:30";
const GREET_TEXT = "Hello there";

// Compute-question input: another rule (ends in s => plural), not the worked stream, so the answer cannot be recalled.
const WORDS = [
  ["cats", "plural"],
  ["bus", "singular"],
  ["dogs", "plural"],
  ["books", "plural"],
  ["glass", "singular"],
  ["mice", "plural"],
  ["dog", "singular"],
];

// said = the rule's label or null when silent; gold = the correct label. target = the label the rule can output.
function score(items, target) {
  const calls = items.filter((x) => x.said === target);
  const tp = calls.filter((x) => x.gold === target).length;
  const fp = calls.length - tp;
  const fn = items.filter((x) => x.said !== target && x.gold === target).length;
  const n = items.length;
  return {
    n,
    tp,
    fp,
    fn,
    tn: n - tp - fp - fn,
    fired: calls.length,
    realPos: tp + fn,
    right: n - fp - fn,
    precision: tp / calls.length,
    recall: tp / (tp + fn),
    coverage: calls.length / n,
    accuracy: (n - fp - fn) / n,
    errorShare: fp / calls.length,
  };
}

// A call is right when it matches the correct label; silence is right on a non-target label and a miss on a target one.
const verdict = (x, target) => (x.said === target ? (x.gold === target ? "right" : "wrong") : x.gold === target ? "missed" : "right");

export function bind() {
  const rows = STREAM.map(([text, gold]) => ({ text, gold, said: goodRule(text) }));
  const c = score(rows, "positive");
  const verdicts = rows.map((r) => verdict(r, "positive"));
  // Failures after 0..n sentences: the See-it counter and the rules-needed count.
  const running = [0, ...verdicts.map((_, i) => verdicts.slice(0, i + 1).filter((v) => v !== "right").length)];

  const altRows = WORDS.map(([w, gold]) => ({ w, gold, said: pluralRule(w) }));
  const a = score(
    altRows.map((r) => ({ said: r.said, gold: r.gold })),
    "plural",
  );
  const named = (label) => WORDS.filter(([, g]) => g === label).map(([w]) => w).join(", ");

  const raw = {
    ...c,
    failures: c.fp + c.fn,
    running,
    // Fact, not computed: Weizenbaum's ELIZA paper, the year the theory beat quotes.
    elizaYear: 1966,
    alt: a,
  };

  const s = {
    sentences: rows.map((r) => r.text),
    gold: rows.map((r) => r.gold),
    said: rows.map((r) => r.said ?? "silent"),
    verdict: verdicts,
    fine: rows[0].text,
    negated: rows[2].text,
    dateText: DATE_TEXT,
    dateMatch: dateRule(DATE_TEXT),
    presets: [...rows.map((r) => r.text), DATE_TEXT, GREET_TEXT],
  };

  // Right value plus three common mistakes (error share, accuracy, recall), ascending so the position gives nothing away.
  const options = [a.errorShare, a.accuracy, a.precision, a.recall].sort((x, y) => x - y);

  return {
    values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), s },
    compute: { input: { plural: named("plural"), singular: named("singular") }, options, labels: { plural: "plural words", singular: "singular words" } },
  };
}
