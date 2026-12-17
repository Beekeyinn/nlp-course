import { scaleLinear } from "d3-scale";
import Konva2D from "../canvas/Konva2D.jsx";
import "./u3-1-2-loss.css";

// Plot box in view units. Left margin holds the 4-dp loss labels; text is screen px, so the margin is wide for a 320px phone.
const VW = 320;
const VH = 200;
const X0 = 74;
const PR = 12;
const PT = 30;
const Y0 = 150;
const LABEL = 12;
const VAL_W = 56; // width of the 4-dp loss printed over the big dot

/** Loss after each update, drawn up to update n = values.train steps + 2 at `step` (0 = update 2). Host-driven, no stepper of its own. */
export default function LossPlot({ values, step }) {
  const { train, f } = values;
  if (!train?.losses?.length || !f?.train?.losses) throw new Error("3.1.2 see: values.train is missing"); // no fallback data: FigureBoundary shows it
  const steps = train.steps;
  const at = Math.min(Math.max(step, 0), steps - 1);
  const n = at + 2; // updates shown: the first is the last network step, so the plot opens at the second
  const top = Math.max(...train.losses);
  const sx = scaleLinear().domain([0, train.losses.length - 1]).range([X0 + 10, VW - PR - 4]);
  const sy = scaleLinear().domain([0, top]).range([Y0, PT]);
  const shown = train.losses.slice(0, n + 1);
  const dotX = sx(n);
  const label = (x, y, text, extra) => ({ type: "text", x, y, text, colour: "--ink-muted", size: LABEL, ...extra });

  const shapes = [
    { type: "line", points: [X0, PT - 6, X0, Y0, VW - PR, Y0], colour: "--ink-muted", width: 1 },
    label(2, 4, "loss"),
    label(0, sy(top) - 7, f.train.losses[0], { width: X0 - 6, align: "right" }),
    label(0, Y0 - 7, "0", { width: X0 - 6, align: "right" }),
    label(VW - 62, Y0 + 26, "update"),
    ...train.losses.map((_, i) => label(sx(i) - 10, Y0 + 6, String(i), { width: 20, align: "center" })),
    { type: "line", points: shown.flatMap((l, i) => [sx(i), sy(l)]), colour: "--ink", width: 2 },
    ...shown.map((l, i) => ({ type: "circle", x: sx(i), y: sy(l), r: i === n ? 6 : 3, colour: i === n ? "--accent" : "--ink", fill: true })),
    // Value over the big dot: ink, 24 up so it clears the dot (r 6) and the curve behind it; clamped so the last point stays inside.
    label(Math.min(dotX - VAL_W / 2, VW - VAL_W), sy(shown[n]) - 24, f.train.losses[n], { colour: "--ink", width: VAL_W, align: "center" }),
  ];

  return (
    <div className="u312-loss">
      <Konva2D
        hosted
        label="Loss after each update"
        caption="The same network and example, updated again and again. The large dot is the update just taken."
        viewBox={[VW, VH]}
        shapes={shapes}
        legend={[
          { id: "now", label: `Loss after update ${n}`, value: f.train.losses[n], swatch: "--accent", shape: "dot" },
          { id: "before", label: "Earlier updates", swatch: "--ink", shape: "dot" },
        ]}
        step={at}
        steps={steps}
        fallback={
          <table>
            <caption>Loss after each update</caption>
            <thead>
              <tr>
                <th scope="col">Update</th>
                <th scope="col">Loss</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((_, i) => (
                <tr key={i}>
                  <th scope="row">{i === 0 ? "0 (start)" : i}</th>
                  <td>{f.train.losses[i]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        }
      />
    </div>
  );
}
