// Visual 4: live Word2Vec skip-gram with negative sampling in 2D. Training maths is js/core/embeddings.js; this file draws it.
import { createSgns, initialLoss, rankBy, sgnsEpoch, sgnsStep, tokenize } from "../../core/embeddings.js";
import { dfn, h, s, setText, store, uid } from "../../ui/dom.js";
import { onReducedMotionChange } from "../../ui/env.js";
import { fmt } from "../../ui/format.js";
import { areaField, checkField, controls, numField, rangeField, selectField, button, toggleButton } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { SGNS_TEXT } from "./data.js";

const SIZE = 380;
const PAD = 28;
const MAX_TRAIL = 80;
const MAX_CORPUS_TOKENS = 40; // total words; bounds the vocabulary and so the n x n similarity map
const MAX_EPOCHS = 300; // Run stops here so a forgotten tab does not spin

const snap = (m) => m.E.map((r) => r.slice());
const rankText = (r) => r.map((x) => `${x.word} ${fmt(x.score, 3)}`).join(", ");

/** Scatter of E (filled) and optionally U (rings) with epoch trails and the last pair drawn as pull (solid) and push (dashed). */
function scatter(host, st) {
  const { model: m, hl, last, showU, trails } = st;
  const all = showU ? [...m.E, ...m.U] : m.E;
  const maxAbs = Math.max(0.5, ...all.flat().map(Math.abs));
  const R = Math.ceil(maxAbs * 1.15 * 2) / 2;
  const P = (x) => PAD + ((SIZE - 2 * PAD) * (x + R)) / (2 * R);
  const Q = (y) => SIZE - PAD - ((SIZE - 2 * PAD) * (y + R)) / (2 * R);
  const ts = R <= 2 ? 0.5 : R <= 5 ? 1 : 2;
  const near = rankBy(m.E[hl], m.words, m.E, { exclude: [m.words[hl]], k: 2 }).map((r) => r.word).join(" and ");
  const svg = s("svg", {
    viewBox: `0 0 ${SIZE} ${SIZE}`,
    class: "plot emb-scatter",
    role: "img",
    "aria-label": `Word vectors in the plane after ${m.epoch} epochs. Closest to ${m.words[hl]}: ${near}.`,
  });
  svg.style.setProperty("--w", SIZE);
  for (let t = -Math.floor(R / ts) * ts; t <= R + 1e-9; t += ts) {
    const z = Math.abs(t) < 1e-9;
    svg.append(
      s("line", { class: z ? "axis" : "grid-line", x1: P(t), x2: P(t), y1: PAD, y2: SIZE - PAD }),
      s("line", { class: z ? "axis" : "grid-line", x1: PAD, x2: SIZE - PAD, y1: Q(t), y2: Q(t) }),
    );
    if (!z) svg.append(s("text", { class: "tick", x: P(t), y: Q(0) + 14, "text-anchor": "middle" }, String(+t.toFixed(2))));
  }
  m.words.forEach((_, i) => {
    const path = [...trails.map((snapshot) => snapshot[i]), m.E[i]];
    if (path.length > 1) svg.append(s("polyline", { class: "emb-trail", points: path.map((p) => `${P(p[0])},${Q(p[1])}`).join(" ") }));
  });
  if (last) {
    const from = m.E[last.center];
    const to = (i) => (showU ? m.U[i] : m.E[i]);
    last.negatives.forEach((i) => svg.append(s("line", { class: "emb-push", x1: P(from[0]), y1: Q(from[1]), x2: P(to(i)[0]), y2: Q(to(i)[1]) })));
    svg.append(s("line", { class: "emb-pull", x1: P(from[0]), y1: Q(from[1]), x2: P(to(last.context)[0]), y2: Q(to(last.context)[1]) }));
  }
  if (showU)
    m.U.forEach((u, i) => {
      svg.append(s("circle", { class: "emb-u", cx: P(u[0]), cy: Q(u[1]), r: 4 }, s("title", {}, `context vector of ${m.words[i]}`)));
    });
  m.E.forEach((e, i) => {
    const on = i === hl;
    svg.append(
      s("circle", { class: on ? "emb-dot is-hl" : "emb-dot", cx: P(e[0]), cy: Q(e[1]), r: on ? 7 : 5 }),
      s("text", { class: on ? "emb-label is-hl" : "emb-label", x: P(e[0]) + 9, y: Q(e[1]) - 8 }, m.words[i]),
    );
  });
  host.replaceChildren(svg);
}

