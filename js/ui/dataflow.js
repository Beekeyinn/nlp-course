// Shared DataFlow engine: schematic SVG, packets travel along edges, boxes open math panels.
import { cssColor as colorOf, h, s, silently, speak, uid } from "./dom.js";
import { createTransport, renderValues } from "./stepper.js";
import { formula } from "./katex.js";
import { fmtAny } from "./format.js";
import { onReducedMotionChange, reducedMotion, tokenMs } from "./env.js";

const PAD = 40; // svg units around content
const CHIP_H = 34;
const CHAR_W = 6.8; // approx glyph width for chip sizing
const LABEL_OFF = 24; // edge label distance from its line
const CHIP_GAP = 10; // clear space between a resting chip and a box or arrowhead

const val = (x, state) => (typeof x === "function" ? x(state) : x);
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// Point where the ray from box centre toward p leaves the box.
function exit(b, p) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const dx = p[0] - cx;
  const dy = p[1] - cy;
  if (!dx && !dy) return [cx, cy];
  const k = Math.min(dx ? b.w / 2 / Math.abs(dx) : Infinity, dy ? b.h / 2 / Math.abs(dy) : Infinity);
  return [cx + dx * k, cy + dy * k];
}

function route(edge, from, to) {
  const mid = edge.via ?? [];
  const pts = [[from.x + from.w / 2, from.y + from.h / 2], ...mid, [to.x + to.w / 2, to.y + to.h / 2]];
  pts[0] = exit(from, pts[1]);
  pts[pts.length - 1] = exit(to, pts[pts.length - 2]);
  return pts;
}

// Fraction range [lo, hi] where a chip of width w stays clear of both end boxes. Edge too short: sits mid-way.
function chipSpan(pts, w) {
  const len = pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : a), 0);
  const reach = (a, b) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return (Math.abs(b[0] - a[0]) / d) * (w / 2) + (Math.abs(b[1] - a[1]) / d) * (CHIP_H / 2) + CHIP_GAP;
  };
  const lo = reach(pts[0], pts[1]) / len;
  const hi = 1 - reach(pts[pts.length - 2], pts[pts.length - 1]) / len;
  return lo < hi ? [lo, hi] : [0.5, 0.5];
}

// Point at fraction t of polyline length, plus segment direction.
function pointAt(pts, t) {
  const segs = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const len = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    segs.push(len);
    total += len;
  }
  let left = t * total;
  for (let i = 0; i < segs.length; i++) {
    if (left <= segs[i] || i === segs.length - 1) {
      const f = segs[i] ? Math.min(1, left / segs[i]) : 0;
      const [a, b] = [pts[i], pts[i + 1]];
      const ux = segs[i] ? (b[0] - a[0]) / segs[i] : 1;
      const uy = segs[i] ? (b[1] - a[1]) / segs[i] : 0;
      return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, ux, uy };
    }
    left -= segs[i];
  }
}

