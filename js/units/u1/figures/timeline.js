// 1.1.1 figure: animated timeline of four eras, then applications and ambiguity panels.
import { s } from "../../../ui/dom.js";
import { scrollRegion } from "../../../ui/forms.js";
import { ERA_LEGEND } from "./hues.js";
import { rowsFigure } from "./rows.js";

const ev = (at, when, what) => ({ at, when, what });

// axis end is pinned: the same state must draw the same picture, so no system clock (DESIGN.md s1.6)
const AXIS_END = 2025;

export const ERAS = [
  { id: 1, name: "Hand-written rules", from: 1950, to: 1979, events: [ev(1950, "1950", "Turing test"), ev(1966, "1966", "ELIZA")] },
  { id: 2, name: "Statistics", from: 1980, to: 2009, events: [ev(1985, "1980s", "HMM tagging"), ev(1990, "1990", "Candide"), ev(1999, "1999", "n-gram models")] },
  { id: 3, name: "Neural networks", from: 2010, to: 2017, events: [ev(2013, "2013", "Word2Vec"), ev(2014, "2014", "seq2seq"), ev(2015, "2015", "attention"), ev(2017, "2017", "Transformer")] },
  { id: 4, name: "Foundation models", from: 2018, to: null, events: [ev(2018, "2018", "GPT and BERT"), ev(2020, "2020", "GPT-3"), ev(2022, "2022", "ChatGPT")] },
];

export const APPLICATIONS = [
  ["Machine translation", "Google Translate"],
  ["Sentiment analysis", "reviews, Twitter"],
  ["Text summarization", "long text to short"],
  ["Chatbots and assistants", "Siri, Alexa"],
  ["Information retrieval", "search engines"],
  ["Question answering", "answers, not links"],
];

export const AMBIGUITY = [
  { level: "Lexical", text: "bank", a: "edge of a river", b: "a lender" },
  { level: "Syntactic", text: "I saw the man with the telescope", a: "I used the telescope", b: "the man has the telescope" },
  { level: "Semantic", text: "Every student read a book", a: "one book shared by all", b: "one book each" },
  { level: "Pragmatic", text: "Can you pass the salt?", a: "a question about ability", b: "a request for the salt" },
];

// SVG axis: bands for eras up to `upTo` are lit; when the story moves forward the newest band grows from its first year to its last and its events land.
function axis(upTo, ctx, end, info) {
  const [W, H, pad, y0, bh] = [640, 92, 24, 24, 28];
  const x = (yr) => pad + ((yr - 1950) / (end - 1950)) * (W - 2 * pad);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "u1-svg", role: "img", "aria-label": `Timeline from 1950 to ${end}. Eras lit so far: ${upTo} of ${ERAS.length}.` });
  svg.style.setProperty("--w", W);
  // forward from an earlier era, or a replay (no previous state): grow. Back, or from a state with no axis: just show it.
  const grows = Boolean(info?.animate) && (!info.prev || upTo > (info.prev.era ?? Infinity));
  const dots = [];
  for (const e of ERAS) {
    const [x1, x2] = [x(e.from), x(Math.min((e.to ?? end) + 1, end))];
    const rect = s("rect", { x: x1, y: y0, width: x2 - x1, height: bh, rx: 4 });
    svg.append(s("g", { class: `tl-band${e.id <= upTo ? " is-lit" : ""}${e.id === upTo ? " is-now" : ""}`, "data-hue": `era${e.id}` }, s("title", {}, `Era ${e.id}: ${e.name}, ${e.from} to ${e.to ?? "now"}`), rect, s("text", { x: (x1 + x2) / 2, y: y0 + bh / 2 + 5, "text-anchor": "middle" }, String(e.id))));
    if (e.id <= upTo) for (const v of e.events) {
      const dot = s("circle", { class: "tl-dot", "data-hue": `era${e.id}`, cx: x(v.at), cy: y0 - 9, r: 4 }, s("title", {}, `${v.when}: ${v.what}`));
      svg.append(dot);
      if (e.id === upTo) dots.push(dot);
    }
    if (grows && e.id === upTo) info.later(() => ctx.motion.animate(rect, [{ transform: "scaleX(0)" }], { dur: 560, ease: "--ease-out" }));
  }
  if (grows) info.later(() => dots.forEach((d, k) => ctx.motion.animate(d, [{ opacity: 0, transform: "scale(0)" }], { dur: 300, ease: "--ease-out", delay: 480 + k * 90 })));
  for (let yr = 1950; yr <= end; yr += 10) svg.append(s("line", { class: "tl-tick", x1: x(yr), x2: x(yr), y1: y0 + bh, y2: y0 + bh + 6 }), s("text", { class: "tl-year", x: x(yr), y: y0 + bh + 22, "text-anchor": "middle" }, String(yr)));
  return scrollRegion("Timeline of eras", svg); // below 80% of its drawn width it scrolls inside this frame, not the page
}

const eraRows = (upTo) =>
  ERAS.filter((e) => e.id <= upTo).map((e) => ({
    label: `Era ${e.id}: ${e.name}`,
    chips: e.events.map((v) => ({ t: v.what, sub: v.when, hue: `era${e.id}`, cls: e.id === upTo ? "is-new" : "" })),
  }));

/** states for beats 0..7. */
export function timelineStates(end = AXIS_END) {
  const era = (n) => ({ era: n, legend: ERA_LEGEND, rows: [{ el: (ctx, info) => axis(n, ctx, end, info) }, ...eraRows(n)] });
  return [
    { era: 0, rows: [{ el: (ctx, info) => axis(0, ctx, end, info) }, { label: "What it is", chips: ["linguistics", "computer science", "machine learning"].map((t, i) => ({ t, sub: i < 2 ? "+" : "", cls: "is-on" })) }], note: "NLP = linguistics + computer science + machine learning." },
    era(1),
    era(2),
    era(3),
    { ...era(4), note: "All four eras are now on the axis." },
    { rows: [{ label: "Six applications", chips: APPLICATIONS.map(([t, sub]) => ({ t, sub, cls: "is-on" })) }], note: "Six common applications." },
    { rows: AMBIGUITY.map((a) => ({ label: `${a.level}: ${a.text}`, chips: [{ t: a.a, sub: "reading 1", cls: "is-on" }, { t: a.b, sub: "reading 2", cls: "is-on" }] })), note: "One string, two readings, at four levels." },
    {
      rows: [
        { label: "Grammar is not enough", chips: [{ t: "Colorless green ideas sleep furiously", sub: "grammatical", cls: "is-on" }, { t: "no meaning", sub: "meaning", cls: "is-miss" }] },
        { label: "One context word chooses the sense of bank", chips: [{ t: "fisherman", sub: "context", cls: "is-new" }, { t: "bank = edge of a river", cls: "is-win" }] },
        { chips: [{ t: "deposited money", sub: "context", cls: "is-new" }, { t: "bank = a lender", cls: "is-win" }] },
      ],
      note: "One context word picks the reading.",
    },
  ];
}

export const timelineFigure = rowsFigure(() => timelineStates());
