import { useMemo } from "react";
import { StepData } from "../StepData.jsx";
import { inLexicon } from "../../subjects/u1-2-3.js";
import { StageSee } from "./u1-stage.jsx";

// "2: -ization → -ize" -> ["2", "-ization → -ize"].
const split = (rule) => {
  const at = rule.indexOf(": ");
  return [rule.slice(0, at), rule.slice(at + 2)];
};

/** See-it figure for 1.2.3: one box per Porter rule that fired (word in, word out), and a second lane that looks the word up. */
export default function See123({ step = 0, values, animate = true }) {
  const { s, trace } = values;
  const t = s.trace;
  const n = t.rule.length;
  const at = Math.min(Math.max(step, 0), n + 1);

  const stages = useMemo(() => {
    const rules = t.rule.map((rule, i) => {
      const [num, body] = split(rule);
      const change = `${t.from[i]} → ${t.to[i]}`;
      // Box: two lines (m beside its threshold on one). Dialog: the same facts in words.
      const lines = [change, `kept stem has m = ${trace.m[i]}`, `needs m above ${trace.need[i]}`];
      const short = [change, `m = ${trace.m[i]} (needs > ${trace.need[i]})`];
      return { id: `r${i}`, label: `Step ${num}`, sub: body, col: i + 1, row: 0, at: i + 1, title: `Step ${num}: ${body}`, lines, body: { lines: short } };
    });
    return [
      { id: "word", label: "Word", sub: t.word, col: 0, row: 0, at: 0, title: "The word", lines: [t.word] },
      ...rules,
      {
        id: "stem",
        label: "Stem",
        op: "cut by rule",
        out: t.stem,
        col: n + 1,
        row: 0,
        at: n,
        title: "Stem",
        lines: [t.stem, inLexicon(t.stem) ? "In the word list." : "Not in the word list: a key, not a known word."],
        body: { lines: [inLexicon(t.stem) ? "in the word list" : "not in the word list"] },
      },
      {
        id: "lookup",
        label: "Look up",
        op: "word list + tag",
        out: "found in the list",
        col: 1,
        row: 1,
        at: n + 1,
        title: "Look up the word",
        lines: [`${t.word} with its tag`, `Found by: ${t.how}`],
        body: { lines: [`${t.word} + tag`, t.how] },
      },
      { id: "lemma", label: "Lemma", op: "base form", out: t.lemma, col: n + 1, row: 1, at: n + 1, title: "Lemma", lines: [t.lemma], body: { lines: ["a real word"] } },
    ];
  }, [t, trace]);

  const edges = useMemo(
    () => [
      { id: "e0", source: "word", target: "r0", packet: t.word },
      ...t.rule.slice(1).map((_, i) => ({ id: `e${i + 1}`, source: `r${i}`, target: `r${i + 1}`, packet: t.to[i] })),
      { id: `e${n}`, source: `r${n - 1}`, target: "stem", packet: t.to[n - 1] },
      { id: "l0", source: "word", target: "lookup", packet: `${t.word} + tag` },
      { id: "l1", source: "lookup", target: "lemma", packet: t.lemma },
    ],
    [t, n],
  );

  // Step 0 lights the word, step i the i-th rule box and the arrow into it, the last rule also the stem, the last step the lookup lane.
  const active = useMemo(
    () => [
      ["word"],
      ...t.rule.map((_, i) => [`e${i}`, `r${i}`, ...(i === n - 1 ? [`e${n}`, "stem"] : [])]),
      ["l0", "lookup", "l1", "lemma"],
    ],
    [t, n],
  );

  const onLemma = at > n;
  const fired = Math.min(at, n);
  const data = onLemma
    ? { inLabel: "Stem (rules, no tag)", outLabel: "Lemma (word list and tag)", input: [{ value: t.stem }, { value: inLexicon(t.stem) ? "In the word list." : "Not in the word list: a key, not a known word." }], output: [{ value: t.lemma }, { value: `Found by: ${t.how}` }] }
    : at === 0
      ? { inLabel: "Word in", outLabel: "Rules fired so far", input: [{ value: t.word }], output: [{ value: "none" }] }
      : { inLabel: "Word in", outLabel: "Word out", input: [{ value: t.from[fired - 1] }], output: [{ value: t.to[fired - 1] }] };

  return (
    <StageSee
      label={`Porter rules on ${t.word}, one box per rule, and the word-list lookup`}
      stages={stages}
      edges={edges}
      step={at}
      values={values}
      active={active}
      animate={animate}
      data={<StepData label="Data at this step" {...data} />}
    />
  );
}
