// Confirmation dialog on native <dialog>.showModal(): browser traps focus, makes the page inert, Escape cancels.
import { h, uid } from "./dom.js";

/** confirmDialog(parent, {title, body: string|Node, confirm, cancel, danger}) -> Promise<boolean>. */
// Cancel holds initial focus. Escape, backdrop, Cancel -> false. Focus returns to opener.
export function confirmDialog(parent, { title, body, confirm = "Confirm", cancel = "Cancel", danger = false }) {
  const opener = document.activeElement;
  const id = uid("dlg");
  return new Promise((resolve) => {
    const no = h("button", { type: "button", class: "btn", autofocus: true, onclick: () => dlg.close("no") }, cancel);
    const yes = h("button", { type: "button", class: `btn btn-primary${danger ? " is-danger" : ""}`, onclick: () => dlg.close("yes") }, confirm);
    const dlg = h(
      "dialog",
      { class: "dlg", "aria-labelledby": `${id}-t`, "aria-describedby": `${id}-b` },
      h("h2", { id: `${id}-t` }, title),
      h("div", { id: `${id}-b`, class: "dlg-body" }, body),
      h("div", { class: "dlg-actions" }, no, yes),
    );
    dlg.addEventListener("click", (e) => {
      // backdrop click = target is the dialog itself and point outside its box
      const r = dlg.getBoundingClientRect();
      if (e.target === dlg && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dlg.close("no");
    });
    dlg.addEventListener("close", () => {
      const ok = dlg.returnValue === "yes";
      dlg.remove();
      if (opener?.isConnected) opener.focus();
      resolve(ok);
    });
    parent.append(dlg);
    dlg.showModal();
    no.focus();
  });
}
