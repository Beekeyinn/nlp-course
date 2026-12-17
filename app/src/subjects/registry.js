import { lazy } from "react";

// R72: load() resolves { subject, bind } so the calculation code (js/core, bind modules) loads with the subject, not at startup.
const pair = ([text, bindMod]) => ({ subject: text.subject, bind: bindMod.bind });

// id -> { load() -> { subject, bind(subject) -> { values, compute } }, figures: { intuition?, see? } via React.lazy only }
export const registry = {
  "u4-1-1": {
    load: () => Promise.all([import("../../../js/units/u4/text/u4-1-1.js"), import("./u4-1-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u4/u4-1-1-intuition.jsx")),
      see: lazy(() => import("../figures/u4/u4-1-1-see.jsx")),
    },
  },
  "u4-1-2": {
    load: () => Promise.all([import("../../../js/units/u4/text/u4-1-2.js"), import("./u4-1-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u4/u4-1-2-intuition.jsx")),
      see: lazy(() => import("../figures/u4/u4-1-2-see.jsx")),
    },
  },
  "u4-2-1": {
    load: () => Promise.all([import("../../../js/units/u4/text/u4-2-1.js"), import("./u4-2-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u4/u4-2-1-intuition.jsx")),
      see: lazy(() => import("../figures/u4/u4-2-1-see.jsx")),
    },
  },
  "u4-2-3": {
    load: () => Promise.all([import("../../../js/units/u4/text/u4-2-3.js"), import("./u4-2-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u4/u4-2-3-intuition.jsx")),
      see: lazy(() => import("../figures/u4/u4-2-3-see.jsx")),
    },
  },
  "u4-2-4": {
    load: () => Promise.all([import("../../../js/units/u4/text/u4-2-4.js"), import("./u4-2-4.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u4/u4-2-4-intuition.jsx")),
      see: lazy(() => import("../figures/u4/u4-2-4-see.jsx")),
    },
  },
  "u4-2-5": {
    load: () => Promise.all([import("../../../js/units/u4/text/u4-2-5.js"), import("./u4-2-5.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u4/u4-2-5-intuition.jsx")),
      see: lazy(() => import("../figures/u4/u4-2-5-see.jsx")),
    },
  },
  "u4-2-2": {
    load: () => Promise.all([import("../../../js/units/u4/text/u4-2-2.js"), import("./u4-2-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u4/u4-2-2-intuition.jsx")),
      see: lazy(() => import("../figures/u4/u4-2-2-see.jsx")),
    },
  },
  "u1-1-1": {
    load: () => Promise.all([import("../../../js/units/u1/text/u1-1-1.js"), import("./u1-1-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u1/u1-1-1-intuition.jsx")),
      see: lazy(() => import("../figures/u1/u1-1-1-see.jsx")),
    },
  },
  "u1-1-2": {
    load: () => Promise.all([import("../../../js/units/u1/text/u1-1-2.js"), import("./u1-1-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u1/u1-1-2-intuition.jsx")),
      see: lazy(() => import("../figures/u1/u1-1-2-see.jsx")),
    },
  },
  "u1-2-1": {
    load: () => Promise.all([import("../../../js/units/u1/text/u1-2-1.js"), import("./u1-2-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u1/u1-2-1-intuition.jsx")),
      see: lazy(() => import("../figures/u1/u1-2-1-see.jsx")),
    },
  },
  "u1-2-2": {
    load: () => Promise.all([import("../../../js/units/u1/text/u1-2-2.js"), import("./u1-2-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u1/u1-2-2-intuition.jsx")),
      see: lazy(() => import("../figures/u1/u1-2-2-see.jsx")),
    },
  },
  "u1-2-3": {
    load: () => Promise.all([import("../../../js/units/u1/text/u1-2-3.js"), import("./u1-2-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u1/u1-2-3-intuition.jsx")),
      see: lazy(() => import("../figures/u1/u1-2-3-see.jsx")),
    },
  },
  "u1-3-1": {
    load: () => Promise.all([import("../../../js/units/u1/text/u1-3-1.js"), import("./u1-3-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u1/u1-3-1-intuition.jsx")),
      see: lazy(() => import("../figures/u1/u1-3-1-see.jsx")),
    },
  },
  "u1-3-2": {
    load: () => Promise.all([import("../../../js/units/u1/text/u1-3-2.js"), import("./u1-3-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u1/u1-3-2-intuition.jsx")),
      see: lazy(() => import("../figures/u1/u1-3-2-see.jsx")),
    },
  },
  "u1-3-3": {
    load: () => Promise.all([import("../../../js/units/u1/text/u1-3-3.js"), import("./u1-3-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u1/u1-3-3-intuition.jsx")),
      see: lazy(() => import("../figures/u1/u1-3-3-see.jsx")),
    },
  },
  "u1-4-1": {
    load: () => Promise.all([import("../../../js/units/u1/text/u1-4-1.js"), import("./u1-4-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u1/u1-4-1-intuition.jsx")),
      see: lazy(() => import("../figures/u1/u1-4-1-see.jsx")),
    },
  },
  "u1-4-2": {
    load: () => Promise.all([import("../../../js/units/u1/text/u1-4-2.js"), import("./u1-4-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u1/u1-4-2-intuition.jsx")),
      see: lazy(() => import("../figures/u1/u1-4-2-see.jsx")),
    },
  },
  "u1-4-3": {
    load: () => Promise.all([import("../../../js/units/u1/text/u1-4-3.js"), import("./u1-4-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u1/u1-4-3-intuition.jsx")),
      see: lazy(() => import("../figures/u1/u1-4-3-see.jsx")),
    },
  },
  "u2-1-1": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-1-1.js"), import("./u2-1-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-1-1-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-1-1-see.jsx")),
    },
  },
  "u2-1-2": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-1-2.js"), import("./u2-1-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-1-2-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-1-2-see.jsx")),
    },
  },
  "u2-2-1": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-2-1.js"), import("./u2-2-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-2-1-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-2-1-see.jsx")),
    },
  },
  "u2-2-2": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-2-2.js"), import("./u2-2-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-2-2-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-2-2-see.jsx")),
    },
  },
  "u2-2-3": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-2-3.js"), import("./u2-2-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-2-3-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-2-3-see.jsx")),
    },
  },
  "u2-2-4": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-2-4.js"), import("./u2-2-4.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-2-4-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-2-4-see.jsx")),
    },
  },
  "u2-3-1": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-3-1.js"), import("./u2-3-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-3-1-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-3-1-see.jsx")),
    },
  },
  "u2-3-2": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-3-2.js"), import("./u2-3-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-3-2-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-3-2-see.jsx")),
    },
  },
  "u2-3-3": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-3-3.js"), import("./u2-3-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-3-3-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-3-3-see.jsx")),
    },
  },
  "u2-4-1": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-4-1.js"), import("./u2-4-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-4-1-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-4-1-see.jsx")),
    },
  },
  "u2-4-2": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-4-2.js"), import("./u2-4-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-4-2-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-4-2-see.jsx")),
    },
  },
  "u2-4-3": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-4-3.js"), import("./u2-4-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-4-3-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-4-3-see.jsx")),
    },
  },
  "u2-4-4": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-4-4.js"), import("./u2-4-4.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-4-4-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-4-4-see.jsx")),
    },
  },
  "u2-4-5": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-4-5.js"), import("./u2-4-5.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-4-5-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-4-5-see.jsx")),
    },
  },
  "u2-5-1": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-5-1.js"), import("./u2-5-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-5-1-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-5-1-see.jsx")),
    },
  },
  "u2-5-2": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-5-2.js"), import("./u2-5-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-5-2-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-5-2-see.jsx")),
    },
  },
  "u2-6-1": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-6-1.js"), import("./u2-6-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-6-1-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-6-1-see.jsx")),
    },
  },
  "u2-6-2": {
    load: () => Promise.all([import("../../../js/units/u2/text/u2-6-2.js"), import("./u2-6-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u2/u2-6-2-intuition.jsx")),
      see: lazy(() => import("../figures/u2/u2-6-2-see.jsx")),
    },
  },
  "u3-1-1": {
    load: () => Promise.all([import("../../../js/units/u3/text/u3-1-1.js"), import("./u3-1-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u3/u3-1-1-intuition.jsx")),
      see: lazy(() => import("../figures/u3/u3-1-1-see.jsx")),
    },
  },
  "u3-1-2": {
    load: () => Promise.all([import("../../../js/units/u3/text/u3-1-2.js"), import("./u3-1-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u3/u3-1-2-intuition.jsx")),
      see: lazy(() => import("../figures/u3/u3-1-2-see.jsx")),
    },
  },
  "u3-2-1": {
    load: () => Promise.all([import("../../../js/units/u3/text/u3-2-1.js"), import("./u3-2-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u3/u3-2-1-intuition.jsx")),
      see: lazy(() => import("../figures/u3/u3-2-1-see.jsx")),
    },
  },
  "u3-2-2": {
    load: () => Promise.all([import("../../../js/units/u3/text/u3-2-2.js"), import("./u3-2-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u3/u3-2-2-intuition.jsx")),
      see: lazy(() => import("../figures/u3/u3-2-2-see.jsx")),
    },
  },
  "u3-3-1": {
    load: () => Promise.all([import("../../../js/units/u3/text/u3-3-1.js"), import("./u3-3-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u3/u3-3-1-intuition.jsx")),
      see: lazy(() => import("../figures/u3/u3-3-1-see.jsx")),
    },
  },
  "u3-3-2": {
    load: () => Promise.all([import("../../../js/units/u3/text/u3-3-2.js"), import("./u3-3-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u3/u3-3-2-intuition.jsx")),
      see: lazy(() => import("../figures/u3/u3-3-2-see.jsx")),
    },
  },
  "u3-3-3": {
    load: () => Promise.all([import("../../../js/units/u3/text/u3-3-3.js"), import("./u3-3-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u3/u3-3-3-intuition.jsx")),
      see: lazy(() => import("../figures/u3/u3-3-3-see.jsx")),
    },
  },
  "u3-4-1": {
    load: () => Promise.all([import("../../../js/units/u3/text/u3-4-1.js"), import("./u3-4-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u3/u3-4-1-intuition.jsx")),
      see: lazy(() => import("../figures/u3/u3-4-1-see.jsx")),
    },
  },
  "u3-4-2": {
    load: () => Promise.all([import("../../../js/units/u3/text/u3-4-2.js"), import("./u3-4-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u3/u3-4-2-intuition.jsx")),
      see: lazy(() => import("../figures/u3/u3-4-2-see.jsx")),
    },
  },
  "u4-3-1": {
    load: () => Promise.all([import("../../../js/units/u4/text/u4-3-1.js"), import("./u4-3-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u4/u4-3-1-intuition.jsx")),
      see: lazy(() => import("../figures/u4/u4-3-1-see.jsx")),
    },
  },
  "u4-3-2": {
    load: () => Promise.all([import("../../../js/units/u4/text/u4-3-2.js"), import("./u4-3-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u4/u4-3-2-intuition.jsx")),
      see: lazy(() => import("../figures/u4/u4-3-2-see.jsx")),
    },
  },
  "u4-3-3": {
    load: () => Promise.all([import("../../../js/units/u4/text/u4-3-3.js"), import("./u4-3-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u4/u4-3-3-intuition.jsx")),
      see: lazy(() => import("../figures/u4/u4-3-3-see.jsx")),
    },
  },
  "u4-4-1": {
    load: () => Promise.all([import("../../../js/units/u4/text/u4-4-1.js"), import("./u4-4-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u4/u4-4-1-intuition.jsx")),
      see: lazy(() => import("../figures/u4/u4-4-1-see.jsx")),
    },
  },
  "u4-4-2": {
    load: () => Promise.all([import("../../../js/units/u4/text/u4-4-2.js"), import("./u4-4-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u4/u4-4-2-intuition.jsx")),
      see: lazy(() => import("../figures/u4/u4-4-2-see.jsx")),
    },
  },
  "u4-4-3": {
    load: () => Promise.all([import("../../../js/units/u4/text/u4-4-3.js"), import("./u4-4-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u4/u4-4-3-intuition.jsx")),
      see: lazy(() => import("../figures/u4/u4-4-3-see.jsx")),
    },
  },
  "u5-1-1": {
    load: () => Promise.all([import("../../../js/units/u5/text/u5-1-1.js"), import("./u5-1-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u5/u5-1-1-intuition.jsx")),
      see: lazy(() => import("../figures/u5/u5-1-1-see.jsx")),
    },
  },
  "u5-1-2": {
    load: () => Promise.all([import("../../../js/units/u5/text/u5-1-2.js"), import("./u5-1-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u5/u5-1-2-intuition.jsx")),
      see: lazy(() => import("../figures/u5/u5-1-2-see.jsx")),
    },
  },
  "u5-1-3": {
    load: () => Promise.all([import("../../../js/units/u5/text/u5-1-3.js"), import("./u5-1-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u5/u5-1-3-intuition.jsx")),
      see: lazy(() => import("../figures/u5/u5-1-3-see.jsx")),
    },
  },
  "u5-1-4": {
    load: () => Promise.all([import("../../../js/units/u5/text/u5-1-4.js"), import("./u5-1-4.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u5/u5-1-4-intuition.jsx")),
      see: lazy(() => import("../figures/u5/u5-1-4-see.jsx")),
    },
  },
  "u5-2-1": {
    load: () => Promise.all([import("../../../js/units/u5/text/u5-2-1.js"), import("./u5-2-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u5/u5-2-1-intuition.jsx")),
      see: lazy(() => import("../figures/u5/u5-2-1-see.jsx")),
    },
  },
  "u5-2-2": {
    load: () => Promise.all([import("../../../js/units/u5/text/u5-2-2.js"), import("./u5-2-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u5/u5-2-2-intuition.jsx")),
      see: lazy(() => import("../figures/u5/u5-2-2-see.jsx")),
    },
  },
  "u5-2-3": {
    load: () => Promise.all([import("../../../js/units/u5/text/u5-2-3.js"), import("./u5-2-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u5/u5-2-3-intuition.jsx")),
      see: lazy(() => import("../figures/u5/u5-2-3-see.jsx")),
    },
  },
  "u5-3-1": {
    load: () => Promise.all([import("../../../js/units/u5/text/u5-3-1.js"), import("./u5-3-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u5/u5-3-1-intuition.jsx")),
      see: lazy(() => import("../figures/u5/u5-3-1-see.jsx")),
    },
  },
  "u5-3-2": {
    load: () => Promise.all([import("../../../js/units/u5/text/u5-3-2.js"), import("./u5-3-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u5/u5-3-2-intuition.jsx")),
      see: lazy(() => import("../figures/u5/u5-3-2-see.jsx")),
    },
  },
  "u5-3-3": {
    load: () => Promise.all([import("../../../js/units/u5/text/u5-3-3.js"), import("./u5-3-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u5/u5-3-3-intuition.jsx")),
      see: lazy(() => import("../figures/u5/u5-3-3-see.jsx")),
    },
  },
  "u6-1-1": {
    load: () => Promise.all([import("../../../js/units/u6/text/u6-1-1.js"), import("./u6-1-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u6/u6-1-1-intuition.jsx")),
      see: lazy(() => import("../figures/u6/u6-1-1-see.jsx")),
    },
  },
  "u6-1-2": {
    load: () => Promise.all([import("../../../js/units/u6/text/u6-1-2.js"), import("./u6-1-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u6/u6-1-2-intuition.jsx")),
      see: lazy(() => import("../figures/u6/u6-1-2-see.jsx")),
    },
  },
  "u6-1-3": {
    load: () => Promise.all([import("../../../js/units/u6/text/u6-1-3.js"), import("./u6-1-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u6/u6-1-3-intuition.jsx")),
      see: lazy(() => import("../figures/u6/u6-1-3-see.jsx")),
    },
  },
  "u6-1-4": {
    load: () => Promise.all([import("../../../js/units/u6/text/u6-1-4.js"), import("./u6-1-4.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u6/u6-1-4-intuition.jsx")),
      see: lazy(() => import("../figures/u6/u6-1-4-see.jsx")),
    },
  },
  "u6-2-1": {
    load: () => Promise.all([import("../../../js/units/u6/text/u6-2-1.js"), import("./u6-2-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u6/u6-2-1-intuition.jsx")),
      see: lazy(() => import("../figures/u6/u6-2-1-see.jsx")),
    },
  },
  "u6-2-2": {
    load: () => Promise.all([import("../../../js/units/u6/text/u6-2-2.js"), import("./u6-2-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u6/u6-2-2-intuition.jsx")),
      see: lazy(() => import("../figures/u6/u6-2-2-see.jsx")),
    },
  },
  "u6-2-3": {
    load: () => Promise.all([import("../../../js/units/u6/text/u6-2-3.js"), import("./u6-2-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u6/u6-2-3-intuition.jsx")),
      see: lazy(() => import("../figures/u6/u6-2-3-see.jsx")),
    },
  },
  "u6-3-1": {
    load: () => Promise.all([import("../../../js/units/u6/text/u6-3-1.js"), import("./u6-3-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u6/u6-3-1-intuition.jsx")),
      see: lazy(() => import("../figures/u6/u6-3-1-see.jsx")),
    },
  },
  "u6-3-2": {
    load: () => Promise.all([import("../../../js/units/u6/text/u6-3-2.js"), import("./u6-3-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u6/u6-3-2-intuition.jsx")),
      see: lazy(() => import("../figures/u6/u6-3-2-see.jsx")),
    },
  },
  "u7-1-1": {
    load: () => Promise.all([import("../../../js/units/u7/text/u7-1-1.js"), import("./u7-1-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u7/u7-1-1-intuition.jsx")),
      see: lazy(() => import("../figures/u7/u7-1-1-see.jsx")),
    },
  },
  "u7-1-2": {
    load: () => Promise.all([import("../../../js/units/u7/text/u7-1-2.js"), import("./u7-1-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u7/u7-1-2-intuition.jsx")),
      see: lazy(() => import("../figures/u7/u7-1-2-see.jsx")),
    },
  },
  "u7-1-3": {
    load: () => Promise.all([import("../../../js/units/u7/text/u7-1-3.js"), import("./u7-1-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u7/u7-1-3-intuition.jsx")),
      see: lazy(() => import("../figures/u7/u7-1-3-see.jsx")),
    },
  },
  "u7-1-4": {
    load: () => Promise.all([import("../../../js/units/u7/text/u7-1-4.js"), import("./u7-1-4.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u7/u7-1-4-intuition.jsx")),
      see: lazy(() => import("../figures/u7/u7-1-4-see.jsx")),
    },
  },
  "u7-1-5": {
    load: () => Promise.all([import("../../../js/units/u7/text/u7-1-5.js"), import("./u7-1-5.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u7/u7-1-5-intuition.jsx")),
      see: lazy(() => import("../figures/u7/u7-1-5-see.jsx")),
    },
  },
  "u7-2-1": {
    load: () => Promise.all([import("../../../js/units/u7/text/u7-2-1.js"), import("./u7-2-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u7/u7-2-1-intuition.jsx")),
      see: lazy(() => import("../figures/u7/u7-2-1-see.jsx")),
    },
  },
  "u7-2-2": {
    load: () => Promise.all([import("../../../js/units/u7/text/u7-2-2.js"), import("./u7-2-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u7/u7-2-2-intuition.jsx")),
      see: lazy(() => import("../figures/u7/u7-2-2-see.jsx")),
    },
  },
  "u7-2-3": {
    load: () => Promise.all([import("../../../js/units/u7/text/u7-2-3.js"), import("./u7-2-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u7/u7-2-3-intuition.jsx")),
      see: lazy(() => import("../figures/u7/u7-2-3-see.jsx")),
    },
  },
  "u8-1-1": {
    load: () => Promise.all([import("../../../js/units/u8/text/u8-1-1.js"), import("./u8-1-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u8/u8-1-1-intuition.jsx")),
      see: lazy(() => import("../figures/u8/u8-1-1-see.jsx")),
    },
  },
  "u8-1-2": {
    load: () => Promise.all([import("../../../js/units/u8/text/u8-1-2.js"), import("./u8-1-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u8/u8-1-2-intuition.jsx")),
      see: lazy(() => import("../figures/u8/u8-1-2-see.jsx")),
    },
  },
  "u8-1-3": {
    load: () => Promise.all([import("../../../js/units/u8/text/u8-1-3.js"), import("./u8-1-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u8/u8-1-3-intuition.jsx")),
      see: lazy(() => import("../figures/u8/u8-1-3-see.jsx")),
    },
  },
  "u8-2-1": {
    load: () => Promise.all([import("../../../js/units/u8/text/u8-2-1.js"), import("./u8-2-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u8/u8-2-1-intuition.jsx")),
      see: lazy(() => import("../figures/u8/u8-2-1-see.jsx")),
    },
  },
  "u8-2-2": {
    load: () => Promise.all([import("../../../js/units/u8/text/u8-2-2.js"), import("./u8-2-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u8/u8-2-2-intuition.jsx")),
      see: lazy(() => import("../figures/u8/u8-2-2-see.jsx")),
    },
  },
  "u8-2-3": {
    load: () => Promise.all([import("../../../js/units/u8/text/u8-2-3.js"), import("./u8-2-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u8/u8-2-3-intuition.jsx")),
      see: lazy(() => import("../figures/u8/u8-2-3-see.jsx")),
    },
  },
  "u8-3-1": {
    load: () => Promise.all([import("../../../js/units/u8/text/u8-3-1.js"), import("./u8-3-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u8/u8-3-1-intuition.jsx")),
      see: lazy(() => import("../figures/u8/u8-3-1-see.jsx")),
    },
  },
  "u8-3-2": {
    load: () => Promise.all([import("../../../js/units/u8/text/u8-3-2.js"), import("./u8-3-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u8/u8-3-2-intuition.jsx")),
      see: lazy(() => import("../figures/u8/u8-3-2-see.jsx")),
    },
  },
  "u9-1-1": {
    load: () => Promise.all([import("../../../js/units/u9/text/u9-1-1.js"), import("./u9-1-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u9/u9-1-1-intuition.jsx")),
      see: lazy(() => import("../figures/u9/u9-1-1-see.jsx")),
    },
  },
  "u9-1-2": {
    load: () => Promise.all([import("../../../js/units/u9/text/u9-1-2.js"), import("./u9-1-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u9/u9-1-2-intuition.jsx")),
      see: lazy(() => import("../figures/u9/u9-1-2-see.jsx")),
    },
  },
  "u9-1-3": {
    load: () => Promise.all([import("../../../js/units/u9/text/u9-1-3.js"), import("./u9-1-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u9/u9-1-3-intuition.jsx")),
      see: lazy(() => import("../figures/u9/u9-1-3-see.jsx")),
    },
  },
  "u9-2-1": {
    load: () => Promise.all([import("../../../js/units/u9/text/u9-2-1.js"), import("./u9-2-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u9/u9-2-1-intuition.jsx")),
      see: lazy(() => import("../figures/u9/u9-2-1-see.jsx")),
    },
  },
  "u9-2-2": {
    load: () => Promise.all([import("../../../js/units/u9/text/u9-2-2.js"), import("./u9-2-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u9/u9-2-2-intuition.jsx")),
      see: lazy(() => import("../figures/u9/u9-2-2-see.jsx")),
    },
  },
  "u9-3-1": {
    load: () => Promise.all([import("../../../js/units/u9/text/u9-3-1.js"), import("./u9-3-1.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u9/u9-3-1-intuition.jsx")),
      see: lazy(() => import("../figures/u9/u9-3-1-see.jsx")),
    },
  },
  "u9-3-2": {
    load: () => Promise.all([import("../../../js/units/u9/text/u9-3-2.js"), import("./u9-3-2.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u9/u9-3-2-intuition.jsx")),
      see: lazy(() => import("../figures/u9/u9-3-2-see.jsx")),
    },
  },
  "u9-3-3": {
    load: () => Promise.all([import("../../../js/units/u9/text/u9-3-3.js"), import("./u9-3-3.js")]).then(pair),
    figures: {
      intuition: lazy(() => import("../figures/u9/u9-3-3-intuition.jsx")),
      see: lazy(() => import("../figures/u9/u9-3-3-see.jsx")),
    },
  },
};
