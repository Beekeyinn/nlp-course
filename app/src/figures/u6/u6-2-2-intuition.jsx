import { useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { chunkCount } from "../../../../js/core/rag.js";
import { chunkSpans } from "../../../../js/core/retrieval.js";
import { fmt } from "../../../../js/ui/format.js";
import NumberSlider from "../NumberSlider.jsx";
import { clampTo, groupCount } from "../figureHelpers.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import PromptStack from "./prompt-stack.jsx";
import "./u6-2-2-intuition.css";

// Size 150..400, overlap 0..100: overlap < size always, stride >= 50, so at most 18 windows on the line.
const SIZE = { min: 150, max: 400, step: 50 };
const OVERLAP = { min: 0, max: 100, step: 25 };
const BIG = 50; // Shift + arrow

const snapTo = ({ min, max, step }) => (n) => clampTo(Math.round(n / step) * step, min, max) + 0;
const legal = ({ min, max, step }) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step);
const partialOf = (r) => (t) => legal(r).some((g) => String(g).startsWith(t.trim()));
const snapSize = snapTo(SIZE);
const snapOverlap = snapTo(OVERLAP);

const need = (v, key) => {
  if (!Number.isFinite(v)) throw new Error(`6.2.2 intuition: values.${key} is missing`); // no fallback data: FigureBoundary shows the error
};

const speakChunks = (h, length, docs) => {
  const n = chunkCount(length, h.size, h.overlap);
  return `Chunk size ${h.size}, overlap ${h.overlap}: stride ${h.size - h.overlap}, ${n} chunks per document, ${groupCount(n * docs)} for ${docs} documents.`;
};
const speakK = (h, byK, toy) => {
  const p = byK[h.k - 1];
  const room = toy.window - toy.reserve;
  return `Top ${h.k}: ${p.total} prompt tokens of ${room}, ${p.total > room ? `over by ${p.total - room}` : `${room - p.total} free`}.`;
};

/** Chunking panel: one bar per window over the document line, then the counts. */
function Chunking({ size, overlap, length, docs }) {
  const spans = chunkSpans(length, size, overlap);
  const count = chunkCount(length, size, overlap);
  if (spans.length !== count) throw new Error("6.2.2 intuition: chunkSpans and chunkCount disagree");
  const x = scaleLinear().domain([0, length]).range([0, 100]);
  return (
    <div className="u622-panel">
      <ol className="u622-wins" aria-label={`Windows of a ${length}-word document`}>
        {spans.map((s) => {
          const short = s.end - s.start < size;
          return (
            <li key={s.index} className="u622-win" data-short={short ? "" : undefined}>
              <span className="u622-wname">Window {s.index + 1}</span>
              <svg className="u622-wsvg" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect className="u622-wtrack" x="0" y="0" width="100" height="6" />
                <rect className="u622-wfill" x={x(s.start)} y="0" width={x(s.end) - x(s.start)} height="6" />
              </svg>
              <span className="u622-wrange">
                words {s.start} to {s.end}
                {short ? ", short last chunk" : ""}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="u622-sum">
        Stride <strong className="u622-num">{size - overlap}</strong> words: <strong className="u622-num">{count}</strong> chunks per document,{" "}
        <strong className="u622-num">{groupCount(count * docs)}</strong> for {docs} documents.
      </p>
    </div>
  );
}

/** Top-k panel: the prompt filled with the best k chunks inside a small window. */
function TopK({ k, byK, toy, all }) {
  const p = byK[k - 1];
  return (
    <div className="u622-panel">
      <PromptStack segments={p.segments} window={toy.window} reserve={toy.reserve} label={`Prompt with the top ${k} chunks`} />
      <p className="u622-kept">
        Kept by score:{" "}
        {p.ids.map((id, i) => (
          <span key={id} className="u622-chip">
            {id} <span className="u622-num">{fmt(all[i].score)}</span>
          </span>
        ))}
      </p>
    </div>
  );
}

/** Intuition figure: sliders for chunk size and overlap redraw the windows; a slider for k fills the prompt. Toy scores come from bind. */
export default function Intuition622({ values }) {
  const { length, docs, byK, toy, all } = values;
  need(length, "length");
  need(docs, "docs");
  need(values.size, "size");
  need(values.overlap, "overlap");
  need(values.topK, "topK");
  if (!Array.isArray(byK) || byK.length < 2 || !toy) throw new Error("6.2.2 intuition: values.byK and values.toy are missing");

  const [size, setSize] = useState(snapSize(values.size));
  const [overlap, setOverlap] = useState(snapOverlap(values.overlap));
  const [k, setK] = useState(clampTo(Math.round(values.topK), 1, byK.length));
  const now = useRef({ size, overlap, k });
  const [heard, setHeard] = useState(now.current); // what the live regions speak
  const pa = usePointerAnnounce(() => setHeard({ ...now.current }));

  // Drag: the live regions wait for release.
  const apply = (key, set) => (v) => {
    now.current = { ...now.current, [key]: v };
    set(v);
    if (!pa.hold()) setHeard({ ...now.current });
  };

  return (
    <div className="u622" ref={pa.ref} role="group" aria-label="Chunking and top-k">
      <h4 className="u622-h">Chunking</h4>
      <div className="u622-controls">
        <NumberSlider label="Chunk size (words)" name="Chunk size" value={size} onChange={apply("size", setSize)} min={SIZE.min} max={SIZE.max} step={SIZE.step} onStep snap={snapSize} partial={partialOf(SIZE)} big={BIG} />
        <NumberSlider label="Overlap (words)" name="Overlap" value={overlap} onChange={apply("overlap", setOverlap)} min={OVERLAP.min} max={OVERLAP.max} step={OVERLAP.step} onStep snap={snapOverlap} partial={partialOf(OVERLAP)} big={BIG} />
      </div>
      <Chunking size={size} overlap={overlap} length={length} docs={docs} />

      <h4 className="u622-h">Top k</h4>
      <div className="u622-controls">
        <NumberSlider label="Chunks kept (k)" name="k" value={k} onChange={apply("k", setK)} min={1} max={byK.length} step={1} whole onStep snap={(n) => clampTo(Math.round(n), 1, byK.length)} />
      </div>
      <TopK k={k} byK={byK} toy={toy} all={all} />

      <p className="u622-hint">Size runs from {SIZE.min} to {SIZE.max} and overlap from {OVERLAP.min} to {OVERLAP.max}, so a window never reaches the whole size. Shift with an arrow key moves by {BIG}. The window here is a toy of {toy.window} tokens.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speakChunks(heard, length, docs)}
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speakK(heard, byK, toy)}
      </p>
    </div>
  );
}
