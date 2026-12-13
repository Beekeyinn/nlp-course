// Shared Stepper + the transport bar (also used by dataflow.js).
import { h, recheckOverflow, s, silently, speak, uid, watchOverflow } from "./dom.js";
import { fmtAny } from "./format.js";
import { onReducedMotionChange, reducedMotion, tokenMs } from "./env.js";
import { tex } from "./katex.js";
import { tween } from "./motion.js";

// 16x16 authored icons, one stroke weight.
const ICONS = {
  reset: ["M3 8a5 5 0 1 0 1.7-3.8M3 2.5v3h3", false],
  back: ["M12 3 5 8l7 5zM3 3v10", true],
  step: ["M4 3l7 5-7 5zM13 3v10", true],
  play: ["M4 3l9 5-9 5z", true],
  pause: ["M4.5 3v10M11.5 3v10", false],
};

function icon(name) {
  const [d, filled] = ICONS[name];
  return s(
    "svg",
    { viewBox: "0 0 16 16", width: "16", height: "16", "aria-hidden": "true", class: "ico" },
    s("path", {
      d,
      fill: filled ? "currentColor" : "none",
      stroke: "currentColor",
      "stroke-width": "1.5",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    }),
  );
}

/** Transport bar; buttons data-ctl="reset|back|play|step", Play toggles to Pause (data-state). */
// Returns { el, speed(), setPlaying(b), setPosition(i, n), setPlayable(b) }; setPlayable(false) hides Play.
export function createTransport(parent, { onReset, onBack, onPlay, onPause, onStep, onSpeed }) {
  const btn = (ctl, label, ic, fn) =>
    h("button", { type: "button", class: "btn", "data-ctl": ctl, onclick: fn }, icon(ic), h("span", {}, label));
  const play = btn("play", "Play", "play", () => (play.dataset.state === "playing" ? onPause() : onPlay()));
  play.dataset.state = "paused";
  const pos = h("span", { class: "tp-pos", "aria-live": "off" });
  const speedId = uid("speed");
  const speedOut = h("output", { for: speedId, class: "tp-speed-out" }, "1×");
  const speed = h("input", {
    type: "range",
    id: speedId,
    min: "0.5",
    max: "2",
    step: "0.25",
    value: "1",
    "data-ctl": "speed",
    oninput: () => {
      speedOut.textContent = `${speed.value}×`;
      onSpeed?.(Number(speed.value));
    },
  });
  const el = h(
    "div",
    { class: "transport", role: "group", "aria-label": "Playback controls" },
    btn("reset", "Reset", "reset", onReset),
    btn("back", "Back", "back", onBack),
    play,
    btn("step", "Step", "step", onStep),
    h("label", { class: "tp-speed", for: speedId }, "Speed", speed, speedOut),
    pos,
  );
  parent.append(el);
  return {
    el,
    speed: () => Number(speed.value),
    setPlaying(b) {
      play.dataset.state = b ? "playing" : "paused";
      play.replaceChildren(icon(b ? "pause" : "play"), h("span", {}, b ? "Pause" : "Play"));
    },
    setPosition: (i, n) => (pos.textContent = n ? `Step ${i} of ${n}` : "No steps"),
    setPlayable(b) {
      play.hidden = !b;
    },
  };
}

// values: { name: number | number[] | number[][] | string } -> <dl>; keys in `hl` are emphasised.
// tick: a highlighted number that changed counts from its old text to the new one (concept motion); off for silent redraws.
const NUM = /^-?\d+(\.\d+)?$/;
export function renderValues(dl, values, hl = [], { tick = false } = {}) {
  const mark = new Set([].concat(hl ?? []));
  const was = new Map([...dl.children].map((kv) => [kv.firstChild?.textContent, kv.lastChild?.textContent]));
  dl.replaceChildren(
    ...Object.entries(values ?? {}).map(([k, v]) =>
      h(
        "div",
        { class: mark.has(k) ? "kv is-hl" : "kv" },
        h("dt", {}, k),
        h("dd", { "data-output": "" }, fmtAny(v)),
      ),
    ),
  );
  if (!tick) return;
  for (const kv of dl.children) {
    const [dd, from, to] = [kv.lastChild, was.get(kv.firstChild.textContent), kv.lastChild.textContent];
    if (!kv.classList.contains("is-hl") || !NUM.test(from ?? "") || !NUM.test(to) || from === to) continue;
    const dec = to.split(".")[1]?.length ?? 0;
    tween(dd, Number(from), Number(to), { dur: 320, fmt: (n) => n.toFixed(dec) });
  }
}

