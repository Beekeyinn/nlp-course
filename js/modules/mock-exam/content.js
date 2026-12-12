// Glossary and Python bridge for the mock exam. expect() uses the same seed and weights as the snippets.
import { SYLLABUS, drawModules, weightMap } from "../../core/mockexam.js";

export const BRIDGE_SEED = 2025;

export const glossary = {
  "mock exam": "A practice paper built like the real one: six questions, attempt any five, 50 marks, 90 minutes.",
  seed: "A whole number that fixes every random choice. The same seed always builds the same paper.",
  "syllabus weight": "The share of the course that a module covers, from the unit hours. A bigger share means more questions.",
  "weighted draw": "A random pick where bigger weights are likelier, like a raffle where some people hold more tickets.",
  "pseudo-random": "Numbers that look random but come from a fixed formula, so a seed repeats them exactly.",
  mulberry32: "A tiny formula that turns a seed into a stream of numbers between 0 and 1. Fast and repeatable.",
  "marking scheme": "A list of the points an answer must make and the marks each point earns.",
  rubric: "Another word for a marking scheme: checkboxes you tick for the points your answer made.",
  "self-marking": "Marking your own answer against the model answer. It only helps if you are strict.",
  pacing: "Spending your time evenly: here about 18 minutes per question.",
  "weak topic": "A module where you lost marks on a question that counted. Ranked by marks lost times syllabus weight.",
  priority: "Marks lost in a module multiplied by its syllabus weight. The biggest number is revised first.",
  "answer key": "The correct numbers for a question, computed from the same code as the module pages.",
};

const PY_IDS = JSON.stringify(SYLLABUS.map((r) => r.module));
const PY_W = JSON.stringify(SYLLABUS.map((r) => r.weight));
const PY_N = JSON.stringify(SYLLABUS.map((r) => r.problems_min));

export const bridges = [
  {
    id: "seeded-module-draw",
    title: "Seeded weighted draw of six modules (the first step of building a paper)",
    numpy: `import json
import numpy as np

modules = ${PY_IDS}
weight = np.array(${PY_W})
need = np.array(${PY_N})
eff = weight * need  # draw weight = syllabus weight x minimum problems
MASK = 0xFFFFFFFF
state = ${BRIDGE_SEED} & MASK


def next_u():  # mulberry32, all arithmetic modulo 2**32 like JavaScript's Math.imul
    global state
    state = (state + 0x6D2B79F5) & MASK
    t = state
    t = ((t ^ (t >> 15)) * (t | 1)) & MASK
    t = t ^ ((t + (((t ^ (t >> 7)) * (t | 61)) & MASK)) & MASK)
    return ((t ^ (t >> 14)) & MASK) / 4294967296


bag = list(range(len(modules)))
picked, us = [], []
for _ in range(6):  # without replacement: a module leaves the bag once drawn
    cum = np.cumsum(eff[bag])
    u = next_u()
    hit = (u * cum[-1]) < cum  # first running sum above the target wins
    k = int(np.argmax(hit)) if hit.any() else len(bag) - 1
    picked.append(modules[bag[k]])
    us.append(u)
    bag.pop(k)
print(json.dumps({"picked": picked, "u": us}))
`,
    torch: `import json
import torch

modules = ${PY_IDS}
eff = torch.tensor(${PY_W}, dtype=torch.float64) * torch.tensor(${PY_N}, dtype=torch.float64)
MASK = 0xFFFFFFFF
state = ${BRIDGE_SEED} & MASK


def next_u():  # same mulberry32 as the NumPy version
    global state
    state = (state + 0x6D2B79F5) & MASK
    t = state
    t = ((t ^ (t >> 15)) * (t | 1)) & MASK
    t = t ^ ((t + (((t ^ (t >> 7)) * (t | 61)) & MASK)) & MASK)
    return ((t ^ (t >> 14)) & MASK) / 4294967296


bag = list(range(len(modules)))
picked, us = [], []
for _ in range(6):
    cum = torch.cumsum(eff[bag], dim=0)
    u = next_u()
    hit = (u * cum[-1]) < cum
    k = int(hit.int().argmax()) if bool(hit.any()) else len(bag) - 1
    picked.append(modules[bag[k]])
    us.append(u)
    bag.pop(k)
print(json.dumps({"picked": picked, "u": us}))
`,
    expect: () => {
      const eff = weightMap(SYLLABUS);
      const r = drawModules(eff, SYLLABUS.map((x) => x.module), 6, BRIDGE_SEED);
      return { picked: r.picked, u: r.draws.map((d) => d.u) };
    },
  },
];
