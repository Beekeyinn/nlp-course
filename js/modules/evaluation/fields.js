// Module-local field wiring on top of ctx.forms. Not a new primitive: one shared-state text box.
import { textField } from "../../ui/forms.js";

// Free text is capped so an editor cannot feed an unbounded n-gram table.
const MAX_CHARS = 300;

/** Wide text field bound to st[key]; every copy of it stays in step with the store. env.track drops the subscription on unmount. */
export function syncedText(label, st, key, env) {
  const f = textField(label, st.get()[key], (v) => st.set({ [key]: v }), { wide: true, maxLength: MAX_CHARS });
  env.track(st.on((s) => f.sync(s[key])));
  return f;
}
