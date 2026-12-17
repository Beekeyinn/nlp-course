import { GatedCell } from "./gated-cell.jsx";

// Grid: four links per lane, 290 apart (160 wide box + 130 for packet labels); three lanes, one per chain.
const COL = [0, 290, 580, 870];
const LINKS = [0, 1, 2, 3];
const LANE = { rnn: { y: 0, h: 120 }, belt: { y: 190, h: 80 }, path: { y: 330, h: 100 } };

const list = (path) => LINKS.map((k) => `{{${path}.${k}}}`).join(", ");

// Lane 1: the worked RNN chain. Each step adds one line to every link, so a box grows its numbers in the order the maths runs.
const rnnLink = (k) => ({
  id: `a${k}`,
  label: `Link ${k + 1}`,
  x: COL[k],
  y: LANE.rnn.y,
  height: LANE.rnn.h,
  on: [0, 1, 2, 3],
  body: (_, step) => ({
    lines: [
      `h = {{f.hs.${k}}}`,
      ...(step >= 1 ? [`slope = {{f.slopes.${k}}}`] : []),
      ...(step >= 2 ? [`factor = {{f.factors.${k}}}`] : []),
      ...(step >= 3 ? [`running = {{f.running.${k + 1}}}`] : []),
    ],
  }),
  title: `Link ${k + 1}`,
  lines: [
    `$h_${k + 1}$ = {{hs.${k}}}`,
    `$1-h_${k + 1}^2$ = 1 − ({{hs.${k}}})² = {{f.slopes.${k}}}`,
    `Factor = {{whh}} × {{f.slopes.${k}}} = {{f.factors.${k}}}`,
    `Running product = {{f.running.${k}}} × {{f.factors.${k}}} = {{f.running.${k + 1}}}`,
  ],
});

// Lane 2: the forget-gate belt over the same four steps.
const beltLink = (k) => ({
  id: `b${k}`,
  label: `Belt link ${k + 1}`,
  x: COL[k],
  y: LANE.belt.y,
  height: LANE.belt.h,
  on: [4],
  body: { lines: [`f = {{f.fs.${k}}}`, `running = {{f.beltRunning.${k + 1}}}`] },
  title: `Belt link ${k + 1}`,
  lines: [
    `Forget gate = {{f.fs.${k}}}`,
    `Running product = {{f.beltRunning.${k}}} × {{f.fs.${k}}} = {{f.beltRunning.${k + 1}}}`,
  ],
});

// Lane 3: a plain RNN path of the same length.
const pathLink = (k) => ({
  id: `c${k}`,
  label: `Path link ${k + 1}`,
  x: COL[k],
  y: LANE.path.y,
  height: LANE.path.h,
  on: [5],
  body: { lines: [`{{ws.${k}}} × {{pathSlopes.${k}}}`, `factor = {{f.rnnFactors.${k}}}`, `running = {{f.rnnRunning.${k + 1}}}`] },
  title: `Path link ${k + 1}`,
  lines: [
    `{{ws.${k}}} × {{pathSlopes.${k}}} = {{f.rnnFactors.${k}}}`,
    `Running product = {{f.rnnRunning.${k}}} × {{f.rnnFactors.${k}}} = {{f.rnnRunning.${k + 1}}}`,
  ],
});

const STAGES = [...LINKS.map(rnnLink), ...LINKS.map(beltLink), ...LINKS.map(pathLink)];

// One arrow per join of a lane, carrying the running product handed to the next link. running[0] = 1 (nothing multiplied yet).
const chain = (prefix, running, on) =>
  [0, 1, 2].map((k) => ({ id: `${prefix}e${k}`, source: `${prefix}${k}`, target: `${prefix}${k + 1}`, on: [on], packet: `so far {{f.${running}.${k + 1}}}`, early: null }));
const EDGES = [...chain("a", "running", 3), ...chain("b", "beltRunning", 4), ...chain("c", "rnnRunning", 5)];

const GROUPS = [
  { id: "rnn", label: "Plain RNN (worked numbers)", nodeIds: LINKS.map((k) => `a${k}`) },
  { id: "belt", label: "Gated belt (forget gates)", nodeIds: LINKS.map((k) => `b${k}`) },
  { id: "path", label: "Gradient path (to step 1)", nodeIds: LINKS.map((k) => `c${k}`) },
];

const item = (name, value) => ({ name, value });

// In -> Out strip per step, the same numbers as the boxes.
const DATA = [
  { input: [item("w_hh", "{{whh}}")], output: [item("hidden values", list("f.hs"))] },
  { input: [item("hidden values", list("f.hs"))], output: [item("slopes 1 − h²", list("f.slopes"))] },
  { input: [item("slopes", list("f.slopes")), item("w_hh", "{{whh}}")], output: [item("factors", list("f.factors"))] },
  { input: [item("factors", list("f.factors"))], output: [item("product", "{{f.product}}"), item("percent gone", "{{gonePercent}}")] },
  { input: [item("forget gates", list("f.fs"))], output: [item("product", "{{f.lstmPath}}")] },
  { input: [item("factors", list("f.rnnFactors"))], output: [item("product", "{{f.rnnPath}}")] },
];

export const SPEC = { stages: STAGES, edges: EDGES, groups: GROUPS, data: DATA };

/** See-it figure for 3.3.1: one box per link with its factor and the running product shrinking, then the forget-gate belt and a second plain RNN path over the same four steps. */
export default function See331({ step = 0, values, animate = true }) {
  return <GatedCell spec={SPEC} step={step} values={values} animate={animate} label="Gradient factors along three four-link chains: plain RNN, forget-gate belt, second plain RNN path" />;
}
