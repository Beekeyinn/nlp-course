// 1.3.3 bind: counts from js/core/parsing.js. values.s = display strings only (tests skip them); values.draw = subject.data trees/arcs for figures.
import { dependencyStats, derivation, parseBracketed } from "../../../js/core/parsing.js";

// "chased to cat (nsubj)": head, then dependent, as the arrows run.
const arcLines = (ex) => ex.dependency.arcs.map((a) => `${ex.tokens[a.head - 1]} to ${ex.tokens[a.dep - 1]} (${a.rel})`);

export function bind(subject) {
  const { examples, ambiguity: amb } = subject.data;
  const [cat, dogs] = examples;

  const tree = parseBracketed(cat.constituency);
  const nodes = derivation(tree);
  const phraseNodes = nodes.filter((d) => d.node.children !== undefined); // preterminals hold a word, not children
  const stats = dependencyStats(cat.dependency, cat.tokens.length);
  const dogsStats = dependencyStats(dogs.dependency, dogs.tokens.length);
  const lexRules = cat.cfg.filter((r) => /->\s*[a-z]/.test(r)).length; // right side starts lower-case = a word
  const arrow = (r) => r.replace("->", "→");
  const phraseRuleList = cat.cfg.filter((r) => !/->\s*[a-z]/.test(r));
  const detArcs = cat.dependency.arcs.filter((a) => a.rel === "det");

  // Compute-question input: the 7-word ambiguity sentence, not the 5-word worked example.
  const [verb, noun] = amb.readings;
  const altWords = amb.tokens.length;
  const altArcs = dependencyStats(verb.dependency, altWords).arcs;

  const values = {
    words: cat.tokens.length,
    arcs: stats.arcs,
    rootPos: cat.dependency.root,
    phrases: phraseNodes.length,
    labels: new Set(phraseNodes.map((d) => d.lhs)).size,
    tags: cat.pos.length,
    nodes: nodes.length,
    phraseRules: cat.cfg.length - lexRules,
    lexRules,
    detArcs: detArcs.length,
    noDet: stats.arcs - detArcs.length, // slip: leave the determiners out
    plusRoot: cat.tokens.length + 1, // slip: one arc per word plus the root marker
    dogsWords: dogs.tokens.length,
    dogsArcs: dogsStats.arcs,
    dogsRoot: dogs.dependency.root,
    // Exam checker key: arcs, then the root's 1-based position.
    dogsArcsRoot: [dogsStats.arcs, dogs.dependency.root],
    alt: { words: altWords, arcs: altArcs, low: altWords - 2, extra: altWords + 1 },
    s: {
      sentence: cat.sentence,
      tokens: cat.tokens.join(" "),
      root: cat.tokens[cat.dependency.root - 1],
      arcs: arcLines(cat),
      dets: detArcs.map((a) => cat.tokens[a.dep - 1]).join(" and "),
      tags: cat.pos.join(", "),
      phraseNodes: phraseNodes.map((d) => d.lhs).join(", "),
      rules: phraseRuleList.map(arrow).join("; "), // the grammar the student is given
      rulesApplied: phraseNodes.map((d) => arrow(d.rule)).join("; "), // one rule use per phrase node, in tree order
      dogs: dogs.sentence,
      dogsRoot: dogs.tokens[dogs.dependency.root - 1],
      dogsArcs: arcLines(dogs),
      dogsBracket: dogs.constituency,
      ambiguity: amb.sentence,
      verbReading: verb.paraphrase,
      nounReading: noun.paraphrase,
    },
    draw: { examples },
  };

  // Right value plus three slips (two words dropped, root counted, root marker added); ascending so position tells nothing.
  const options = [altWords - 2, altArcs, altWords, altWords + 1].sort((a, b) => a - b);
  return { values, compute: { input: { sentence: amb.sentence }, options, labels: { sentence: "sentence" } } };
}
