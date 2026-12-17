// 9.3.1 binding. Takes loaded text subject. Raw numbers top level; f = 4 dp strings, n = trimmed strings.
// Every number from js/core. Patch grids and expert stops are precomputed here so figures print, never compute.
import { activeFraction, patchCount } from "../../../js/core/safety.js";
import { fmtTree } from "./fmt-tree.js";
import { trim4 as plain } from "./u9-shared.js";


const whole = (x, what) => {
  if (!Number.isInteger(x) || x < 1) throw new Error(`u9-3-1: ${what} must be a whole number from 1, got ${String(x)}`);
  return x;
};

// One image cut into whole square patches: patches down, across, and the token count from core.
function cut(height, width, patch) {
  whole(patch, "patch");
  const down = height / patch;
  const across = width / patch;
  if (!Number.isInteger(down) || !Number.isInteger(across)) throw new Error(`u9-3-1: patch ${patch} does not divide ${height} x ${width}`);
  const count = patchCount(height, width, patch);
  if (count !== down * across) throw new Error(`u9-3-1: patchCount ${count} disagrees with ${down} x ${across}`);
  return { down, across, count };
}

export function bind(subject) {
  const D = subject.data;
  const { height, width, patch, images } = D.patches;
  const { experts, topK } = D.moe;
  const { sides, patches, maxImages } = D.explore;

  const one = cut(height, width, patch);
  whole(images, "images");
  whole(experts, "experts");
  if (!Number.isInteger(topK) || topK < 1 || topK > experts) throw new Error(`u9-3-1: topK ${topK} must be a whole number from 1 to ${experts}`);
  const fraction = activeFraction(topK, experts);

  // Intuition grid: cells[side][patch] = { perSide, count, totals[images - 1] }. Squares only.
  const sideAt = sides.indexOf(height);
  const patchAt = patches.indexOf(patch);
  if (height !== width) throw new Error(`u9-3-1: the explorer draws square images, got ${height} x ${width}`);
  if (sideAt < 0 || patchAt < 0 || images > maxImages) throw new Error(`u9-3-1: worked image ${height}, patch ${patch}, ${images} images must sit on the explore stops`);
  const cells = sides.map((s) =>
    patches.map((p) => {
      const c = cut(s, s, p);
      return { perSide: c.down, count: c.count, totals: Array.from({ length: maxImages }, (_, i) => c.count * (i + 1)) };
    }),
  );
  const maxTotal = Math.max(...cells.flat().flatMap((c) => c.totals));

  // Experts: stops[k - 1] = top-k of the experts, through core.
  const stops = Array.from({ length: experts }, (_, i) => {
    const f = activeFraction(i + 1, experts);
    return { k: i + 1, fraction: f, text: `${i + 1} / ${experts} = ${plain(f)}` };
  });

  // Compute question: the alternative image, and the mistake behind each wrong option.
  const A = D.altPatches;
  const altCut = cut(A.height, A.width, A.patch);
  const alt = {
    perHeight: altCut.down,
    perWidth: altCut.across,
    count: altCut.count,
    heightTwice: patchCount(A.height, A.height, A.patch),
    widthTwice: patchCount(A.width, A.width, A.patch),
    added: altCut.down + altCut.across,
  };

  const raw = {
    img: { height, width, patch, images },
    perSide: { h: one.down, w: one.across },
    perImage: one.count,
    total: one.count * images,
    moe: { experts, topK, fraction },
    question: D.question,
    alt,
  };

  return {
    values: {
      ...raw,
      grid: { sides, patches, maxImages, maxTotal, cells, start: { side: sideAt, patch: patchAt, images } },
      experts: { count: experts, stops, start: topK },
      f: fmtTree(raw),
      n: fmtTree(raw, { format: plain }),
    },
    compute: {
      input: { height: A.height, width: A.width, patch: A.patch },
      options: [alt.heightTwice, alt.count, alt.widthTwice, alt.added],
      optionKeys: ["heightTwice", "count", "widthTwice", "added"],
      labels: { height: "image height in pixels", width: "image width in pixels", patch: "patch side in pixels" },
    },
  };
}
