import { Suspense, useEffect, useId, useRef, useState } from "react";
import { fill } from "../../../js/shared/fill.js";
import { FigureBoundary } from "../figures/FigureBoundary.jsx";
import { useReduced } from "../figures/useReduced.js";
import { MathText } from "../math/MathText.jsx";
import "../figures/figures.css";

// Arrows stay with the widget when the key is meant for it.
const OWN_KEYS = 'input,select,textarea,[role="slider"],[role="spinbutton"],[role="textbox"]';

// A sideways scroller (Flow's focusable overflow region) needs the arrows to scroll.
function scrollsSideways(t) {
  return t.scrollWidth > t.clientWidth && /auto|scroll/.test(getComputedStyle(t).overflowX);
}

function leavesArrowsAlone(e) {
  if (e.defaultPrevented || e.nativeEvent?.isComposing) return true;
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return true;
  const t = e.target;
  if (!(t instanceof Element)) return true;
  return Boolean(
    t.closest("dialog") ||
      t.closest('[contenteditable]:not([contenteditable="false"])') ||
      t.matches(OWN_KEYS) ||
      scrollsSideways(t),
  );
}

// Play speeds: ms one step stays on screen.
const SPEEDS = [
  { id: "slow", label: "Slow", ms: 3000 },
  { id: "normal", label: "Normal", ms: 1800 },
  { id: "fast", label: "Fast", ms: 1000 },
];

// Stepper around one figure. steps = [{caption}], Figure gets {step, values, animate}.
// Play is user-started only: never on load, off under reduced motion, any step control pauses, stops at the last step.
export function SeeIt({ steps = [], Figure, values, label }) {
  const reduced = useReduced();
  const noteId = useId();
  const figureRef = useRef(null);
  const barRef = useRef(null);
  const n = steps.length;
  const [at, setAt] = useState(0);
  const [len, setLen] = useState(n);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  const [speed, setSpeed] = useState("normal");
  if (len !== n) {
    setLen(n);
    setAt(0);
    setPlaying(false);
    setFinished(false);
  }
  const i = Math.min(at, Math.max(n - 1, 0));
  const multi = n > 1;
  const go = (d) => setAt((cur) => Math.min(Math.max(cur + d, 0), n - 1));
  // A hand-made step stops playback: the learner is in charge now.
  const manual = (d) => {
    setPlaying(false);
    setFinished(false);
    go(d);
  };
  const pause = () => setPlaying(false);
  const onPlay = () => {
    if (reduced) return;
    if (playing) return pause();
    if (i >= n - 1) setAt(0); // at the end, Play starts over
    setFinished(false);
    setPlaying(true);
  };

  // One tick per step. Reaching the last step ends playback; Finished is announced once.
  useEffect(() => {
    if (!playing) return undefined;
    if (i >= n - 1) {
      setPlaying(false);
      setFinished(true);
      return undefined;
    }
    const t = setTimeout(() => go(1), SPEEDS.find((s) => s.id === speed).ms);
    return () => clearTimeout(t);
  }, [playing, i, n, speed]); // eslint-disable-line react-hooks/exhaustive-deps -- go only reads n

  // Reduced motion (either source) turns playback off, now or later.
  useEffect(() => {
    if (reduced) setPlaying(false);
  }, [reduced]);

  // Hidden tab or figure scrolled out of view: pause, so nothing runs unseen.
  useEffect(() => {
    if (!playing) return undefined;
    const onHide = () => document.hidden && setPlaying(false);
    document.addEventListener("visibilitychange", onHide);
    const el = figureRef.current;
    const io = typeof IntersectionObserver === "function" && el ? new IntersectionObserver((es) => es.some((e) => !e.isIntersecting) && setPlaying(false)) : null;
    io?.observe(el);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      io?.disconnect();
    };
  }, [playing]);

  // Bar height -> --seeit-bar-h: focus scroll clears the pinned bar.
  const hasBar = n > 0;
  useEffect(() => {
    const bar = barRef.current;
    const fig = figureRef.current;
    if (!bar || !fig || typeof ResizeObserver !== "function") return undefined;
    const publish = () => fig.style.setProperty("--seeit-bar-h", `${bar.offsetHeight}px`);
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(bar);
    return () => ro.disconnect();
  }, [hasBar]);

  const onKeyDown = (e) => {
    if (!multi || (e.key !== "ArrowLeft" && e.key !== "ArrowRight") || leavesArrowsAlone(e)) return;
    e.preventDefault();
    manual(e.key === "ArrowLeft" ? -1 : 1);
  };

  return (
    // Key handler is a shortcut layer; Back/Next remain the real controls.
    <figure ref={figureRef} className="seeit" aria-label={label ?? "Step-by-step figure"} onKeyDown={onKeyDown}>
      {/* Opening a box (its maths dialog) also pauses: the figure must hold still under the dialog. */}
      <div className="seeit-stage" onClickCapture={pause}>
        <Suspense fallback={<p role="status">Loading figure…</p>}>
          <FigureBoundary resetKey={i} label={label}>
            <Figure step={i} values={values} animate={!reduced} />
          </FigureBoundary>
        </Suspense>
      </div>
      {hasBar ? (
        // Sticky bottom (figures.css): tall figure, controls stay in view.
        <div ref={barRef} className="seeit-bar">
          {multi ? (
            <div className="seeit-controls">
              {/* aria-disabled, not disabled: focus must survive reaching either end. */}
              <button
                type="button"
                className="ctl"
                aria-disabled={i === 0 ? "true" : undefined}
                onClick={() => (i > 0 ? manual(-1) : pause())}
              >
                Back
              </button>
              <span className="seeit-count">
                Step {i + 1} of {n}
              </span>
              <button
                type="button"
                className="ctl"
                aria-disabled={i === n - 1 ? "true" : undefined}
                onClick={() => (i < n - 1 ? manual(1) : pause())}
              >
                Next
              </button>
              <button
                type="button"
                className="ctl"
                aria-disabled={reduced ? "true" : undefined}
                aria-describedby={reduced ? noteId : undefined}
                onClick={onPlay}
              >
                {playing ? "Pause steps" : "Play steps"}
              </button>
              <label className="seeit-speed">
                Speed
                <select
                  className="ctl"
                  value={speed}
                  disabled={reduced}
                  aria-describedby={reduced ? noteId : undefined}
                  onChange={(e) => setSpeed(e.target.value)}
                >
                  {SPEEDS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : null}
          {multi && reduced ? (
            <p id={noteId} className="seeit-note">
              Play is off while reduced motion is on. Use Back and Next.
            </p>
          ) : null}
          {n > 0 ? (
            <p className="seeit-caption" aria-live="polite">
              <MathText text={fill(steps[i].caption, values)} />
              {/* Same live region as the step: Finished is read once, after the last caption, not by a second region. */}
              {finished ? <span className="sr-only"> Finished.</span> : null}
            </p>
          ) : null}
          {multi ? (
            <div className="seeit-progress" aria-hidden="true">
              {steps.map((_, k) => (
                <span key={k} data-on={k === i || undefined} />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </figure>
  );
}