/** createStepper(root, steps, {onStep}): step = {label, caption, latex?, values?, highlight?}; onStep(step, i, {silent}). */
// Controller: setSteps(steps, {keepIndex}) goTo next back reset play pause destroy; index, steps. Arrow keys step.
export function createStepper(root, steps, { onStep } = {}) {
  root.setAttribute("data-stepper", "");
  root.classList.add("stepper");
  let idx = 0;
  let playing = false;
  let timer = 0;

  const dots = h("ol", { class: "st-dots", "aria-label": "Steps" });
  const label = h("p", { class: "st-label" });
  const caption = h("p", { class: "st-caption", "aria-live": "polite", "aria-atomic": "true" });
  const latexEl = watchOverflow(h("div", { class: "st-latex" }), "Step formula");
  const valuesEl = h("dl", { class: "st-values" });
  const transport = createTransport(root, {
    onReset: () => reset(),
    onBack: () => back(),
    onStep: () => next(),
    onPlay: () => play(),
    onPause: () => pause(),
    onSpeed: () => playing && schedule(),
  });
  root.append(dots, label, caption, latexEl, valuesEl);

  function buildDots() {
    dots.replaceChildren(
      ...steps.map((st, i) =>
        h(
          "li",
          {},
          h("button", {
            type: "button",
            class: "st-dot",
            "aria-label": `Go to step ${i + 1}${st.label ? `: ${st.label}` : ""}`,
            onclick: () => goTo(i),
          }),
        ),
      ),
    );
  }

  function render(silent = false) {
    const st = steps[idx];
    transport.setPosition(steps.length ? idx + 1 : 0, steps.length);
    [...dots.children].forEach((li, i) => {
      const b = li.firstChild;
      if (i === idx) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
      b.classList.toggle("is-done", i < idx);
    });
    if (!st) {
      // setSteps([]): drop stale step, never leave old text on screen
      silently(caption, () => {
        label.textContent = "";
        caption.textContent = "";
      });
      latexEl.replaceChildren();
      valuesEl.replaceChildren();
      return;
    }
    const paint = () => {
      label.textContent = st.label ?? "";
      caption.textContent = st.caption ?? "";
    };
    silent ? silently(caption, paint) : speak(caption, paint);
    if (st.latex) tex(latexEl, st.latex, { display: true });
    else latexEl.replaceChildren();
    recheckOverflow(latexEl);
    renderValues(valuesEl, st.values, st.highlight, { tick: !silent });
    onStep?.(st, idx, { silent });
  }

  // silent: scroll-driven change, caption not announced
  function goTo(i, { silent = false } = {}) {
    idx = Math.max(0, Math.min(i, steps.length - 1));
    render(silent);
  }
  const next = () => goTo(idx + 1);
  const back = () => goTo(idx - 1);

  function reset() {
    pause();
    goTo(0);
  }

  function schedule() {
    clearTimeout(timer);
    if (!playing) return;
    timer = setTimeout(() => {
      if (!root.isConnected || idx >= steps.length - 1) return pause();
      next();
      schedule();
    }, tokenMs("--dur-step-hold", 1800) / transport.speed());
  }

  function play() {
    if (reducedMotion() || !steps.length) return;
    if (idx >= steps.length - 1) goTo(0);
    playing = true;
    transport.setPlaying(true);
    schedule();
  }

  function pause() {
    playing = false;
    clearTimeout(timer);
    transport.setPlaying(false);
  }

  function onKey(e) {
    if (e.target.matches?.("input")) return;
    if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft") back();
    else return;
    e.preventDefault();
  }
  root.addEventListener("keydown", onKey);

  const syncMotion = () => {
    if (reducedMotion()) pause();
    transport.setPlayable(!reducedMotion());
  };
  const offMotion = onReducedMotionChange(syncMotion);
  syncMotion();

  buildDots();
  render();

  return {
    setSteps(next_, { keepIndex = true } = {}) {
      steps = next_;
      idx = keepIndex ? Math.min(idx, Math.max(0, steps.length - 1)) : 0;
      buildDots();
      render(true);
    },
    goTo,
    next,
    back,
    reset,
    play,
    pause,
    destroy() {
      pause();
      offMotion();
      root.removeEventListener("keydown", onKey);
      root.replaceChildren();
      root.removeAttribute("data-stepper");
    },
    get index() {
      return idx;
    },
    get steps() {
      return steps;
    },
  };
}
