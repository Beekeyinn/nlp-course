import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Live-region text that waits for a typing pause.
 * schedule(next): speak next after ms of silence; each call restarts the wait.
 * speakNow(next?): cancel the wait and speak at once; no arg speaks the pending value (blur, Enter, buttons).
 * Unmount drops the pending value. Stable callbacks: safe in effect deps.
 */
export function useDebouncedAnnounce(ms = 650, initial = "") {
  const [text, setText] = useState(initial);
  const timer = useRef(null);
  const pending = useRef({ has: false, value: undefined });

  const cancel = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = null;
    pending.current = { has: false, value: undefined };
  }, []);

  const speakNow = useCallback(
    (...arg) => {
      const next = arg.length ? arg[0] : pending.current.value;
      const speak = arg.length > 0 || pending.current.has;
      cancel();
      if (speak) setText(next);
    },
    [cancel],
  );

  const schedule = useCallback(
    (next) => {
      clearTimeout(timer.current);
      pending.current = { has: true, value: next };
      timer.current = setTimeout(() => {
        timer.current = null;
        pending.current = { has: false, value: undefined };
        setText(next);
      }, ms);
    },
    [ms],
  );

  useEffect(() => cancel, [cancel]);

  return { text, speakNow, schedule };
}
