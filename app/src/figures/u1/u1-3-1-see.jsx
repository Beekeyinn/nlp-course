import { useMemo } from "react";
import { StepData } from "../StepData.jsx";
import { StageSee } from "./u1-stage.jsx";

const LANES = ["A", "B"];
const W = 190; // wide enough for "b(they | PRP) = 0.4" on one line
const H = 112;
const ROW_GAP = 56; // room for the two lane frames and their badges
const JOINT_Y = (H + ROW_GAP) / 2; // joint box centred between the lanes

const WORD_ID = (k, i) => `${LANES[k].toLowerCase()}${i + 1}`;

// Step 0 marks the two boxes that differ; step i + 1 reads word i in both lanes; the last step joins the lanes.
const ACTIVE = [["a3", "b3"], ["a1", "b1"], ["ea1", "eb1", "a2", "b2"], ["ea2", "eb2", "a3", "b3"], ["ja", "jb", "joint"]];

/** See-it figure for 1.3.1: two tag readings in two lanes; each word box multiplies its move and emission into the running product, and both lanes end in the joint box. */
export default function See131({ step = 0, values, animate = true }) {
  const { s, winnerIdx } = values;
  const at = Math.min(Math.max(step, 0), ACTIVE.length - 1);
  const lanes = s.lane;
  const [laneA, laneB] = lanes;
  const tags = useMemo(() => lanes.map((l) => l.map((x) => x.tag).join(", ")), [lanes]);

  const stages = useMemo(
    () => [
      ...lanes.flatMap((lane, k) =>
        lane.map((x, i) => ({
          id: WORD_ID(k, i),
          label: `${LANES[k]}: ${x.word}`,
          sub: x.tag,
          col: i,
          row: k,
          at: i + 1,
          width: W,
          height: H,
          title: `Reading ${LANES[k]}, word ${i + 1}: ${x.word} as ${x.tag}`,
          lines: [`${x.move} = ${x.moveVal}`, `${x.emit} = ${x.emitVal}`, `so far ${x.running}`],
          body: { lines: [`${x.move} = ${x.moveVal}`, `${x.emit} = ${x.emitVal}`, `so far ${x.running}`] },
        })),
      ),
      {
        id: "joint",
        label: "Joint probability",
        op: "larger wins",
        out: `reading ${s.winner} wins`,
        col: 3,
        row: 0,
        y: JOINT_Y,
        at: 4,
        width: W,
        height: H,
        title: "Joint probability",
        lines: [`Reading A: ${s.verbProduct}`, `Reading B: ${s.nounProduct}`, `The larger product wins: reading ${s.winner} with ${s.winnerProduct}.`],
        body: { grid: [["A", s.verbProduct], ["B", s.nounProduct]], hi: { row: winnerIdx }, gridLabel: "Joint probability by reading" },
      },
    ],
    [lanes, s.winner, s.verbProduct, s.nounProduct, s.winnerProduct, winnerIdx],
  );
  const edges = useMemo(
    () => [
      ...lanes.flatMap((lane, k) =>
        lane.slice(1).map((_, i) => ({ id: `e${LANES[k].toLowerCase()}${i + 1}`, source: WORD_ID(k, i), target: WORD_ID(k, i + 1), packet: `so far ${lane[i].running}` })),
      ),
      { id: "ja", source: "a3", target: "joint", packet: laneA[2].running },
      { id: "jb", source: "b3", target: "joint", packet: laneB[2].running },
    ],
    [lanes],
  );
  const groups = useMemo(() => LANES.map((name, k) => ({ id: `lane${name}`, label: `Reading ${name}: ${tags[k]}`, nodeIds: lanes[k].map((_, i) => WORD_ID(k, i)) })), [lanes, tags]);

  const word = (k, i) => lanes[k][i];
  const factors = (i) => lanes.flatMap((lane, k) => [`${LANES[k]}: ${lane[i].move} = ${lane[i].moveVal}`, `${LANES[k]}: ${lane[i].emit} = ${lane[i].emitVal}`]);
  const DATA = [
    { inLabel: "Reading A", outLabel: "Reading B", input: [{ value: tags[0] }], output: [{ value: tags[1] }] },
    { input: [{ value: word(0, 0).move + " = " + word(0, 0).moveVal }, { value: word(0, 0).emit + " = " + word(0, 0).emitVal }], output: [{ name: "so far (both readings)", value: word(0, 0).running }] },
    { input: [{ name: "so far", value: word(0, 0).running }, ...factors(1).slice(0, 2).map((value) => ({ value }))], output: [{ name: "so far (both readings)", value: word(0, 1).running }] },
    { input: factors(2).map((value) => ({ value })), output: [{ name: "reading A", value: laneA[2].running }, { name: "reading B", value: laneB[2].running }] },
    { input: [{ name: "reading A", value: s.verbProduct }, { name: "reading B", value: s.nounProduct }], output: [{ name: `reading ${s.winner} wins with`, value: s.winnerProduct }] },
  ];

  return (
    <StageSee
      label="Joint probability of they can fish under two tag readings: two lanes into one joint box"
      stages={stages}
      edges={edges}
      groups={groups}
      step={at}
      values={values}
      active={ACTIVE}
      animate={animate}
      gap={130}
      rowGap={ROW_GAP}
      data={<StepData {...DATA[at]} />}
    />
  );
}
