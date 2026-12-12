// GRU comparison (Variant note): same inputs as the lab, a GRU step beside the LSTM step, and parameter counts.
import { gruParams, gruStep, lstmParams, lstmScalarRun, rnnParams, scalarGru } from "../../core/lstm.js";
import { h, T, dfn, store } from "../../ui/dom.js";
import { renderValues } from "../../ui/stepper.js";
import { GRU_P } from "./params.js";
import { controls, field } from "../../ui/forms.js";
import { gateTable } from "./util.js";

export function buildGru(body, env, model) {
  const { formula } = env.ctx.katex;
  const st = store({ p: { ...GRU_P }, nh: 64, nx: 10 });
  const fig = env.visual(body, "gru-compare", {
    title: "GRU against LSTM",
    caption: `A ${dfn("gru", "GRU")} merges the cell and hidden states into one and uses two gates. It takes the lab's x(t) and h(t−1). Variant note: the GRU is not in the lecturer's slides; the form below follows the course-supplied article Understanding LSTM Networks.`,
  });
  formula(
    fig,
    T`\begin{aligned}\gatehi{z_t}&=\sigma(W_z\cdot[h_{t-1},x_t])\\\gatehi{r_t}&=\sigma(W_r\cdot[h_{t-1},x_t])\\\tilde h_t&=\tanh(W\cdot[\gatehi{r_t}*h_{t-1},x_t])\\\hid{h_t}&=(1-\gatehi{z_t})*h_{t-1}+\gatehi{z_t}*\tilde h_t\end{aligned}`,
    "the update gate z blends the old hidden state with a new candidate; the reset gate r decides how much of the old state the candidate may see. There is no separate cell state.",
  );
  const table = gateTable(
    st.get().p,
    [
      ["z", "update z", "c-gate-hi"],
      ["r", "reset r", "c-gate-hi"],
      ["c", "candidate h̃ (tanh)", "c-hidden"],
    ],
    "GRU weights (no biases in this form): gate = σ(w_h · h(t−1) + w_x · x(t)). For the candidate, h(t−1) is first multiplied by r.",
    (p) => st.set({ p }),
    { bias: false },
  );
  const sizes = controls(field("Hidden size n_h", st.get().nh, (v) => st.set({ nh: Math.max(1, Math.round(v)) })), field("Input size n_x", st.get().nx, (v) => st.set({ nx: Math.max(1, Math.round(v)) })));
  const dl = h("dl", { class: "st-values" });
  const dc = h("dl", { class: "st-values" });
  fig.append(table.el, dl, h("p", { class: "mini-h" }, "Parameters of one layer (one bias per gate): the GRU has 3 weight blocks, the LSTM 4."), sizes, dc);

  function render() {
    const { p, nh, nx } = st.get();
    const { x, h: hh, c, p: lp } = model.get();
    const g = gruStep(scalarGru(p), [x], [hh]);
    const l = lstmScalarRun(lp, [x], hh, c)[0];
    renderValues(
      dl,
      { "z(t) update gate": g.zg, "r(t) reset gate": g.r, "r * h(t−1)": g.rhPrev, "h̃(t) candidate": g.cand, "GRU h(t)": g.h, "LSTM h(t), same x and h(t−1)": l.h },
      ["GRU h(t)", "LSTM h(t), same x and h(t−1)"],
    );
    renderValues(dc, { "RNN": rnnParams(nh, nx), "GRU": gruParams(nh, nx), "LSTM": lstmParams(nh, nx) }, ["GRU", "LSTM"]);
  }
  st.on(render);
  env.track(model.on(() => render()));
  render();
}
