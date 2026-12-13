// 2.2.2 Estimating probabilities: count-and-divide figure, data flow on three typed sentences, old keyboard problem, text-file items and trainer.
import { disp, MLE_FLOW_LABELS, mleFacts, mleFigure, mleFlowDef } from "../units/u2/figures/lm.js";
import { bullets, examPart, f4, flowPart, int, join, mountSubject, oldCards, plain, textItem, textTrainer, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-2-2.js";

export { glossary } from "../modules/tfidf-ngrams/content.js";

export const css = true;

const FLOW_BODIES = [
  "Type or keep three sentences.",
  "Lower-case, split, add the start and end markers.",
  "Count every neighbouring pair.",
  "Count every word that starts a pair.",
  "Divide each pair count by its first-word count.",
  "Pick a history and read its row; the row sums to 1.",
];

export function mount(root, ctx) {
  const f = mleFacts();
  const exam = f.exam;
  const sent = subject.data.corpora.find((c) => c.id === "exam");
  const like = f.like;
  const rowP = like.row.map((x) => plain(x.p));
  const pair = (fa) => {
    const n = exam.bigram.get(`${fa.prev} ${fa.next}`) ?? 0;
    return { text: `P(${disp(fa.next)} | ${disp(fa.prev)}) = ${int(n)}/${int(exam.context.get(fa.prev) ?? 0)}`, p: fa.p };
  };
  const factorLines = (sp) => sp.factors.map((fa) => { const { text, p } = pair(fa); return `${text} = ${plain(p)}`; });
  const product = (sp) => `${sp.factors.map((fa) => plain(fa.p)).join(" x ")} = ${plain(sp.prob)}`;
  const pairCounts = [...exam.bigram.entries()].map(([k, n]) => `${k.split(" ").map(disp).join(" ")} ${int(n)}`).join("; ");
  const zeroFa = f.zero.factors.find((fa) => fa.p === 0);
  const items = subject.exam;
  mountSubject(root, ctx, subject, "A bigram model is a table of counts turned into shares: how often a pair occurs, divided by how often its first word occurs.", [
    theoryOf(subject, mleFigure, {
      points: bullets(subject, {
        1: {
          1: () => `The word like starts ${int(like.c)} pairs: ${like.row.map((x) => `like ${disp(x.w)} ${int(x.n)}`).join(", ")}.`,
          2: () => `So ${join([...like.row].sort((a, b) => b.n - a.n).map((x, i) => `P(${disp(x.w)} | like) = ${i ? "" : `${int(x.n)}/${int(like.c)} = `}${plain(x.p)}`))}.`,
          3: () => `C(like) is ${int(like.c)}, the first-word count.`,
        },
        3: {
          1: () => `Then ${factorLines(f.test).join(", ")}.`,
          2: () => `The probability of ${sent.test} is ${product(f.test)}.`,
        },
        4: { 1: () => `So P(${disp(zeroFa.next)} | ${disp(zeroFa.prev)}) = ${plain(zeroFa.p)} and the whole sentence has probability ${plain(f.zero.prob)}.` },
      }),
      pitfalls: {
        0: {
          0: () => `P(coffee | like) is ${int(like.row.find((x) => x.w === "coffee").n)}/${int(like.c)} where ${int(like.c)} counts the pairs starting with like. Dividing by all ${int(like.all)} words in the corpus gives ${int(like.row.find((x) => x.w === "coffee").n)}/${int(like.all)} = ${f4(like.row.find((x) => x.w === "coffee").n / like.all)}, which is not a conditional probability.`,
          1: () => `P(like | I) uses the pair “I like” and the count of I. P(I | like) is a different number: like I never occurs, so it is 0/${int(like.c)} = ${plain(f.reverse)}.`,
        },
        1: { 0: () => `The probabilities of all words after one history must add to 1 (${rowP.join(" + ")} for like). If a row does not, a count is wrong. A row such as 0.4, 0.3, 0.2 sums to 0.9 and cannot be a full distribution; if like were followed once by each of three words, each would be 1/3.` },
      },
    }),
    flowPart(sent.sentences.map((v, i) => ({ label: `Sentence ${i + 1}`, value: v })), mleFlowDef, MLE_FLOW_LABELS, FLOW_BODIES),
    examPart(
      oldCards("pb-tfidf-ngrams-06"),
      textItem(items[1], {
        1: { label: "P(I like NLP)", expected: f.test.prob, steps: factorLines(f.test) },
        2: { label: "P(I love AI)", expected: f.zero.prob, steps: ["love AI never occurs in training, so its factor is 0."] },
      }),
      textItem(items[2], { 0: { label: "Count(I love), P(AI | love), P(AI | I love) (3 numbers)", expected: [f.iLove, f.pAIBi, f.pAITri], steps: ["Count(I love) = 2 in the two sentences.", "Divide each pair count by the count of its history."] } }),
    ),
    textTrainer(subject.trainer, {
      "Worked numeric": `Counts: ${pairCounts}. ${factorLines(f.test).join(". ")}. P(${sent.test}) = ${product(f.test)}.`,
      Conclusion: `The sentence has probability ${f4(f.test.prob)}. A bigram MLE model ranks sentences by how often their pairs occurred, and needs smoothing before it meets new text.`,
    }),
  ]);
}
