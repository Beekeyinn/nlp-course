import { topicMaterials } from "../../../js/topicMaterials.js";
import { FILE_TYPE_TOKEN, fileType } from "../styles/families.js";
import "./unit.css";

const TYPE_LABEL = Object.freeze({ pdf: "PDF", slides: "Slides", doc: "Word", image: "Image" });

const entriesOf = (topicId) => (Object.hasOwn(topicMaterials, topicId) ? topicMaterials[topicId] : []);

/** Reference chips under a topic heading: one per source, type word on a coloured marker, file, locator. Plain text; nothing when no material. */
export function TopicRef({ topicId }) {
  const entries = entriesOf(topicId);
  if (entries.length === 0) return null;
  return (
    <div className="topic-ref">
      <span className="topic-ref-label">Reference:</span>
      <ul className="topic-ref-list" aria-label="Reference files">
        {entries.map((e) => {
          const kind = fileType(e.file);
          return (
            <li key={`${e.file}|${e.locator}`} className="ref-chip">
              {kind ? (
                <span className="ref-type" style={{ "--ref-c": `var(${FILE_TYPE_TOKEN[kind]})` }}>
                  {TYPE_LABEL[kind]}
                </span>
              ) : null}{" "}
              <span className="ref-file">{e.file}</span>{" "}
              <span className="ref-loc">{e.locator}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Muted "n sources" in a topic heading. aria-hidden: keeps heading and link names unchanged; the chip list carries the same facts. Nothing when no material. */
export function SourceCount({ topicId }) {
  const n = entriesOf(topicId).length;
  if (n === 0) return null;
  return <span className="source-count" aria-hidden="true">{n === 1 ? "1 source" : `${n} sources`}</span>;
}
