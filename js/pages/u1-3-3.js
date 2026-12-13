// 1.3.3 Parsing: constituency tree and dependency arcs drawn from data; exam item and trainer built from the text file.
import { esc } from "../ui/dom.js";
import { dependencyStats } from "../core/parsing.js";
import { parseFacts, parseFigure } from "../units/u1/figures/parse.js";
import { examItem, trainerPart } from "../units/u1/parts.js";
import { examPart, int, join, mountSubject, theoryPart } from "../units/u1/kit.js";
import { subject } from "../units/u1/text/u1-3-3.js";

export const css = true;

const arcText = (ex) => ex.dependency.arcs.map((a) => `${ex.tokens[a.head - 1]} to ${ex.tokens[a.dep - 1]} (${a.rel})`).join("; ");
const wordsOf = (ex, rel) => ex.dependency.arcs.filter((a) => a.rel === rel).map((a) => ex.tokens[a.dep - 1]);

export function mount(root, ctx) {
  const f = parseFacts();
  const { ex, dogs } = f;
  const [item] = subject.exam;
  const ds = dependencyStats(dogs.dependency, dogs.tokens.length);
  const answers = [
    item.parts[0].answer,
    `Root: ${f.dogsRoot}. Arcs: ${arcText(dogs)}. ${int(dogs.tokens.length)} words give ${int(ds.arcs)} arcs plus the root.`,
    dogs.constituency,
  ];
  const points = {
    2: () => [
      "A context-free grammar (CFG) lists rewrite rules.",
      "Starting at S and applying rules builds the tree.",
      "A sentence is grammatical if some sequence of rules produces it.",
      `${int(f.phraseRules)} phrase rules and a short word list (${int(f.lexRules)} rules) cover the example.`,
    ],
    3: () => [
      "Dependency parsing drops phrase labels and links words directly.",
      "Every word except one has a head; the exception, the root, is usually the main verb.",
      `Here ${f.rootWord} is the root; ${join(wordsOf(ex, "nsubj"))} is its subject (nsubj) and ${join(wordsOf(ex, "obj"))} its object (obj).`,
      `Each ${join(wordsOf(ex, "det"))} depends on its noun as a determiner (det).`,
    ],
    4: () => [
      `Arcs run from head to dependent: ${f.arcList.join(", ")}.`,
      `${int(f.words)} words give ${int(f.arcs)} arcs plus the root.`,
      "In general n words give n − 1 arcs, because every word except the root has exactly one head.",
    ],
  };
  const exam = (el, c) =>
    examItem(c, el, {
      prompt: item.prompt,
      parts: item.parts.map((p, i) => ({
        ...p,
        answer: answers[i],
        check: i === 1 ? { label: "Number of arcs (root not counted), then the root's position (2 numbers)", expected: [ds.arcs, dogs.dependency.root], steps: [`Count the words: ${int(dogs.tokens.length)}. Every word except the root has one head, so n − 1 arcs.`, "The root is the main verb. Count its position from 1."] } : null,
      })),
    });
  const trainer = trainerPart({
    prompt: item.prompt,
    modelAnswer: [
      { part: "Definitions", marks: item.parts[0].marks, text: answers[0] },
      { part: "Dependency parse", marks: item.parts[1].marks, text: answers[1] },
      { part: "Constituency parse", marks: item.parts[2].marks, text: answers[2] },
    ],
    mistakes: subject.theory.flatMap((t) => t.pitfalls ?? []).map((p) => esc(`${p.lead} ${p.text}`)),
  });
  mountSubject(root, ctx, subject, "A parse shows structure. Constituency nests words into phrases; dependency links each word to its head. One sentence can have more than one valid tree.", [
    theoryPart(subject, parseFigure, {
      points,
      pitfalls: { 4: { 0: () => `n words give n − 1 head-dependent arcs plus a root marker. ${int(f.words)} words: ${int(f.arcs)} arcs. Each word has exactly one head and there are no loops.` } },
    }),
    examPart(exam),
    trainer,
  ]);
}
