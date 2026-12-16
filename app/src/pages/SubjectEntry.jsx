import { registry } from "../subjects/registry.js";
import { NotMigrated } from "./NotMigrated.jsx";
import { SubjectView } from "./SubjectView.jsx";

// Lazy boundary: registry, SubjectView, the sections and KaTeX load together when a subject opens (R89).
export default function SubjectEntry({ id }) {
  // key: a new subject must not inherit the previous one's load state.
  return Object.hasOwn(registry, id) ? <SubjectView key={id} id={id} entry={registry[id]} /> : <NotMigrated id={id} />;
}
