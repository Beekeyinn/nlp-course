import { ArcDiagram, ArcTable, Scroll } from "./u1-3-3-intuition.jsx";

/** See-it figure for 1.3.3: arcs of the worked sentence drawn one at a time. Step k shows k arcs; the root is marked from the start. */
export default function See133({ step = 0, values, animate = true }) {
  const ex = values.draw.examples[0];
  const total = ex.dependency.arcs.length;
  const shown = Math.min(Math.max(step, 0), total);
  const marked = step >= 1 && step <= total; // step after the last arc only reads the total: nothing is new

  return (
    <div className="u1p">
      <Scroll name="Dependency arcs" dep="see">
        <ArcDiagram ex={ex} shown={shown} marked={marked} animate={animate} />
      </Scroll>
      <p className="u1p-count">{`Arcs drawn: ${shown} of ${total}`}</p>
      <ArcTable ex={ex} shown={shown} marked={marked} caption={`Arcs drawn so far for ${ex.sentence}, from head to dependent`} />
    </div>
  );
}
