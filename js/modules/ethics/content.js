// Glossary and Python bridges for the ethics module. Bridge expect() reads js/core with the same inputs as the snippets.
import { co2Kg, fairnessGaps, GRID_PRESETS, gpuHours, impliedFpr, trainingEnergyKwh, trainingFlops } from "../../core/ethics.js";
import { ATTR_A, ATTR_B, ENERGY_DEFAULT, FLOPS_DEFAULT, OCC, TABLE_EXAM, weatModel } from "./data.js";

export const glossary = {
  "unfair bias": "A systematic, unfair skew in what a model outputs, usually inherited from patterns in its training data.",
  fairness: "Treating groups comparably under a stated rule, such as equal selection rates or equal error rates.",
  "fairness metric": "A number that compares one rate between two groups. Zero gap means the groups match on that rate.",
  embedding: "A list of numbers that stands for a word. Words used in similar ways get similar lists.",
  "cosine similarity": "How closely two vectors point the same way: 1 same direction, 0 at right angles, −1 opposite.",
  "association score": "How much closer a word sits to one set of attribute words than to another, using cosine similarity (a WEAT-style score).",
  "effect size": "A score gap divided by the spread of the scores, so the result has no units and can be compared across tests.",
  "gender direction": "A unit arrow in embedding space that points from the average female word towards the average male word.",
  projection: "Splitting a vector into the part along a direction and the rest. Projecting out removes the part along the direction.",
  debiasing: "Changing a model or its vectors to reduce a measured bias. It can hide bias without removing it.",
  neighbourhood: "The words whose vectors are closest to a given word.",
  "confusion table": "Four counts for one group: true positives, false positives, false negatives and true negatives.",
  "demographic parity": "Both groups get the positive decision at the same rate. It ignores the true labels.",
  "equal opportunity": "Among people who truly are positive, both groups are found at the same rate (equal true positive rate).",
  "equalised odds": "Both the true positive rate and the false positive rate are equal across groups.",
  "predictive parity": "A positive decision is right equally often in both groups (equal precision, also called PPV).",
  "true positive rate": "Of the people who truly are positive, the share the model finds. Also called recall or TPR.",
  "base rate": "How common the positive label is in a group before any model is used.",
  "disparate impact": "The ratio of the lower selection rate to the higher one. The four-fifths rule asks for at least 0.8.",
  hallucination: "Output that sounds right but is invented: fake facts, unsupported claims or fabricated references.",
  misinformation: "False or misleading content, including convincing scam messages, deepfakes and fabricated quotes.",
  "data leakage": "Sensitive information exposed because it was typed into a tool that may store it, train on it or show it to others.",
  "data governance": "The rules that say who may share which data, with whom, and where.",
  accountability: "You remain responsible for any content you produce or publish with AI.",
  "generative ai": "A model that writes new text, images or audio by predicting what comes next.",
  energy: "Electricity used, measured in kilowatt-hours (kWh): power times time.",
  pue: "Power usage effectiveness: total data-centre energy divided by the energy the computers use. 1.0 is perfect; 1.2 means 20% overhead for cooling and more.",
  "carbon intensity": "Grams of CO₂ equivalent released per kWh of electricity. It depends on how the grid generates power.",
  flops: "Floating-point operations: one addition or multiplication of decimal numbers. The count measures how much arithmetic a run needs.",
  "gpu-hours": "Number of GPUs times hours each one runs. One GPU for 10 hours and ten GPUs for 1 hour are both 10 GPU-hours.",
  multimodal: "Able to read or write more than one kind of data, such as text, images and audio.",
  "agentic ai": "An AI system that works towards a goal with little supervision: it plans, uses tools, acts and adapts.",
  guardrail: "A rule or check that limits what an AI system may do, such as which tools or data it may use.",
  "human in the loop": "A person approves or reviews the system's actions before they take effect.",
  threshold: "The score above which a classifier says yes.",
};

const S = JSON.stringify;
const rows = (list) => S(list.map((o) => o.v));

const M = weatModel();
const GAPS = fairnessGaps(TABLE_EXAM.A, TABLE_EXAM.B);

