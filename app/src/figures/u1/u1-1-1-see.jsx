import { useId } from "react";
import { Timeline } from "../Timeline.jsx";
import "./u1-1-1-intuition.css";

/** See-it figure for 1.1.1: one Timeline per era, eras 1..step+1 shown. Static: no motion, so animate has nothing to switch. */
export default function See111({ step = 0, values }) {
  const uid = useId();
  const { eras } = values;
  const at = Math.min(Math.max(step, 0), eras.length - 1);

  return (
    <div className="u111" role="group" aria-label="History of NLP, one era at a time">
      <p className="u111-count">
        Eras shown: {at + 1} of {eras.length}
      </p>
      {eras.slice(0, at + 1).map((era, i) => {
        const isNew = i === at;
        return (
          // aria-current on the newest era; the printed tag carries it too.
          <div key={era.id} className="u111-era" role="group" aria-labelledby={`${uid}-${era.id}`} aria-current={isNew ? "step" : undefined}>
            <p className="u111-era-name" id={`${uid}-${era.id}`}>
              <span className="u111-era-no">Era {i + 1}</span>
              <span>{era.name}</span>
              {isNew ? <span className="u111-tag">New in this step</span> : null}
            </p>
            <Timeline events={era.events} caption={`Landmarks of era ${i + 1}`} />
          </div>
        );
      })}
    </div>
  );
}
