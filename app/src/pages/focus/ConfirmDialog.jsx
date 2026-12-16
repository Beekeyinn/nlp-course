import { useCallback, useEffect, useId, useRef, useState } from "react";

const TABBABLE = "a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled])";

/** Modal question. Cancel gets the first focus (the safe choice); Tab wraps; Escape cancels; focus returns to the opener. */
function ConfirmDialog({ title, body, confirm, cancel, danger, onAnswer }) {
  const ref = useRef(null);
  const cancelBtn = useRef(null);
  const titleId = useId();
  const bodyId = useId();

  useEffect(() => {
    const d = ref.current;
    const opener = document.activeElement;
    if (typeof d.showModal === "function") d.showModal();
    else d.setAttribute("open", "");
    cancelBtn.current?.focus();
    return () => {
      if (typeof d.close === "function") d.close();
      else d.removeAttribute("open");
      if (opener?.isConnected) opener.focus(); // a gone opener (phase changed) leaves focus to the page heading
    };
  }, []);

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onAnswer(false);
    } else if (e.key === "Tab") {
      const list = [...ref.current.querySelectorAll(TABBABLE)];
      e.preventDefault();
      const at = list.indexOf(document.activeElement);
      list[e.shiftKey ? (at <= 0 ? list.length - 1 : at - 1) : at < 0 || at === list.length - 1 ? 0 : at + 1].focus();
    }
  };

  return (
    <dialog ref={ref} className="fo-dialog" aria-labelledby={titleId} aria-describedby={bodyId} onCancel={(e) => (e.preventDefault(), onAnswer(false))} onKeyDown={onKeyDown}>
      <h2 id={titleId}>{title}</h2>
      <p id={bodyId}>{body}</p>
      <div className="fo-dialog-actions">
        <button ref={cancelBtn} type="button" className="ctl" onClick={() => onAnswer(false)}>
          {cancel}
        </button>
        <button type="button" className={danger ? "ctl fo-danger" : "ctl fo-primary"} onClick={() => onAnswer(true)}>
          {confirm}
        </button>
      </div>
    </dialog>
  );
}

/** const [ask, dialog] = useConfirm(); render {dialog}; await ask({ title, body, confirm, cancel, danger }) -> boolean. */
export function useConfirm() {
  const [req, setReq] = useState(null);
  const ask = useCallback((opts) => new Promise((resolve) => setReq({ opts, resolve })), []);
  const answer = (ok) => {
    req.resolve(ok);
    setReq(null);
  };
  return [ask, req ? <ConfirmDialog {...req.opts} onAnswer={answer} /> : null];
}
