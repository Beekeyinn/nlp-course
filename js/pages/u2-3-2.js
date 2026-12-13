// 2.3.2 TF-IDF: cell-by-cell table figure, data flow on three typed documents, one-cell stepper, old TF-IDF problems and trainer.
import { TF_DEFAULT, TF_FLOW_LABELS, tfFlowDef } from "../units/u2/figures/flows.js";
import { tfidfFacts, tfidfFigure, tfidfStepper, tfidfSteps } from "../units/u2/figures/tfidf.js";
import { bullets, examPart, f4, flowPart, int, mountSubject, oldCards, plain, stepPart, textTrainer, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-3-2.js";

export { glossary } from "../modules/tfidf-ngrams/content.js";

export const css = true;

const FLOW_BODIES = [
  "Type or keep three one-sentence documents.",
  "Lower-case and split each document.",
  "Fill one row of counts per document.",
  "Divide each row by its document length.",
  "Count the documents that contain each word.",
  "Take log10 of N over DF for each word.",
  "Multiply each TF row by the IDF vector.",
  "Compare every pair of rows by cosine.",
];
const STEP_BODIES = ["Count the word in the document.", "Count the words of the document.", "Divide the count by the length.", "Count the documents that contain the word.", "Take log10 of N over DF.", "Multiply TF by IDF.", "Compute the same cell under the other conventions."];

export function mount(root, ctx) {
  const f = tfidfFacts();
  const docs = subject.data.docs;
  const { nlp1: n, ai3: a, i1, amazing3: am, lec } = f;
  const idfOf = (N, df) => `log10(${plain(N / df)})`;
  mountSubject(root, ctx, subject, "TF-IDF scores a word high when it is frequent in this document and rare in the others, so the words that mark a document stand out.", [
    theoryOf(subject, tfidfFigure, {
      points: bullets(subject, {
        3: {
          0: () => `Doc 1 ${docs[0]}, Doc 2 ${docs[1]}, Doc 3 ${docs[2]}. N = ${int(f.N)}.`,
          1: () => `NLP is in ${int(n.df)} document: IDF = ${idfOf(f.N, n.df)} = ${f4(n.idf)}. AI, I and like are in ${int(a.df)}: ${idfOf(f.N, a.df)} = ${f4(a.idf)}.`,
          2: () => `In Doc 1 every TF is ${int(n.count)}/${int(n.len)}, so NLP scores ${f4(n.tf)} x ${f4(n.idf)} = ${f4(n.w)} and I or like ${f4(i1.w)}.`,
        },
        4: {
          0: () => `In Doc 1, NLP (${f4(n.w)}) outranks I and like (${f4(i1.w)} each), so NLP marks what that document is about.`,
          1: () => `In Doc 3, AI scores ${f4(a.w)} while is and amazing score ${f4(am.w)} each.`,
        },
      }),
      pitfalls: {
        1: {
          1: () => `Not by the number of documents or the vocabulary size. In the worked example every TF in Doc 1 is ${int(n.count)}/${int(n.len)}. Counting the full stop as a word changes TF(the) from 2/6 to 2/7, so state your tokenisation.`,
          2: () => `In a ${int(lec.N)}-document corpus IDF(cat) = ${f4(lec.cat)} and IDF(the) = ${f4(lec.the)} in base 10, but ${f4(lec.catLn)} and ${f4(lec.theLn)} with the natural log. The ranking of words is the same; only the scale differs. Say which base you use.`,
        },
        4: { 1: () => `TfidfVectorizer uses the raw count as TF, IDF = ln((1 + N) / (1 + DF)) + 1 (never 0), scales every row to length 1 and drops one-letter words. Its IDF(the) in the ${int(lec.N)}-document corpus is ${f4(lec.theSk)}, not ${f4(lec.the)}. For a seven-word first document its defaults give 0.3015 for most words and 0.6030 for the.` },
      },
    }),
    flowPart(TF_DEFAULT.map((v, i) => ({ label: `Document ${i + 1}`, value: v })), tfFlowDef, TF_FLOW_LABELS, FLOW_BODIES),
    stepPart("step", tfidfStepper, tfidfSteps().map((s, i) => ({ ...s, body: STEP_BODIES[i] }))),
    examPart(oldCards("exam-tfidf", "var-tfidf-ngrams-2", "pb-tfidf-ngrams-11")),
    textTrainer(subject.trainer, {
      "Worked numeric": `N = ${int(f.N)}. NLP in Doc 1: TF = ${int(n.count)}/${int(n.len)} = ${f4(n.tf)}, DF = ${int(n.df)}, IDF = ${idfOf(f.N, n.df)} = ${f4(n.idf)}, TF-IDF = ${f4(n.w)}. AI in Doc 3: TF = ${int(a.count)}/${int(a.len)} = ${f4(a.tf)}, DF = ${int(a.df)}, IDF = ${idfOf(f.N, a.df)} = ${f4(a.idf)}, TF-IDF = ${f4(a.w)}.`,
    }),
  ]);
}
