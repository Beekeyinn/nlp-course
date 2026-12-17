import { useEffect, useRef } from "react";

// Stage went plain after mount (lost canvas, forced colours on). Focus inside would vanish with the stage: land it on the note
// (focus speaks it, so no live say). Focus outside: say the note. First paint plain: nothing, the note is just content.
export function useNoteFocus(rootRef, noteRef, plain, say, notes) {
  const prev = useRef(plain);
  const armed = useRef(false);
  // Render runs before commit: DOM is still the old one, so activeElement still shows where focus sat.
  if (plain && !prev.current) armed.current = Boolean(rootRef.current?.contains(document.activeElement));
  useEffect(() => {
    const flipped = Boolean(plain) && !prev.current;
    prev.current = plain;
    if (!flipped) return;
    if (armed.current) noteRef.current?.focus();
    else say(notes[plain]);
    armed.current = false;
  }, [plain, say, notes, noteRef]);
}
