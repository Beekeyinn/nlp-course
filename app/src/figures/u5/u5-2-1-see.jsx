import FamilyFlow from "./family-flow.jsx";

/** See-it figure for 5.2.1: the toy BERT forward pass on the worked sentence, one stage per step (6 steps). */
export default function See521({ step = 0, values, animate = true }) {
  return <FamilyFlow kind="bert" step={step} animate={animate} data={values.fam} label={`BERT toy forward pass: ${values.s.sentence}`} />;
}
