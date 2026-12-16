import { useMemo } from "react";
import { StepData } from "../StepData.jsx";
import { Strip } from "./u1-4-2-intuition.jsx";
import { StageSee } from "./u1-stage.jsx";
import "./u1-4-2-intuition.css";

// Steps 0-2 tag the Apple sentence; steps 3-7 run Lesk on the deposit sentence.
const NER_LAST = 2;
const LESK_FIRST = 3;

const join = (xs) => xs.join(", ");

const NER_ACTIVE = [["tok"], ["e0", "tag"], ["e1", "ent"]];

/** NER: three boxes (tokens, tags, entities) and the BIO tag strip under them. */
function Ner({ step, a, animate }) {
  const stages = useMemo(
    () => [
      { id: "tok", label: "Tokens", op: "split the sentence", out: `${a.n} tokens`, col: 0, at: 0, title: "Tokens", lines: [a.sentence, `${a.n} tokens.`] },
      {
        id: "tag",
        label: "Tag each token",
        op: "B, I or O",
        out: `${a.counts.B} B, ${a.counts.I} I, ${a.counts.O} O`,
        col: 1,
        at: 1,
        title: "BIO tags",
        lines: ["B starts an entity, I continues it and O is outside.", `${a.counts.B} B, ${a.counts.I} I, ${a.counts.O} O.`],
        body: { lines: [`${a.counts.B} B tags`, `${a.counts.I} I tags`, `${a.counts.O} O tags`] },
      },
      {
        id: "ent",
        label: "Entities",
        op: "one per B tag",
        out: `${a.entities} entities`,
        col: 2,
        at: 2,
        title: "Count the entities",
        lines: [`${a.entities} entities, one per B tag.`, `${a.nonO} tokens are not O: that is not the entity count.`],
        body: { lines: [`${a.entities} entities`, `${a.nonO} tokens not O`] },
      },
    ],
    [a],
  );
  const edges = useMemo(
    () => [
      { id: "e0", source: "tok", target: "tag", packet: `${a.n} tokens` },
      { id: "e1", source: "tag", target: "ent", packet: `${a.counts.B} B, ${a.counts.I} I, ${a.counts.O} O` },
    ],
    [a],
  );
  const tagged = step >= 1;
  return (
    <StageSee
      label="Named entities: tokens, BIO tags, entities"
      stages={stages}
      edges={edges}
      step={step}
      values={a}
      active={NER_ACTIVE}
      animate={animate}
      data={<Strip tokens={a.tokens} tags={tagged ? a.tags : null} spans={tagged ? a.spans : []} numberB={step === NER_LAST} label="Tokens of the sentence" />}
    />
  );
}

const LESK_ACTIVE = [
  ["sent", "e0", "ctx"],
  ["a0", "s1"],
  ["b0", "s2"],
  ["a1", "b1", "pick"],
  ["s1", "s2", "a1", "b1", "pick"],
];

