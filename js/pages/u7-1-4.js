// 7.1.4 Text summarization: extractive against abstractive, scoring sentences by word frequency, checking faithfulness.
import { summFacts, summFigure } from "../units/u7/figures/apps.js";
import { int, join, mountSubject, plain } from "../units/u1/kit.js";
import { legacyTheory } from "../units/u6/kit.js";
import { oldTheory } from "../units/u7/parts.js";
import { subject } from "../units/u7/text/u7-1-4.js";

export const css = true;

export function mount(root, ctx) {
  const f = summFacts();
  const doc = subject.data.document;
  const often = [...f.counts].filter(([, n]) => n > 1);
  const once = Math.min(...f.counts.values());
  const points = {
    1: () => ["Count how often each content word occurs, ignoring stop words.", "Score a sentence by the average count of its content words and keep the top ones.", `In a ${int(doc.length)}-sentence text about Nepal the words ${join(often.map(([w]) => w))} occur ${int(often[0][1])} times each and every other word ${int(once)}.`, `The sentence scores are ${join(f.scores.map((x) => plain(x)))}.`],
  };
  mountSubject(root, ctx, subject, "A summary keeps the main points in fewer words. Extractive systems copy sentences, abstractive ones write new ones; the first is always faithful, the second must be checked against its source.", [
    legacyTheory(oldTheory(subject), summFigure, { points }),
  ]);
}
