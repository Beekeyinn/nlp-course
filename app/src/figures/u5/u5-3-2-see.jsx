import RlhfFlow from "./rlhf-flow.jsx";

/** See-it figure for 5.3.2: RlhfFlow on one pair of answers, one stage per step (6 steps, same as the captions). values.rlhf comes from bind. */
export default function See532({ step = 0, values, animate = true }) {
  return <RlhfFlow step={step} animate={animate} data={values.rlhf} />;
}
