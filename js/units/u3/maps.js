// Per-subject literal maps: each number the text files print -> the js/core value behind it (through ./calc.js).
// Pure (no DOM). Pages pass a map to bindSubject; a literal that disagrees with its value warns and stays.
import {
  bpttFacts, dlFacts, encdecFacts, ffnFacts, gruFacts, lstmFacts, rnnFacts, seqFacts, vanishFacts,
} from "./calc.js";
import { fmt } from "../../ui/format.js";
import { grp } from "./bind.js";

const pow = (f, n) => f ** n;

export function map111() {
  const { probs } = dlFacts();
  return { "0.6652": probs[0], "0.2447": probs[1], "0.0900": probs[2] };
}

export function map112() {
  const f = ffnFacts();
  const { neuron: n, ffn, sm, collapse } = f;
  return {
    "0.0997": n.tanh,
    "0.5250": n.sig,
    "0.6044": ffn.h1[1],
    "0.4244": ffn.y[0],
    "0.6652": sm.probs[0],
    "0.2447": sm.probs[1],
    "0.0900": sm.probs[2],
    "0.4076": sm.loss[0],
    "2.4076": sm.loss[2],
    "−0.3047": ffn.z2[0],
    "0.3047": -ffn.z2[0],
    "0.8571": ffn.loss,
    "−0.7": collapse.one[0],
  };
}

export function map221() {
  const { rnn, memory, count } = rnnFacts();
  const [a, b, c] = rnn.steps;
  return {
    "0.7616": a.h,
    "0.7068": b.h,
    "−0.5694": c.h,
    "0.8808": b.a,
    "−0.6466": c.a,
    "0.6420": memory.steps[1].h,
    "0.5663": memory.steps[2].h,
    "4,800": grp(count.slide),
    "4,864": grp(count.torch),
    "17,792": grp(count.wide),
  };
}

export function map222() {
  const { main: m, exam: e, product } = bpttFacts();
  const f = m.factors;
  return {
    "−0.5108": m.terms[2],
    "−0.1377": m.terms[1],
    "−0.6485": m.gW,
    "0.5004": m.steps[1].slope,
    "0.6758": m.steps[2].slope,
    "−0.5694": m.steps[2].h,
    "0.5718": m.loss,
    "−1.0694": m.dh[3],
    "−0.7227": m.da[3],
    "−0.3613": m.dh[2],
    "−0.1808": m.da[2],
    "−0.0904": m.dh[1],
    "−0.0380": m.da[1],
    "0.5649": m.next.whh,
    "0.2502": f[1],
    "0.3379": f[2],
    "0.0178": product,
    "−0.0190": m.dh[0],
    // exam item: w_hh = 1, two steps, target 0
    "0.7616": e.steps[0].h,
    "0.6420": e.steps[1].h,
    "0.2061": e.loss,
    "0.5878": e.steps[1].slope,
    "0.4200": e.steps[0].slope,
    "0.3774": e.da[2],
    "0.1585": e.da[1],
    "0.2874": e.gW,
    "0.8563": e.next.whh,
  };
}

export function map331() {
  const v = vanishFacts();
  const x = v.exam;
  return {
    "0.0778": v.pow[5],
    "0.0060": v.pow[10],
    "57.6650": v.explode.value,
    "0.3487": v.gates.f1Short,
    "0.6050": v.gates.f2Long,
    "0.6000": x.factors[0],
    "0.6720": x.factors[1],
    "0.7280": x.factors[2],
    "0.5120": x.factors[3],
    "0.1503": x.running.at(-1),
    "0.0101": v.atNine,
    "0.4536": v.path.lstm,
    "0.1991": v.path.rnn,
    "0.0010": pow(0.5, 10),
  };
}

export function map332() {
  const L = lstmFacts();
  const { one, slide27: s, count, path } = L;
  return {
    "0.5744": s.f[0],
    "0.7251": s.f[1],
    "0.3659": s.f[2],
    "0.5170": s.fc[0],
    "0.2900": s.fc[1],
    "0.0732": s.fc[2],
    "0.7311": L.swapped,
    "0.7773": one.f,
    "−0.6201": L.two[1].cand,
    "0.6617": one.ic,
    "1.4390": one.c,
    "0.6068": one.h,
    "0.9774": Number(fmt(one.o, 4)) * Number(fmt(one.c, 4)), // the hand-rounded product, as the page prints it
    "0.3487": path.longLstm,
    "0.0010": path.longRnn,
    "0.9051": one.cand,
    "0.6792": one.o,
    "0.8935": one.tanhC,
    "19,200": grp(count.lstm),
    "19,456": grp(count.lstm2),
    "4,800": grp(count.rnn),
    "0.4536": path.lstm,
    "0.1991": path.rnn,
  };
}

export function map333() {
  const g = gruFacts();
  return {
    "0.3655": g.rh,
    "0.7936": g.h,
    "0.7773": g.z,
    "0.7311": g.r,
    "1.3655": g.p.ch * g.rh + g.p.cx * g.x,
    "0.8777": g.cand,
    "14,400": grp(g.count.gru),
    "19,200": grp(g.count.lstm),
    "4,800": grp(g.count.rnn),
  };
}

export function map341() {
  const { lm, ce } = seqFacts();
  return {
    "0.0100": lm.product,
    "0.6931": ce.losses[0],
    "1.3863": ce.losses[1],
    "0.2231": ce.losses[2],
    "2.3026": ce.sum,
    "0.7675": ce.mean,
    "0.1000": ce.product,
  };
}

export function map342() {
  const { ctx, dec } = encdecFacts();
  return { "0.0807": ctx.h, "0.1463": ctx.c, "0.2159": dec[0].h, "0.3969": dec[0].c };
}
