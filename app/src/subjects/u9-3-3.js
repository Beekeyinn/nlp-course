// 9.3.3 binding. Takes loaded text subject. Raw numbers top level; f = 4 dp strings, n = trimmed strings.
// Every number from js/core. Rates per type and pooled come from one pooledRate call.
import { pooledRate } from "../../../js/core/safety.js";
import { fmtTree } from "./fmt-tree.js";
import { trim4 as plain } from "./u9-shared.js";


// Counts per task type -> totals, rate per type, pooled rate, mean of rates.
function split(types) {
  const p = pooledRate(types.map((t) => ({ k: t.helpful, n: t.total })));
  return {
    helpful: types.reduce((a, t) => a + t.helpful, 0),
    total: types.reduce((a, t) => a + t.total, 0),
    overall: p.overall,
    meanOfRates: p.meanOfRates,
    byType: types.map((t, i) => ({ name: t.name, helpful: t.helpful, total: t.total, rate: p.byGroup[i] })),
  };
}

export function bind(subject) {
  const D = subject.data;
  const worked = split(D.byType);
  // Split must add up to the worked totals of data.ratings.
  if (worked.helpful !== D.ratings.helpful || worked.total !== D.ratings.total) {
    throw new Error(`u9-3-3: data.byType adds to ${worked.helpful} of ${worked.total}, not ${D.ratings.helpful} of ${D.ratings.total}`);
  }
  const alt = split(D.altByType);
  const [routine, sensitive] = alt.byType;

  const raw = { ...worked, typeCount: D.byType.length, alt };

  return {
    values: { ...raw, n: fmtTree(raw, { format: plain }), f: fmtTree(raw) },
    compute: {
      input: { routineHelpful: routine.helpful, routineTotal: routine.total, sensitiveHelpful: sensitive.helpful, sensitiveTotal: sensitive.total },
      // Key: pooled. Wrong: mean of rates; sensitive alone; routine alone.
      options: [alt.overall, alt.meanOfRates, sensitive.rate, routine.rate],
      optionKeys: ["overall", "meanOfRates", "sensitiveOnly", "routineOnly"],
      labels: {
        routineHelpful: "routine answers rated helpful",
        routineTotal: "routine answers rated",
        sensitiveHelpful: "sensitive answers rated helpful",
        sensitiveTotal: "sensitive answers rated",
      },
    },
  };
}