/** Builds the lab. Returns { model(), on(fn) } so the data-flow and heatmap can follow the weights. */
export function buildSgnsLab(body, env) {
  const { ctx } = env;
  const cfg = { text: SGNS_TEXT, k: 3, window: 2, lr: 0.2, seed: 1 };
  const make = () => createSgns(cfg.text, { dim: 2, window: cfg.window, k: cfg.k, lr: cfg.lr, seed: cfg.seed });
  const first = make();
  const st = store({ model: first, hl: 1, last: null, showU: false, trails: [snap(first)] });

  const fig = env.visual(body, "sgns-lab", {
    title: "Word2Vec skip-gram training, live",
    caption: `Each word has a vector e (dot, kept) and a context vector u (ring, thrown away). For every (centre, ${dfn("context")}) pair the model pulls e and u together (solid line) and pushes e away from ${dfn("negative sampling", "k random words")} (dashed). Faint lines are the paths over epochs. The corpus is tiny and the plane has 2 numbers per word, so this shows the mechanism, not real meaning.`,
  });

  const status = h("p", { class: "fld-l", role: "status" });
  const warn = h("p", { class: "fld-err", id: uid("corpus-err"), hidden: true });
  const scatEl = h("div", { class: "plot-slot" });
  const curveEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values st-wide" });

  // ---- training actions ----
  const live = () => st.get();
  const touch = (extra = {}) => st.set(extra);
  function record(m, trails) {
    return [...trails, snap(m)].slice(-MAX_TRAIL);
  }
  function stepOnce() {
    const { model: m, trails } = live();
    const r = sgnsStep(m);
    touch({ last: r, trails: r?.epochDone ? record(m, trails) : trails });
    return r;
  }
  function epochs(n) {
    const { model: m } = live();
    let trails = live().trails;
    for (let i = 0; i < n; i++) {
      sgnsEpoch(m);
      trails = record(m, trails);
    }
    touch({ trails, last: null });
  }
  // announce=true only from the Reset button; typing in the corpus or seed box must not re-announce per keystroke
  function reset(announce = false) {
    stopRun();
    const m = make();
    touch({ model: m, hl: Math.min(live().hl, m.words.length - 1), last: null, trails: [snap(m)] });
    fillWords(m.words);
    if (announce) status.textContent = "Reset: new random start.";
  }

  // ---- run loop (hidden under reduced motion) ----
  // Label swaps Run <-> Pause, so the toggle carries no aria-pressed (toggleButton rule: swap or pressed, never both).
  let timer = 0;
  const run = toggleButton(["Run", "Pause"], (on) => (on ? startRun() : stopRun(true)));
  const runBtn = run.el;
  function stopRun(say = false) {
    clearTimeout(timer);
    timer = 0;
    run.set(false, { silent: true });
    if (say) status.textContent = `Paused at epoch ${live().model.epoch}.`;
  }
  function tick() {
    if (!fig.isConnected || live().model.epoch >= MAX_EPOCHS) return stopRun(true);
    epochs(1);
    timer = setTimeout(tick, 120);
  }
  function startRun() {
    status.textContent = "";
    tick();
  }
  const syncMotion = () => {
    runBtn.hidden = ctx.reducedMotion;
    if (ctx.reducedMotion) stopRun();
  };
  syncMotion();
  env.track(onReducedMotionChange(syncMotion));
  env.track(() => stopRun());

  // ---- controls ----
  const stepBtn = button("Step (1 pair)", () => {
    stepOnce();
    const { last, model } = live();
    status.textContent = `${model.words[last.center]} with ${model.words[last.context]}: loss ${fmt(last.loss, 3)}.`;
  });
  const ep1 = button("Train 1 epoch", () => (epochs(1), (status.textContent = `Epoch ${live().model.epoch} done: mean loss ${fmt(live().model.history.at(-1), 3)}.`)));
  const ep10 = button("Train 10 epochs", () => (epochs(10), (status.textContent = `Epoch ${live().model.epoch} done: mean loss ${fmt(live().model.history.at(-1), 3)}.`)));
  const resetBtn = button("Reset", () => reset(true));

  const kF = rangeField("Negatives k", { min: 1, max: 8, step: 1, value: cfg.k }, (k) => {
    cfg.k = k;
    live().model.k = k; // read at every step, so no restart needed
    touch();
  });
  const lrF = rangeField("Learning rate", { min: 0.02, max: 0.5, step: 0.02, value: cfg.lr, show: (v) => v.toFixed(2) }, (lr) => {
    cfg.lr = lr;
    live().model.lr = lr;
    touch();
  });
  const wF = rangeField("Window C", { min: 1, max: 3, step: 1, value: cfg.window }, (w) => {
    cfg.window = w;
    reset();
  });
  const seedF = numField("Seed", cfg.seed, (v) => {
    cfg.seed = v;
    reset();
  }, { step: 1, min: 1, max: 99, integer: true });
  const inspect = selectField("Inspect word", first.words.map((w, i) => [i, w]), 1, (v) => touch({ hl: Number(v) }));
  const showU = checkField("Show context vectors u", false, (v) => touch({ showU: v }));
  function fillWords(words) {
    inspect.select.replaceChildren(...words.map((w, i) => h("option", { value: i, selected: i === live().hl }, w)));
  }

  // corpus editor: a bad edit keeps the previous model and says why
  const corpusBody = ctx.sections.collapsible(fig, "Edit the corpus (one sentence per line)");
  // Vocabulary size sets the n x n heatmap, so total words are capped; the hint says so.
  const corpusF = areaField(
    "Corpus",
    cfg.text,
    () => {
      const text = area.value;
      const n = tokenize(text).flat().length;
      const next = n <= MAX_CORPUS_TOKENS ? createSgns(text, { dim: 2, window: cfg.window, k: cfg.k, lr: cfg.lr, seed: cfg.seed }) : null;
      if (!next || next.words.length < 2 || !next.pairs.length) {
        area.setAttribute("aria-invalid", "true");
        warn.hidden = false;
        setText(warn, next ? "Need at least two different words in one sentence. Your text is kept; the lab still uses the last good corpus." : `Use at most ${MAX_CORPUS_TOKENS} words in total (you have ${n}). Your text is kept; the lab still uses the last good corpus.`);
        return;
      }
      area.removeAttribute("aria-invalid");
      warn.hidden = true;
      setText(warn, "");
      cfg.text = text;
      reset();
    },
    { rows: 8, maxLength: 600, hint: `One sentence per line, at most ${MAX_CORPUS_TOKENS} words in total (the vocabulary sets the size of the similarity map).` },
  );
  const area = corpusF.input;
  // warn is plain text under the box, linked by aria-describedby; no live region, so typing does not announce per keystroke
  area.setAttribute("aria-describedby", `${area.getAttribute("aria-describedby") ?? ""} ${warn.id}`.trim());
  corpusBody.append(corpusF.el, warn);

  fig.prepend(
    controls(stepBtn, ep1, ep10, runBtn, resetBtn),
    status,
    controls(kF.el, lrF.el, wF.el, seedF.el, inspect.el, showU.el),
    h("div", { class: "lab-grid" }, scatEl, h("div", {}, h("p", { class: "mini-h" }, "Training loss per epoch"), curveEl)),
    dl,
  );

  // ---- drawing ----
  let curve = null;
  function drawCurve(m) {
    if (!m.history.length) {
      curve = null;
      curveEl.replaceChildren(h("p", { class: "fld-l" }, "Train one epoch to start the loss curve."));
      return;
    }
    const init = initialLoss(m.k);
    const xMax = Math.max(2, m.history.length);
    const series = [
      { name: "mean loss", points: m.history.map((l, i) => [i + 1, l]), colorVar: "--ink" },
      { name: "untrained", points: [[1, init], [xMax, init]], colorVar: "--ink-muted", dash: true },
    ];
    const opts = { xDomain: [1, xMax], yDomain: [0, Math.max(init, ...m.history) * 1.05], xLabel: "epoch", yLabel: "mean loss per pair", title: "Training loss" };
    if (curve) curve.update(series, opts);
    else curve = ctx.plots.linePlot(curveEl, series, opts);
  }
  function render(state) {
    const { model: m, hl, last } = state;
    scatter(scatEl, state);
    drawCurve(m);
    const hlWord = m.words[hl];
    const near = rankBy(m.E[hl], m.words, m.E, { exclude: [hlWord], k: 3 });
    const far = rankBy(m.E[hl], m.words, m.E, { exclude: [hlWord] }).slice(-2).reverse();
    renderValues(
      dl,
      {
        settings: `window ${m.window}, k ${m.k}, learning rate ${m.lr.toFixed(2)}, seed ${m.seed}`,
        "progress": `${m.epoch} epochs, ${m.steps} steps, ${m.cursor} of ${m.pairs.length} pairs into this epoch`,
        "scores per pair (k + 1)": String(m.k + 1),
        "untrained loss per pair (k+1)·ln 2": initialLoss(m.k),
        "mean loss, last epoch": m.history.length ? m.history[m.history.length - 1] : "no epoch yet",
        "last pair": last ? `${m.words[last.center]} with ${m.words[last.context]}; negatives ${last.negatives.map((i) => m.words[i]).join(", ")}; loss ${fmt(last.loss, 3)}` : "none yet",
        [`closest to ${hlWord}`]: rankText(near),
        [`farthest from ${hlWord}`]: rankText(far),
        [`context vector u of ${hlWord}`]: state.showU ? m.U[hl] : "hidden (tick Show context vectors)",
      },
      ["mean loss, last epoch"],
    );
  }
  st.on(render);
  render(st.get());
  env.track(() => (curve = null));

  return { model: () => live().model, on: st.on };
}
