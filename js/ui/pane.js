// Pane: the sticky figure of one subject part, its controls row, and the one state machine behind scroll, buttons and keys (DESIGN.md s7).
// Figure contract: factory(host, api) -> ctrl | Promise<ctrl>; ctrl = { show(step, { source, silent }), replay?(), own?, destroy?() }.
// source "init" = first state drawn on mount: draw it, do not animate. Every later show() animates what changed in the concept.
import { h, recheckOverflow, setText, silently, speak, watchOverflow } from "./dom.js";
import { button, setDisabled, toggleButton } from "./forms.js";
import { createDataFlow } from "./dataflow.js";
import { createStepper } from "./stepper.js";
import { spokenText } from "./mathtext.js";

const STOPS = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
const SKIP_AFTER = 3; // more tab stops than this: offer "Skip to text"
// first sentence of a beat body, for the spoken caption; the whole body is on screen anyway
const lead = (el) => {
  const li = el.querySelector(":scope > ul > li");
  const src = li ?? el.querySelector(":scope > p");
  const t = src ? spokenText(src) : ""; // KaTeX read once (MathML), not visual + MathML
  if (li) return t; // bullet = one whole sentence; cutting at "." breaks on Inc. / NLP.
  return t.match(/^.*?[.!?](?=\s|$)/s)?.[0] ?? t;
};

/** Figure factory around createStepper: pane steps ride goTo(i, { silent }); a Back/Step press inside the figure hands control to the student. */
export const stepperFigure = (steps, opts = {}) => (host, api) => {
  const c = createStepper(host, steps, { ...opts, onStep: (st, i, o) => (opts.onStep?.(st, i, o), o?.silent || api.stepped(i)) });
  return { show: (i, o) => c.goTo(i, o), own: true, destroy: c.destroy, controller: c };
};

/** Same for createDataFlow(root, def): def as in dataflow.js; its onStep is wrapped. */
export const dataflowFigure = (def) => (host, api) => {
  const c = createDataFlow(host, { ...def, onStep: (st, i, o) => (def.onStep?.(st, i, o), o?.silent || api.stepped(i)) });
  return { show: (i, o) => c.goTo(i, o), own: true, destroy: c.destroy, controller: c };
};

