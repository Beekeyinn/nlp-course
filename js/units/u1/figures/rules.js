// 1.4.3 figure states: hand-written rules run live on small inputs, and where they break. Counts are computed by the rules themselves.
import { ruleTag } from "../../../core/preprocessing.js";
import { fmt } from "../../../ui/format.js";
import { rowsFigure } from "./rows.js";

const int = (x) => fmt(x, 0);
const PLURAL_GOLD = { cats: true, bus: false, dog: false };
const GREET = ["Hello there", "Hi Ram", "I like this"];
const DATE = /\d{4}-\d{2}-\d{2}/;
const DATE_TEXT = "Exam on 2026-11-21 at 17:30";
const PLACES = new Set(["Kathmandu", "Pokhara", "Jordan"]);
const GAZ = [["Kathmandu and Biratnagar", null], ["Jordan scored a goal", "Jordan is a person here"]];
const ELIZA = /^I am (.*)$/i;
const TALK = ["I am sad", "I am tired of rules", "The weather is nice"];
// [text, gold label]; the rule is "if the text contains good, label it positive"
const STREAM = [["The movie is good", "positive"], ["The food was good", "positive"], ["The movie is not good", "negative"], ["Not a good idea", "negative"], ["Terrible acting", "negative"]];
const MIXED = "Ma bank jaanchu today";

export const endsInS = (w) => w.endsWith("s");
export const isGreeting = (s) => /\b(hello|hi)\b/i.test(s);
export const goodRule = (s) => (/\bgood\b/i.test(s) ? "positive" : null);
export const elizaReply = (s) => (ELIZA.test(s) ? s.replace(ELIZA, "How long have you been $1?") : "Please go on.");

// a case fails when the rule says the wrong label, or stays silent on a positive
const fails = (r) => (r.said ? r.said !== r.gold : r.gold === "positive");

/** How the one-line sentiment rule fares on the stream. */
export function rulesFacts() {
  const rows = STREAM.map(([t, gold]) => ({ t, gold, said: goodRule(t) }));
  const wrong = rows.filter((r) => r.said && r.said !== r.gold).length;
  const silent = rows.filter((r) => !r.said && r.gold === "positive").length;
  return { rows, n: rows.length, wrong, silent, failures: wrong + silent, dateOk: DATE.exec(DATE_TEXT)?.[0], dateBad: DATE.test("9999-99-99") };
}

export function rulesStates() {
  const f = rulesFacts();
  const words = Object.keys(PLURAL_GOLD);
  const mixed = MIXED.split(" ");
  const fallback = mixed.filter((w, i) => ruleTag(w, i === 0).rule === "default tag");
  const cum = f.rows.map((_, i) => f.rows.slice(0, i + 1).filter(fails).length);
  return [
    {
      rows: [
        { label: "Rule 1: if a word ends in s, call it plural", chips: words.map((w) => ({ t: w, sub: endsInS(w) ? (PLURAL_GOLD[w] ? "plural" : "plural (wrong)") : "no match", cls: endsInS(w) ? (PLURAL_GOLD[w] ? "is-win" : "is-miss") : "is-off" })) },
        { label: "Rule 2: if the sentence has hello or hi, call it a greeting", chips: GREET.map((s) => ({ t: s, sub: isGreeting(s) ? "greeting" : "no match", cls: isGreeting(s) ? "is-win" : "is-off" })) },
      ],
      note: "Each rule is tested on each input in order.",
    },
    {
      rows: [
        { label: "Pattern: four digits, a hyphen, two digits, a hyphen, two digits", chips: [{ t: "\\d{4}", sub: "four digits" }, { t: "-" }, { t: "\\d{2}", sub: "two digits" }, { t: "-" }, { t: "\\d{2}", sub: "two digits" }].map((c) => ({ ...c, cls: "is-sub" })) },
        { label: DATE_TEXT, chips: [{ t: f.dateOk ?? "no match", sub: "matched", cls: f.dateOk ? "is-win" : "is-off" }] },
        { label: "It also matches a string that is not a date", chips: [{ t: "9999-99-99", sub: f.dateBad ? "matches, not a date" : "no match", cls: f.dateBad ? "is-miss" : "is-off" }] },
      ],
      note: "The pattern is matched against the sentence.",
    },
    {
      rows: [
        { label: `Gazetteer of known places (${int(PLACES.size)})`, chips: [...PLACES].map((t) => ({ t, cls: "is-sub" })) },
        ...GAZ.map(([s, why]) => ({
          label: s,
          chips: s.split(" ").filter((w) => /^\p{Lu}/u.test(w)).map((w) => ({ t: w, sub: PLACES.has(w) ? (why ? "LOC (wrong)" : "LOC") : "not in the list", cls: PLACES.has(w) ? (why ? "is-miss" : "is-win") : "is-off" })),
          hint: why ?? "A new town name stays untagged.",
        })),
      ],
    },
    {
      rows: TALK.map((s) => ({ label: `User: ${s}`, chips: [{ t: elizaReply(s), sub: ELIZA.test(s) ? "pattern: I am X" : "no pattern: default reply", cls: ELIZA.test(s) ? "is-win" : "is-off" }] })),
      note: "Each reply fills a template from the matched pattern.",
    },
    {
      rows: [
        { label: "Readable", chips: [{ t: "IF ends in s THEN plural", sub: "you can see why it fired", cls: "is-on" }] },
        { label: "No training data", chips: [{ t: "regex for dates", sub: "works from day one", cls: "is-on" }] },
        { label: "Easy to patch", chips: [{ t: "add a name to the gazetteer", sub: "one line", cls: "is-on" }] },
      ],
    },
    {
      rows: [
        { label: "Rule: if the text contains good, label it positive", chips: f.rows.map((r) => ({ t: r.t, sub: `rule: ${r.said ?? "silent"}; should be ${r.gold}`, cls: fails(r) ? "is-miss" : "is-win" })) },
      ],
      note: `${int(f.wrong)} wrong and ${int(f.silent)} missed of ${int(f.n)}. Each exception needs another rule.`,
    },
    {
      rows: [
        { label: "Suffix rule on friendly", chips: [{ t: "friendly", sub: `rule: ${ruleTag("friendly").tag}; it is JJ`, cls: "is-miss" }] },
        { label: "Slang the author never listed", chips: [{ t: "lit", sub: `${ruleTag("lit").tag}: ${ruleTag("lit").rule}`, cls: "is-miss" }] },
        { label: `Mixed-language text: ${MIXED}`, chips: mixed.map((w, i) => ({ t: w, sub: `${ruleTag(w, i === 0).tag}: ${ruleTag(w, i === 0).rule}`, cls: fallback.includes(w) ? "is-miss" : "is-win" })) },
      ],
      note: `${int(fallback.length)} of ${int(mixed.length)} words fall back to the default tag. No rule covers them.`,
    },
    {
      rows: [{ label: "Failures found so far, each needing a new rule", bars: cum.map((v, i) => ({ label: `after ${int(i + 1)} case${i ? "s" : ""}`, value: v, max: Math.max(1, cum.at(-1)), text: int(v) })) }],
      note: "Each failing case would need one more hand-written rule.",
    },
  ];
}

export const rulesFigure = rowsFigure(() => rulesStates());
