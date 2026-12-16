import { BlockFlow } from "./transformer-block.jsx";

// Steps 0 to 6 walk the encoder layer, steps 7 to 14 the decoder layer; one canvas at a time, each with its own skip edges.
export const ENCODER_STEPS = 7;
export const DECODER_STEPS = 8;

/** See-it figure for 4.4.1: one token through one encoder layer, then one target token through one decoder layer. */
export default function See441({ step = 0, values, animate = true }) {
  const encoder = step < ENCODER_STEPS;
  return (
    <>
      <BlockFlow
        key={encoder ? "encoder" : "decoder"}
        kind={encoder ? "encoder" : "decoder"}
        step={encoder ? step : step - ENCODER_STEPS}
        values={values}
        animate={animate}
        label={encoder ? "Encoder layer: one source token, with skip connections" : "Decoder layer: one target token, with skip connections"}
      />
      <p className="flow-hint">Dashed arrows skip a sub-layer and bring its input to the Add &amp; Norm after it.</p>
    </>
  );
}
