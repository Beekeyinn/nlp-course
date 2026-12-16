import { useId, useRef, useState } from "react";
import { klObjective, preferenceLoss, preferenceProb } from "../../../../js/core/foundation.js";
import { fmt } from "../../../../js/ui/format.js";
import NumberSlider from "../NumberSlider.jsx";
import { bar, showNum } from "../figureHelpers.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u5-3-2-intuition.css";

// Slider and box share one grid per control: tenths for rewards and beta, halves for KL. big = Shift + arrow.
const REWARD = { min: -4, max: 4, step: 0.1, per: 10, big: 1 };
const BETA = { min: 0, max: 1, step: 0.1, per: 10, big: 0.5 };
const KL = { min: 0, max: 10, step: 0.5, per: 2, big: 2 };

// + 0 keeps -0 out.
const snapTo = (c) => (n) => Math.min(c.max, Math.max(c.min, Math.round(n * c.per) / c.per)) + 0;
const snapReward = snapTo(REWARD);
const snapBeta = snapTo(BETA);
const snapKl = snapTo(KL);
// No fallback data: a missing start value throws to FigureBoundary.
const start = (v, snap, name) => {
  if (!Number.isFinite(v)) throw new Error(`5.3.2 intuition: values.${name} must be a number`);
  return snap(v);
};
const show = (n) => String(n + 0);

// Everything printed comes from here: one pair, A is the one the human picked.
const measure = ({ a, b, beta, kl }) => ({
  gap: a - b,
  pA: preferenceProb(a, b),
  pB: preferenceProb(b, a),
  loss: preferenceLoss(a, b),
  penalty: beta * kl,
  objective: klObjective({ reward: a, beta, kl }),
});

const say = (s) => {
  const m = measure(s);
  return `Reward of A ${show(s.a)}, reward of B ${show(s.b)}, gap ${showNum(m.gap)}. Probability A is preferred ${fmt(m.pA)}, B ${fmt(m.pB)}. Loss if A was picked ${showNum(m.loss)}. Beta ${show(s.beta)}, KL ${show(s.kl)}, penalty ${showNum(m.penalty)}, objective ${showNum(m.objective)}.`;
};

/** Intuition figure for 5.3.2: two reward sliders feed a preference probability and loss; beta and KL sliders feed the penalised objective. */
export default function Intuition532({ values }) {
  const uid = useId();
  const first = {
    a: start(values.rewardA, snapReward, "rewardA"),
    b: start(values.rewardB, snapReward, "rewardB"),
    beta: start(values.beta, snapBeta, "beta"),
    kl: start(values.kl, snapKl, "kl"),
  };
  const [st, setSt] = useState(first);
  const [heard, setHeard] = useState(first); // state the live region speaks
  const latest = useRef(first);
  const pa = usePointerAnnounce(() => setHeard(latest.current));
  // A drag changes the value every frame; the live region only speaks once the pointer is released.
  const set = (key) => (n) => {
    latest.current = { ...latest.current, [key]: n };
    setSt(latest.current);
    if (!pa.hold()) setHeard(latest.current);
  };

  const m = measure(st);
  const bars = [
    { id: "a", name: "Answer A preferred", p: m.pA },
    { id: "b", name: "Answer B preferred", p: m.pB },
  ];
  const leader = m.pA === m.pB ? null : m.pA > m.pB ? "a" : "b"; // a tie marks neither bar

  return (
    <div className="u532" ref={pa.ref} role="group" aria-label="Preference probability and KL penalty on one pair of answers">
      <div className="u532-block" role="group" aria-labelledby={`${uid}-pref`}>
        <p className="u532-title" id={`${uid}-pref`}>
          Compare two answers
        </p>
        <div className="u532-controls">
          <NumberSlider label="Reward of answer A" name="Reward of answer A" value={st.a} onChange={set("a")} min={REWARD.min} max={REWARD.max} step={REWARD.step} onStep snap={snapReward} partial={(t) => t.trim() === "-"} big={REWARD.big} />
          <NumberSlider label="Reward of answer B" name="Reward of answer B" value={st.b} onChange={set("b")} min={REWARD.min} max={REWARD.max} step={REWARD.step} onStep snap={snapReward} partial={(t) => t.trim() === "-"} big={REWARD.big} />
        </div>
        <ul className="u532-bars" role="list" aria-label="Probability that each answer is preferred">
          {bars.map((r) => (
            <li key={r.id} className="u532-bar" data-top={r.id === leader ? "" : undefined}>
              <span className="u532-key">
                {r.name}{" "}
                <span className="u532-mark" data-off={r.id === leader ? undefined : ""}>
                  more likely
                </span>
              </span>
              <svg className="u532-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect className="u532-track" x="0" y="0" width="100" height="8" />
                <rect className="u532-fill" x="0" y="0" width={bar(r.p)} height="8" />
              </svg>
              <span className="u532-val">{fmt(r.p)}</span>
            </li>
          ))}
        </ul>
        <dl className="u532-facts">
          <dt>Gap, A minus B</dt>
          <dd>{showNum(m.gap)}</dd>
          <dt>Loss if A was picked</dt>
          <dd>{showNum(m.loss)}</dd>
        </dl>
      </div>

      <div className="u532-block" role="group" aria-labelledby={`${uid}-drift`}>
        <p className="u532-title" id={`${uid}-drift`}>
          Charge for drift
        </p>
        <div className="u532-controls">
          <NumberSlider label="β (penalty weight)" name="Beta" value={st.beta} onChange={set("beta")} min={BETA.min} max={BETA.max} step={BETA.step} onStep snap={snapBeta} big={BETA.big} />
          <NumberSlider label="KL from the reference" name="KL" value={st.kl} onChange={set("kl")} min={KL.min} max={KL.max} step={KL.step} onStep snap={snapKl} big={KL.big} />
        </div>
        <dl className="u532-facts">
          <dt>Reward of answer A</dt>
          <dd>{show(st.a)}</dd>
          <dt>Penalty, β × KL</dt>
          <dd>{showNum(m.penalty)}</dd>
          <dt>Objective</dt>
          <dd>{showNum(m.objective)}</dd>
        </dl>
      </div>

      <p className="u532-hint">
        Drag a slider or type a number. Shift with an arrow key moves by {REWARD.big} for a reward, {BETA.big} for β and {KL.big} for KL.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {say(heard)}
      </p>
    </div>
  );
}
