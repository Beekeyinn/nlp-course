// 9.1.1 binding. Takes loaded text subject. Raw numbers top level; n = trimmed strings, t = word strings.
// Every number from js/core. Cards and citations are precomputed here so figures print, never compute.
import { matchScore } from "../../../js/core/ethics.js";
import { rate } from "../../../js/core/safety.js";
import { fmtTree } from "./fmt-tree.js";
import { trim4 as plain } from "./u9-shared.js";

const WORD = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const joinAnd = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);

export function bind(subject) {
  const D = subject.data;
  // Risk name -> code: position in data.risks, from 1.
  const code = (risk) => {
    const i = D.risks.indexOf(risk);
    if (i < 0) throw new Error(`u9-1-1: risk "${risk}" is not in data.risks`);
    return i + 1;
  };

  const workedKey = D.scenarios.map((s) => code(s.risk));
  const key = D.practice.map((p) => code(p.risk));
  const chosen = D.practiceAnswer.map(code);
  if (chosen.length !== key.length) throw new Error("u9-1-1: data.practiceAnswer and data.practice differ in length");

  const C = D.case;
  const scenario = D.scenarios.find((s) => s.id === C.id);
  if (!scenario) throw new Error(`u9-1-1: case ${C.id} is not in data.scenarios`);
  const missing = C.cited - C.found;
  const undisclosed = C.disclosed ? 0 : 1;
  const open = missing + C.biasFlags + C.sensitive + undisclosed;

  // Compute question: chosen codes against the key, and the mistake behind each wrong option.
  const score = matchScore(chosen, key);
  const answered = chosen.filter((c) => c !== null).length;
  const alt = { score, worked: matchScore(chosen, workedKey), answered, share: rate(score, answered) };
  const same = chosen.map((c, i) => c === key[i]);

  const raw = {
    count: D.practice.length,
    riskCount: D.risks.length,
    key,
    workedKey,
    case: { id: C.id, text: C.text, risk: scenario.risk, code: code(scenario.risk), biasFlags: C.biasFlags, sensitive: C.sensitive, undisclosed },
    cite: { cited: C.cited, found: C.found, missing, share: rate(C.found, C.cited) },
    open,
    alt,
  };

  const t = {
    legend: D.risks.map((r, i) => `${i + 1} for ${r.toLowerCase()}`).join(", "),
    workedKey: workedKey.join(", "),
    hitCards: joinAnd(same.flatMap((s, i) => (s ? [i + 1] : []))),
    missCards: joinAnd(same.flatMap((s, i) => (s ? [] : [i + 1]))),
    decision: open > 0 ? "sent back, not published" : "ready to publish",
    owner: C.owner,
    disclosed: C.disclosed ? "yes" : "no",
    countWord: WORD[D.practice.length] ?? String(D.practice.length), // "four"
  };

  // Cards for the Intuition: id, text and keyed code. Risk list for the selects.
  const cards = D.practice.map((p, i) => ({ id: p.id, text: p.text, key: key[i] }));
  const risks = D.risks.map((name, i) => ({ code: i + 1, name }));
  // Citations of the worked case: the first `found` exist.
  const cites = Array.from({ length: C.cited }, (_, i) => ({ text: `Citation ${i + 1} of the summary`, found: i < C.found }));

  return {
    values: { ...raw, cards, risks, cites, f: fmtTree(raw), n: fmtTree(raw, { format: plain }), t },
    compute: {
      input: { key, chosen },
      options: [alt.worked, alt.answered, alt.score, alt.share],
      optionKeys: ["worked", "answered", "score", "share"],
      labels: { key: "risk codes in the key", chosen: "risk codes the reader chose" },
    },
  };
}