/** createDataFlow(root, {boxes, edges, steps, state, onStep}); shapes: DESIGN.md s7. Edges under 120 units crowd chips. */
// Controller: update(state) setSteps(def) goTo next back reset play pause closePanel destroy; index.
export function createDataFlow(root, { boxes, edges, steps: stepsDef, state: initialState, onStep }) {
  root.setAttribute("data-dataflow", "");
  root.classList.add("dataflow");
  let state = initialState;
  let steps = val(stepsDef, state);
  let idx = 0;
  let t = 1; // packet progress within the current step; starts at rest
  let playing = false;
  let raf = 0;
  let last = 0;
  let holdLeft = 0;
  let openId = null;
  let packets = [];

  const boxById = new Map(boxes.map((b) => [b.id, b]));
  const edgeId = (e) => e.id ?? `${e.from}>${e.to}`;

  // bounds -> viewBox
  const xs = boxes.flatMap((b) => [b.x, b.x + b.w]).concat(edges.flatMap((e) => (e.via ?? []).map((p) => p[0])));
  const ys = boxes.flatMap((b) => [b.y, b.y + b.h]).concat(edges.flatMap((e) => (e.via ?? []).map((p) => p[1])));
  const [x0, y0] = [Math.min(...xs) - PAD, Math.min(...ys) - PAD];
  const [vw, vh] = [Math.max(...xs) + PAD - x0, Math.max(...ys) + PAD - y0];

  const markerId = uid("df-arrow");
  const panelId = uid("df-panel");
  const edgeLayer = s("g", { class: "df-edges" });
  const boxLayer = s("g", { class: "df-boxes" });
  const packetLayer = s("g", { class: "df-packets" });
  const svg = s(
    "svg",
    { viewBox: `${x0} ${y0} ${vw} ${vh}`, role: "group", "aria-label": "Data flow diagram", class: "df-svg" },
    s(
      "defs",
      {},
      s(
        "marker",
        { id: markerId, markerWidth: "10", markerHeight: "10", refX: "9", refY: "5", orient: "auto", markerUnits: "userSpaceOnUse" },
        s("path", { d: "M1 1 9 5 1 9z", class: "df-arrowhead" }),
      ),
    ),
    edgeLayer,
    boxLayer,
    packetLayer,
  );
  const stage = h("div", { class: "df-stage" }, svg);
  stage.style.setProperty("--df-w", vw);
  const scroller = h("div", { class: "df-scroll" }, stage);
  const panel = h("div", { class: "df-panel", id: panelId, role: "region", tabindex: "-1", hidden: true });
  // Swipe cue is a real node (not ::after): aria-hidden keeps it out of the reading order; .is-wide (set below) shows it only while the stage really overflows.
  const cue = h("p", { class: "df-cue", "aria-hidden": "true" }, "Swipe sideways to see every box \u2192");
  const frame = h("div", { class: "df-frame" }, scroller, cue, panel);
  const caption = h("p", { class: "df-caption", "data-df-caption": "", "aria-live": "polite", "aria-atomic": "true" });
  const valuesEl = h("dl", { class: "st-values" });
  const transport = createTransport(root, {
    onReset: () => reset(),
    onBack: () => back(),
    onStep: () => next(),
    onPlay: () => play(),
    onPause: () => pause(),
  });
  root.prepend(frame);
  root.append(caption, valuesEl); // order: diagram, controls, caption, numbers

  // edges
  const edgeEls = new Map();
  for (const e of edges) {
    const [from, to] = [boxById.get(e.from), boxById.get(e.to)];
    if (!from || !to) {
      console.warn("dataflow: edge references unknown box", e);
      continue;
    }
    const pts = route(e, from, to);
    const path = s("path", {
      class: "df-line",
      d: pts.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" "),
      "marker-end": `url(#${markerId})`,
    });
    const g = s("g", { class: "df-edge", "data-edge": edgeId(e) }, path);
    let label = null;
    if (e.shape) {
      const m = pointAt(pts, 0.5);
      // normal pointing up; near-vertical lines put the label to the right
      let [nx, ny] = [m.uy, -m.ux];
      if (ny > 0) [nx, ny] = [-nx, -ny];
      const side = Math.abs(ny) < 0.3;
      label = s("text", {
        class: "df-edge-shape",
        "data-shape": "",
        x: side ? m.x + 12 : m.x + nx * LABEL_OFF,
        y: side ? m.y : m.y + ny * LABEL_OFF,
        "text-anchor": side ? "start" : "middle",
        "dominant-baseline": "middle",
      });
      g.append(label);
    }
    edgeLayer.append(g);
    edgeEls.set(edgeId(e), { e, pts, g, label });
  }

  // boxes
  const boxBtns = new Map();
  for (const b of boxes) {
    const btn = h(
      "button",
      {
        type: "button",
        class: "df-box",
        "data-df-box": "",
        "data-box": b.id,
        "aria-expanded": "false",
        "aria-controls": panelId,
        style: b.colorVar ? `--box-c:${colorOf(b.colorVar)}` : null,
        onclick: () => openBox(b.id),
      },
      b.label,
    );
    boxBtns.set(b.id, btn);
    boxLayer.append(s("foreignObject", { x: b.x, y: b.y, width: b.w, height: b.h }, btn));
  }

  // panel
  function renderPanel() {
    const b = boxById.get(openId);
    const m = b.math?.(state);
    panel.setAttribute("aria-label", `${b.label}: math`);
    const body = h("div", { class: "df-pn-body" });
    if (m?.tex) formula(body, m.tex, m.inWords ?? "—");
    else body.append(h("p", { class: "in-words" }, "No formula for this box."));
    const vals = h("dl", { class: "st-values" });
    renderValues(vals, m?.values);
    panel.replaceChildren(
      h("div", { class: "df-pn-head" }, h("h4", {}, b.label), h("button", { type: "button", class: "btn", onclick: () => closePanel(true) }, "Close")),
      body,
      vals,
    );
  }

  function openBox(id) {
    if (openId === id) return closePanel(true);
    openId = id;
    renderPanel();
    panel.hidden = false;
    const f = frame.getBoundingClientRect();
    const r = boxBtns.get(id).getBoundingClientRect();
    panel.style.setProperty("--px", `${r.left - f.left}px`);
    panel.style.setProperty("--py", `${r.bottom - f.top}px`);
    boxBtns.forEach((btn, k) => btn.setAttribute("aria-expanded", String(k === id)));
    panel.focus();
  }

  function closePanel(returnFocus = false) {
    if (openId === null) return;
    const btn = boxBtns.get(openId);
    openId = null;
    panel.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    if (returnFocus) btn.focus();
  }

  const onKey = (e) => {
    if (e.key === "Escape" && openId !== null) closePanel(true);
  };
  const onOutside = (e) => {
    if (openId !== null && !root.contains(e.target)) closePanel(false);
  };
  root.addEventListener("keydown", onKey);
  document.addEventListener("pointerdown", onOutside);

  // step rendering
  function buildPackets(step) {
    packetLayer.replaceChildren();
    packets = [];
    const list = (step.packets ?? []).filter((p) => edgeEls.has(p.edge));
    const seen = new Map();
    for (const p of list) {
      const rec = edgeEls.get(p.edge);
      const shape = val(p.shape, state) ?? val(rec.e.shape, state) ?? "";
      const w = Math.max(String(p.label).length, String(shape).length) * CHAR_W + 18;
      const n = list.filter((q) => q.edge === p.edge).length;
      const k = seen.get(p.edge) ?? 0;
      seen.set(p.edge, k + 1);
      const el = s(
        "g",
        { class: p.colorVar ? "df-packet" : "df-packet is-plain", style: `--pk:${colorOf(p.colorVar)}` }, // a packet with no concept colour takes its part's
        s("rect", { x: -w / 2, y: -CHIP_H / 2, width: w, height: CHIP_H, rx: 6 }),
        s("text", { class: "df-pk-label", y: -4, "text-anchor": "middle" }, p.label),
        s("text", { class: "df-pk-shape", "data-shape": "", y: 10, "text-anchor": "middle" }, shape),
      );
      packetLayer.append(el);
      packets.push({ el, pts: rec.pts, span: chipSpan(rec.pts, w), lane: (k - (n - 1) / 2) * (CHIP_H + 6) });
    }
  }

  function placePackets() {
    for (const p of packets) {
      const m = pointAt(p.pts, p.span[0] + (p.span[1] - p.span[0]) * ease(t)); // chip stays between the boxes
      p.el.setAttribute("transform", `translate(${m.x + m.uy * -p.lane} ${m.y + m.ux * p.lane})`);
    }
  }

  // Centre first active box inside .df-scroll when the stage is wider than the viewport. Sets scrollLeft only: never scrolls the page.
  // Instant when instant=true (first draw, resize) or under reduced motion; smooth only for a user-driven step.
  let activeIds = new Set();
  function revealActive(active, instant = false) {
    activeIds = active;
    const room = scroller.scrollWidth - scroller.clientWidth;
    if (room <= 1) return;
    const btn = [...active].map((id) => boxBtns.get(id)).find(Boolean);
    if (!btn) return;
    const sr = scroller.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    const left = scroller.scrollLeft + (br.left - sr.left) - (sr.width - br.width) / 2;
    scroller.scrollTo({ left: Math.max(0, Math.min(room, left)), behavior: instant || reducedMotion() ? "auto" : "smooth" });
  }

  // Scroller width changes (window resize, sidebar/rail toggle): re-evaluate the swipe cue and keep the active box centred.
  const sizeWatch = typeof ResizeObserver === "function" ? new ResizeObserver(() => {
    frame.classList.toggle("is-wide", scroller.scrollWidth - scroller.clientWidth > 1);
    revealActive(activeIds, true);
  }) : null;
  sizeWatch?.observe(scroller);

  function renderStep(silent = false) {
    const step = steps[idx];
    transport.setPosition(idx + 1, steps.length);
    for (const { e, label } of edgeEls.values()) if (label) label.textContent = val(e.shape, state) ?? "";
    if (!step) return;
    const paint = () => (caption.textContent = step.caption ?? "");
    silent ? silently(caption, paint) : speak(caption, paint);
    renderValues(valuesEl, step.values);
    const active = new Set(step.active ?? []);
    boxBtns.forEach((btn, id) => {
      btn.toggleAttribute("data-active", active.has(id));
      if (active.has(id)) btn.setAttribute("aria-current", "step");
      else btn.removeAttribute("aria-current");
    });
    const used = new Set((step.packets ?? []).map((p) => p.edge));
    edgeEls.forEach((rec, id) => rec.g.classList.toggle("is-active", used.has(id)));
    buildPackets(step);
    placePackets();
    revealActive(active, silent);
    onStep?.(step, idx, { silent });
  }

  // animation loop: advances packet progress, then holds, then (if playing) next step
  function frameTick(ts) {
    raf = requestAnimationFrame(frameTick);
    if (!root.isConnected) return stopLoop();
    const dt = Math.min(ts - last, 100); // tab-switch gaps must not skip a step
    last = ts;
    const k = transport.speed();
    if (t < 1) {
      t = Math.min(1, t + (dt * k) / tokenMs("--dur-packet", 1100));
      placePackets();
      if (t >= 1) holdLeft = tokenMs("--dur-hold", 600);
    } else if (playing) {
      holdLeft -= dt * k;
      if (holdLeft <= 0) idx >= steps.length - 1 ? pause() : goTo(idx + 1);
    }
    if (t >= 1 && !playing) stopLoop();
  }

  function startLoop() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frameTick);
  }

  function stopLoop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  // silent: scroll-driven change, caption not announced
  function goTo(i, { silent = false } = {}) {
    if (!steps.length) return;
    idx = Math.max(0, Math.min(i, steps.length - 1));
    t = reducedMotion() ? 1 : 0;
    holdLeft = tokenMs("--dur-hold", 600);
    renderStep(silent);
    if (t < 1) startLoop();
  }

  const next = () => goTo(idx + 1);
  const back = () => goTo(idx - 1);

  function play() {
    if (reducedMotion() || !steps.length) return;
    if (idx >= steps.length - 1 && t >= 1) goTo(0);
    playing = true;
    transport.setPlaying(true);
    startLoop();
  }

  function pause() {
    playing = false;
    transport.setPlaying(false);
    stopLoop();
  }

  function reset() {
    pause();
    goTo(0);
  }

  const syncMotion = () => {
    if (reducedMotion()) {
      pause();
      t = 1;
      placePackets();
    }
    transport.setPlayable(!reducedMotion());
  };
  const offMotion = onReducedMotionChange(syncMotion);
  syncMotion();
  renderStep();

  return {
    /** Recompute shapes, step text/numbers and the open panel for new inputs; keeps the step index. */
    update(newState) {
      state = newState;
      steps = val(stepsDef, state);
      idx = Math.min(idx, Math.max(0, steps.length - 1));
      renderStep(true);
      if (openId !== null) renderPanel();
    },
    setSteps(def) {
      stepsDef = def;
      steps = val(def, state);
      idx = Math.min(idx, Math.max(0, steps.length - 1));
      renderStep(true);
    },
    goTo,
    next,
    back,
    reset,
    play,
    pause,
    closePanel,
    destroy() {
      pause();
      offMotion();
      sizeWatch?.disconnect();
      root.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onOutside);
      root.replaceChildren();
      root.removeAttribute("data-dataflow");
    },
    get index() {
      return idx;
    },
  };
}