/** Lesk: sentence, stop words out, context, one overlap box per sense in two lanes, then the pick. Step 7 matches word forms. */
function Lesk({ step, d, animate }) {
  const local = step - LESK_FIRST;
  const forms = local >= 4;
  const [r1, r2] = d.rows;
  const score = (r) => (forms ? r.scoreStem : r.score);
  const [x, y] = forms ? [d.stem1, d.stem2] : [d.score1, d.score2];
  const out = d.words.filter((w) => w.role !== "context");

  const stages = useMemo(() => {
    const sense = (r, id, row, at) => {
      const matched = forms ? join(r.words.filter((g) => g.sharedStem).map((g) => g.w)) || "nothing" : r.shared;
      const lines = [`${forms ? "word forms match" : "shares"} ${matched}`, `overlap ${score(r)}`];
      return { id, label: `Sense ${r.no}`, op: "gloss words", out: `overlap ${score(r)}`, col: 2, row, at, title: `Sense ${r.no}`, lines: [r.gloss, ...lines], body: { lines } };
    };
    return [
      {
        id: "sent",
        label: "Sentence",
        op: "one sentence",
        out: `${d.words.length} words`,
        col: 0,
        row: 0,
        at: 0,
        title: "The sentence",
        lines: [join(d.words.map((w) => w.w))],
        body: { grid: d.words.map((w) => [w.w, w.role]), gridLabel: "Words and roles" },
      },
      {
        id: "ctx",
        label: "Context",
        op: "stop words out",
        out: `${d.ctx.length} words`,
        col: 1,
        row: 0,
        at: 0,
        title: "Context words",
        lines: [`Out: ${join(out.map((w) => w.w))}`, `In: ${join(d.ctx.map((c) => c.w))}`],
        body: { lines: [join(d.ctx.map((c) => c.w)), `${out.length} words out`] },
      },
      sense(r1, "s1", 0, 1),
      sense(r2, "s2", 1, 2),
      {
        id: "pick",
        label: "Pick",
        op: "larger overlap",
        out: `sense ${d.chosenNo}`,
        col: 3,
        row: 0,
        at: 3,
        title: "Pick the larger overlap",
        lines: [`${x} against ${y}: sense ${d.chosenNo} wins.`],
        body: { lines: [`${x} against ${y}`] },
      },
    ];
  }, [d, forms]);
  const edges = useMemo(
    () => [
      { id: "e0", source: "sent", target: "ctx", packet: `${d.words.length} words` },
      { id: "a0", source: "ctx", target: "s1", packet: `${d.ctx.length} words` },
      { id: "b0", source: "ctx", target: "s2", packet: `${d.ctx.length} words` },
      { id: "a1", source: "s1", target: "pick", packet: `overlap ${score(r1)}` },
      { id: "b1", source: "s2", target: "pick", packet: `overlap ${score(r2)}` },
    ],
    [d, forms],
  );

  const DATA = [
    { inLabel: "Sentence", outLabel: "Context", input: [{ value: join(d.words.map((w) => w.w)) }], output: [{ value: join(d.ctx.map((c) => c.w)) }] },
    { inLabel: "Context and sense 1", outLabel: "Overlap", input: [{ value: join(d.ctx.map((c) => c.w)) }, { value: r1.gloss }], output: [{ name: "shared", value: r1.shared }, { name: "overlap", value: String(r1.score) }] },
    { inLabel: "Context and sense 2", outLabel: "Overlap", input: [{ value: join(d.ctx.map((c) => c.w)) }, { value: r2.gloss }], output: [{ name: "shared", value: r2.shared }, { name: "overlap", value: String(r2.score) }] },
    { inLabel: "Overlaps", outLabel: "Chosen", input: [{ name: "sense 1", value: String(d.score1) }, { name: "sense 2", value: String(d.score2) }], output: [{ name: "sense", value: String(d.chosenNo) }] },
    { inLabel: `${d.stemmed} and ${d.stemGloss} share the stem ${d.stemWord}`, outLabel: "Overlaps by word form", input: [{ name: "sense 1", value: String(d.score1) }, { name: "sense 2", value: String(d.score2) }], output: [{ name: "sense 1", value: String(d.stem1) }, { name: "sense 2", value: String(d.stem2) }] },
  ];

  return (
    <StageSee
      label={forms ? "Lesk with word forms matched: sentence, context, two senses, pick" : "Lesk: sentence, context, two senses in two lanes, pick"}
      stages={stages}
      edges={edges}
      step={local}
      values={d}
      active={LESK_ACTIVE}
      animate={animate}
      data={<StepData {...DATA[local]} />}
    />
  );
}

/** See-it figure for 1.4.2: BIO tags on the Apple sentence, then simplified Lesk on the deposit sentence, each as boxes with the data in them. */
export default function See142({ step = 0, values, animate = true }) {
  return step <= NER_LAST ? <Ner step={step} a={values.apple} animate={animate} /> : <Lesk step={Math.min(step, LESK_FIRST + 4)} d={values.dep} animate={animate} />;
}