// createPane(ctx, { title, factory, beats, beatEls, textEl, scrollBeat }) -> { el, show(i, source), go(i), wide(), setFollow(on), follow, current, figure, ready, destroy() }.
// beats [{ label, caption?, step? }]; beatEls [{ li, label, body }] same order; textEl: Skip target; scrollBeat(): beat index in the reading band or -1.
export function createPane(ctx, { title, factory, beats, beatEls, textEl, scrollBeat = () => -1 }) {
  let ctrl = null;
  let cur = -1;
  let following = true;
  let driving = false; // pane-initiated figure change in flight: the figure's own onStep is not the student
  let live = false; // false until the first state is drawn: constructor-time onStep calls are not the student
  let dead = false;
  let lastWide = false; // layout the last paint() saw
  const driven = beats.some((b) => b.step != null);

  const stage = h("div", { class: "pane-stage" });
  const note = h("p", { class: "pane-note", role: "status", hidden: true });
  const caption = h("p", { class: "pane-caption", "aria-live": "polite", "aria-atomic": "true" });
  // "Skip to text" lands on the first beat's heading button, which is a real, named stop (the text wrapper is an unnamed div)
  const skip = h("button", { type: "button", class: "skip-text", hidden: true, onclick: () => (textEl.querySelector(".beat-btn, .beat-label") ?? textEl).focus() }, "Skip to text");
  const back = button("Previous beat", () => hop(-1));
  const next = button("Next beat", () => hop(1));
  const replayBtn = button("Replay", () => replay());
  const count = h("span", { class: "pane-count" });
  const chip = toggleButton("Follow text", (on) => setFollow(on), { pressed: true, cls: "btn pane-chip" });
  const mode = h("span", { class: "pane-mode" });
  const bar = h("div", { class: "pane-bar", hidden: true }, back, next, replayBtn, count, h("span", { class: "pane-follow" }, chip.el, mode));
  const el = h("div", { class: "pane", role: "group", "aria-label": `Figure: ${title}`, tabindex: "-1" }, skip, stage, note, caption, bar);

  const wide = () => getComputedStyle(el).position === "sticky"; // CSS decides the layout; this only asks

  // figure taller or wider than its box scrolls inside itself: reachable and named only while it overflows (WCAG 2.1.1).
  // Shared watcher (dom.js); it sees box resizes, so content swaps are re-measured by hand in paint().
  watchOverflow(stage, `${title} figure`, { tall: true });

  function paint() {
    lastWide = wide();
    beatEls.forEach((b, i) => {
      b.li.toggleAttribute("data-active", i === cur);
      if (i === cur) b.label.setAttribute("aria-current", "step");
      else b.label.removeAttribute("aria-current");
      // stacked layout only: just the current beat's body; labels stay, find-in-page reveals a body (beforematch -> go). The wide layout
      // shows every body: [hidden] is display:none !important (base.css), so the attribute must be absent there, not overridden.
      // Unsupported until-found falls back to plain hidden. Not while loading or failed: all text stays.
      if (driven && live && !lastWide && i !== cur) b.body.setAttribute("hidden", "until-found");
      else b.body.removeAttribute("hidden");
    });
    setText(count, cur >= 0 ? `Beat ${cur + 1} of ${beats.length}` : "");
    setDisabled(back, cur <= 0);
    setDisabled(next, cur >= beats.length - 1);
    setText(mode, following ? "Following the text" : "Controlling the figure yourself.");
    chip.set(following, { silent: true });
    el.dataset.follow = following ? "on" : "off";
    skip.hidden = stage.querySelectorAll(STOPS).length <= SKIP_AFTER; // the figure's own stops, not the pane controls
    recheckOverflow(stage);
  }

  // source: init | scroll (silent) | control | keyboard (announced via the caption)
  function show(i, source) {
    if (!beats.length || (!live && source !== "init")) return;
    cur = Math.max(0, Math.min(i, beats.length - 1));
    const b = beats[cur];
    if (b.step != null && ctrl) {
      driving = true;
      try {
        ctrl.show(b.step, { source, silent: source === "scroll" || source === "init" });
      } catch (err) {
        console.error(`figure "${title}" failed on beat ${cur + 1}`, err);
      } finally {
        driving = false;
      }
    }
    paint();
    // spoken only (CSS hides it): label plus the beat's first sentence, so a Previous or Next press in the stacked layout says what the text says
    const say = () => setText(caption, b.caption ?? [b.label.replace(/[.!?]+$/, ""), lead(beatEls[cur].body)].filter(Boolean).join(". "));
    if (source === "scroll" || source === "init") silently(caption, say);
    else speak(caption, say);
  }

  function go(i) {
    if (i < 0 || i >= beats.length) return;
    following = false; // student took the controls: scroll stops steering until Follow text
    show(i, "control");
  }

  // Previous/Next beat buttons: in the pinned layout the beat's text is also scrolled to mid-screen. Scrolls only; focus stays on the button.
  function hop(d) {
    go(cur + d);
    if (wide()) beatEls[cur]?.li.scrollIntoView({ block: "center", behavior: ctx.reducedMotion ? "auto" : "smooth" });
  }

  function setFollow(on) {
    following = on;
    paint();
    const i = scrollBeat();
    if (on && i >= 0 && i !== cur) show(i, "scroll");
  }

  function replay() {
    if (!ctrl) return;
    driving = true;
    try {
      if (ctrl.replay) ctrl.replay();
      else if (beats[cur]?.step != null) ctrl.show(beats[cur].step, { source: "control", silent: false });
    } finally {
      driving = false;
    }
  }

  // Figure-side hooks. stepped(step): the figure's own control moved it. empty(msg): no data for these inputs (msg null clears).
  const api = {
    ctx,
    stepped(step) {
      if (driving || !live) return;
      following = false;
      const k = beats.findIndex((b) => b.step === step);
      if (k >= 0) cur = k; // no beat for this step: keep the last, so stacked text never goes blank
      paint();
    },
    empty(msg) {
      note.hidden = !msg;
      note.textContent = msg ?? "";
      stage.hidden = Boolean(msg);
    },
  };

  // [data-live] on the part: figure drawn, so stacked layout may show just the current beat; absent while loading or failed (all text stays)
  const part = () => el.closest(".subj-part");

  async function mount() {
    live = false;
    part()?.removeAttribute("data-live");
    paint(); // not live: every beat body visible again while loading or after a failure
    ctrl?.destroy?.();
    ctrl = null;
    stage.replaceChildren(h("div", { class: "pane-loading", role: "status" }, h("span", { class: "sr-only" }, "Loading figure"), h("span"), h("span"), h("span")));
    const host = h("div", { class: "pane-host" });
    try {
      const c = await factory(host, api);
      if (dead) return void c?.destroy?.();
      ctrl = c ?? {};
      ctrl.show ??= (i, o) => ctrl.goTo?.(i, o);
      stage.replaceChildren(host);
      caption.setAttribute("aria-live", ctrl.own ? "off" : "polite"); // a stepper or data flow announces its own caption
      const driven = beats.some((b) => b.step != null);
      back.hidden = next.hidden = count.hidden = Boolean(ctrl.own);
      replayBtn.hidden = !driven || Boolean(ctrl.own);
      bar.hidden = false;
      show(Math.max(0, scrollBeat()), "init"); // state matches the beat in view, not always beat 1
      live = true;
      part()?.setAttribute("data-live", "");
      paint(); // now fold the inactive beat bodies
    } catch (err) {
      if (dead) return;
      console.error(`figure "${title}" failed`, err);
      stage.replaceChildren(
        h(
          "div",
          { class: "state-box is-error", role: "alert" },
          h("p", {}, "The figure could not be drawn. The text beside it still explains this step."),
          h("pre", { class: "err" }, String(err?.message ?? err)),
          h("button", { type: "button", class: "btn btn-primary", onclick: () => (el.focus({ preventScroll: true }), mount()) }, "Try again"), // the button is removed by the retry: park focus on the pane so it is not lost
        ),
      );
    }
  }

  // layout flip (stacked <-> pinned: window resize, zoom, rail toggle) changes the pane's box: refold or unfold the beat bodies
  const ro = new ResizeObserver(() => wide() !== lastWide && paint());
  ro.observe(el);

  // find-in-page hit inside a folded body (stacked layout): browser opens it, the pane moves to that beat
  beatEls.forEach((b, i) => b.body.addEventListener("beforematch", () => go(i)));

  const pane = {
    el,
    show,
    go, // student picked a beat: follow turns off
    wide,
    setFollow,
    get follow() {
      return following;
    },
    get current() {
      return cur;
    },
    get figure() {
      return ctrl;
    },
    ready: mount(),
    destroy() {
      dead = true;
      ro.disconnect();
      ctrl?.destroy?.();
    },
  };
  return pane;
}