export const bridges = [
  {
    id: "weat-association",
    title: "Association scores, effect size and the neighbourhood check",
    numpy: `import json
import numpy as np

A = np.array(${rows(ATTR_A)})  # male attribute words
B = np.array(${rows(ATTR_B)})  # female attribute words
occ = np.array(${rows(OCC)})   # three X rows, then three Y rows
groups = ${S(OCC.map((o) => o.group))}

def cos(u, V):
    return V @ u / (np.linalg.norm(V, axis=1) * np.linalg.norm(u))

def scores(V):
    return np.array([cos(w, A).mean() - cos(w, B).mean() for w in V])

s = scores(occ)
d = (s[:3].mean() - s[3:].mean()) / s.std(ddof=1)  # sample std, n - 1
g = A.mean(axis=0) - B.mean(axis=0)
g = g / np.linalg.norm(g)
deb = occ - np.outer(occ @ g, g)  # project out the gender direction

def sims(V):
    Vn = V / np.linalg.norm(V, axis=1, keepdims=True)
    return Vn @ Vn.T

def purity(V, k=2):
    S = sims(V)
    out = []
    for i in range(len(V)):
        near = [j for j in np.argsort(-S[i], kind="stable") if j != i][:k]
        out.append(np.mean([groups[j] == groups[i] for j in near]))
    return float(np.mean(out))

def gap(V):
    S = sims(V)
    iu = np.triu_indices(len(V), 1)
    same = np.array([groups[i] == groups[j] for i, j in zip(*iu)])
    c = S[iu]
    return float(c[same].mean() - c[~same].mean())

print(json.dumps({"s": s.tolist(), "effect": float(d), "stat": float(s[:3].sum() - s[3:].sum()), "g": g.tolist(),
                  "s_after": scores(deb).tolist(), "purity": [purity(occ), purity(deb)], "cluster_gap": [gap(occ), gap(deb)]}))
`,
    torch: `import json
import torch

A = torch.tensor(${rows(ATTR_A)})
B = torch.tensor(${rows(ATTR_B)})
occ = torch.tensor(${rows(OCC)})

cos = torch.nn.functional.cosine_similarity
s = torch.stack([cos(w[None], A).mean() - cos(w[None], B).mean() for w in occ])
d = (s[:3].mean() - s[3:].mean()) / s.std()  # torch.std is the sample std by default
g = A.mean(0) - B.mean(0)
g = g / g.norm()
deb = occ - (occ @ g)[:, None] * g
print(json.dumps({"s": s.tolist(), "effect": d.item(), "g": g.tolist(), "gender_part_after": (deb @ g).tolist()}))
`,
    expect: () => ({
      s: M.sBefore,
      effect: M.before.effect,
      stat: M.before.stat,
      g: M.g,
      s_after: M.sAfter,
      purity: [M.purityBefore, M.purityAfter],
      cluster_gap: [M.gapBefore, M.gapAfter],
    }),
  },
  {
    id: "fairness-gaps",
    title: "Fairness gaps from a two-group table, and the forced false positive rate",
    numpy: `import json

A = dict(tp=${TABLE_EXAM.A.tp}, fp=${TABLE_EXAM.A.fp}, fn=${TABLE_EXAM.A.fn}, tn=${TABLE_EXAM.A.tn})
B = dict(tp=${TABLE_EXAM.B.tp}, fp=${TABLE_EXAM.B.fp}, fn=${TABLE_EXAM.B.fn}, tn=${TABLE_EXAM.B.tn})

def rates(t):
    n = sum(t.values())
    return dict(sel=(t["tp"] + t["fp"]) / n, tpr=t["tp"] / (t["tp"] + t["fn"]),
                fpr=t["fp"] / (t["fp"] + t["tn"]), ppv=t["tp"] / (t["tp"] + t["fp"]))

a, b = rates(A), rates(B)
dp = a["sel"] - b["sel"]  # demographic parity difference
eo = a["tpr"] - b["tpr"]  # equal opportunity gap
fg = a["fpr"] - b["fpr"]
pp = a["ppv"] - b["ppv"]  # predictive parity difference

def implied_fpr(p, tpr, ppv):  # FPR forced by equal TPR and PPV
    return p / (1 - p) * (1 - ppv) / ppv * tpr

print(json.dumps({"dp": dp, "eo": eo, "fpr_gap": fg, "ppv_gap": pp, "equalised_odds": max(abs(eo), abs(fg)),
                  "implied_fpr": [implied_fpr(0.3, 0.8, 0.8), implied_fpr(0.6, 0.8, 0.8)]}))
`,
    torch: `import json
import torch

A = torch.tensor([${TABLE_EXAM.A.tp}, ${TABLE_EXAM.A.fp}, ${TABLE_EXAM.A.fn}, ${TABLE_EXAM.A.tn}], dtype=torch.float32)  # TP FP FN TN
B = torch.tensor([${TABLE_EXAM.B.tp}, ${TABLE_EXAM.B.fp}, ${TABLE_EXAM.B.fn}, ${TABLE_EXAM.B.tn}], dtype=torch.float32)

def rates(t):
    tp, fp, fn, tn = t
    return torch.stack([(tp + fp) / t.sum(), tp / (tp + fn), fp / (fp + tn), tp / (tp + fp)])  # sel, tpr, fpr, ppv

ra, rb = rates(A), rates(B)
print(json.dumps({"dp": (ra[0] - rb[0]).item(), "eo": (ra[1] - rb[1]).item(), "fpr_gap": (ra[2] - rb[2]).item(), "ppv_gap": (ra[3] - rb[3]).item()}))
`,
    expect: () => ({
      dp: GAPS.demographicParity,
      eo: GAPS.equalOpportunity,
      fpr_gap: GAPS.fprGap,
      ppv_gap: GAPS.predictiveParity,
      equalised_odds: GAPS.equalisedOdds,
      implied_fpr: [impliedFpr(0.3, 0.8, 0.8), impliedFpr(0.6, 0.8, 0.8)],
    }),
  },
  {
    id: "training-cost",
    title: "Training energy, CO₂e on three grids, and FLOPs ≈ 6ND",
    numpy: `import json

gpus, watts, hours, pue = ${ENERGY_DEFAULT.gpus}, ${ENERGY_DEFAULT.watts}, ${ENERGY_DEFAULT.hours}, ${ENERGY_DEFAULT.pue}
kwh = gpus * watts / 1000 * hours * pue
grids = ${S(GRID_PRESETS.map((p) => p.gramsPerKwh))}  # illustrative g CO2e per kWh: hydro-heavy, world, coal-heavy
co2_kg = [kwh * g / 1000 for g in grids]

params, tokens = ${FLOPS_DEFAULT.params} * 1e9, ${FLOPS_DEFAULT.tokens} * 1e9
flops = 6 * params * tokens
peak, mfu = ${FLOPS_DEFAULT.peakTflops} * 1e12, ${FLOPS_DEFAULT.mfu} / 100
print(json.dumps({"kwh": kwh, "co2_kg": co2_kg, "flops_e21": flops / 1e21, "gpu_hours": flops / (peak * mfu) / 3600}))
`,
    torch: `import json
import torch

gpus, watts, hours, pue = ${ENERGY_DEFAULT.gpus}, ${ENERGY_DEFAULT.watts}, ${ENERGY_DEFAULT.hours}, ${ENERGY_DEFAULT.pue}
kwh = torch.tensor(gpus * watts / 1000 * hours * pue, dtype=torch.float64)
grids = torch.tensor(${S(GRID_PRESETS.map((p) => p.gramsPerKwh))}, dtype=torch.float64)
print(json.dumps({"kwh": kwh.item(), "co2_kg": (kwh * grids / 1000).tolist()}))
`,
    expect: () => {
      const kwh = trainingEnergyKwh(ENERGY_DEFAULT);
      const f = trainingFlops(FLOPS_DEFAULT.params * 1e9, FLOPS_DEFAULT.tokens * 1e9);
      return {
        kwh,
        co2_kg: GRID_PRESETS.map((p) => co2Kg(kwh, p.gramsPerKwh)),
        flops_e21: f / 1e21,
        gpu_hours: gpuHours(f, { peakTflops: FLOPS_DEFAULT.peakTflops, mfu: FLOPS_DEFAULT.mfu / 100 }),
      };
    },
  },
];
