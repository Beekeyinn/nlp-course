import { useEffect, useId, useRef } from "react";
import "./figures.css";

const TABBABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';

/** Native modality leaks focus with one tabbable; wrap Tab by hand. */
function trapTab(e, dialog) {
  const list = [...dialog.querySelectorAll(TABBABLE)];
  e.preventDefault();
  if (!list.length) return;
  const at = list.indexOf(document.activeElement);
  const next = e.shiftKey ? (at <= 0 ? list.length - 1 : at - 1) : at < 0 || at === list.length - 1 ? 0 : at + 1;
  list[next].focus();
}

/** Modal dialog. `open` is the single truth: every close path calls onClose, parent flips `open`. */
export function MathPanel({ open, title, onClose, children }) {
  const ref = useRef(null);
  const closeBtn = useRef(null);
  const titleId = useId();
  const named = open && Boolean(title); // no heading, and no label pointer, while closed or untitled
  const downOnSelf = useRef(false); // last pointerdown hit the dialog element itself

  useEffect(() => {
    const d = ref.current;
    if (!open || !d) return undefined;
    downOnSelf.current = false;
    // No showModal (jsdom, old engines): plain open attribute.
    if (typeof d.showModal === "function") {
      if (!d.open) d.showModal();
    } else {
      d.setAttribute("open", "");
    }
    closeBtn.current?.focus();
    return () => {
      if (typeof d.close === "function") d.close();
      else d.removeAttribute("open");
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="mathpanel"
      aria-labelledby={named ? titleId : undefined}
      onCancel={(e) => {
        e.preventDefault(); // one close path: parent flips `open`
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault(); // suppresses native `cancel`, so onClose runs once
          onClose();
        } else if (e.key === "Tab") trapTab(e, ref.current);
      }}
      onClose={(e) => {
        // Native close is async: a stale one can land after a reopen.
        if (open && !e.currentTarget.open) onClose();
      }}
      onPointerDown={(e) => {
        downOnSelf.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        // Press and release both on the backdrop; a stray click or drag out of the body must not close.
        const pressed = downOnSelf.current;
        downOnSelf.current = false;
        if (pressed && e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mathpanel-body">
        <header className="mathpanel-head">
          {named ? <h2 id={titleId}>{title}</h2> : null}
          <button ref={closeBtn} type="button" className="ctl" onClick={onClose}>
            Close
          </button>
        </header>
        {open ? children : null}
      </div>
    </dialog>
  );
}
