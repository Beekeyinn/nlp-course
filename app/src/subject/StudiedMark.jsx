import { useState } from "react";
import { progress, useStudied } from "../state/progress.js";

/**
 * Foot-of-page mark. The student's own call: nothing here reads a quiz or check score.
 * The note is a visible polite live region, plain aria-live so the page's own status (loading) stays unique; it speaks only after a toggle, never on load.
 */
export function StudiedMark({ id }) {
  const done = useStudied(id);
  const [note, setNote] = useState("");
  return (
    <div className="studied-mark">
      <label className="studied-label">
        <input
          type="checkbox"
          checked={done}
          onChange={(e) => {
            progress.setDone(id, e.target.checked);
            setNote(e.target.checked ? "Marked as studied" : "Unmarked");
          }}
        />
        <span>Mark this subject as studied</span>
      </label>
      <span aria-live="polite" className="studied-note">
        {note}
      </span>
    </div>
  );
}
