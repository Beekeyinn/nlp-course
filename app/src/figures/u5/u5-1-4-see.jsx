import LoraFlow from "./lora-flow.jsx";

const LABEL = "LoRA on a three by three example: frozen lane and adapter lane merging in an add box";

/** See-it figure for 5.1.4: the shared LoraFlow over the bound integer example (values.lora = loraForward result + inputs). */
export default function See514({ step = 0, values, animate = true }) {
  return <LoraFlow step={step} animate={animate} data={values.lora} label={LABEL} />;
}
