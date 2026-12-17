// Unit 8 maths now lives in js/core/interpretability.js; re-exported here so old imports keep working. Only pct is local.
export { sigmoid, deletion, mixRows, logit, limeWeight, subsetCount, dropStats, overallAccuracy, pairGame, shares } from "../../core/interpretability.js";

// 0.5 -> "50%"; shares and rates quoted as percent in prose
export const pct = (x, d = 0) => `${(x * 100).toFixed(d)}%`;
