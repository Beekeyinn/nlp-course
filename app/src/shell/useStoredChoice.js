import { useCallback, useState } from "react";

// State persisted in localStorage. Stored value outside `allowed` -> fallback.
// `allowed` must be a module-level constant (stable identity).
// Blocked storage: state still works for this page load.
export function useStoredChoice(key, allowed, fallback) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return allowed.includes(stored) ? stored : fallback;
    } catch {
      return fallback;
    }
  });
  const set = useCallback(
    (next) => {
      if (!allowed.includes(next)) return;
      setValue(next);
      try {
        localStorage.setItem(key, next);
      } catch {
        /* storage blocked: keep in-memory value */
      }
    },
    [key, allowed],
  );
  return [value, set];
}
