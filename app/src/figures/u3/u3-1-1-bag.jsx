import { Matrix } from "../Matrix.jsx";

/** Table under the 3.1.1 Intuition figure: two sentences with the same words in a different order, as a bag of words counts them. */
export default function Bag311({ values }) {
  const { a, b, words, countsA, countsB, same, focus, posA, posB } = values.bag;
  const rows = words.map((w, i) => ({ label: `Count of “${w}”`, cells: [String(countsA[i]), String(countsB[i]), countsA[i] === countsB[i] ? "same" : "different"] }));
  rows.push({ label: `Position of “${focus}”`, cells: [String(posA), String(posB), posA === posB ? "same" : "different"] });
  return (
    <div className="u311-bag" role="group" aria-label="Bag of words for two sentences">
      <Matrix
        caption={`Bag-of-words counts for “${a}” and “${b}”`}
        corner="Measure"
        columns={[`“${a}”`, `“${b}”`, "Compare"]}
        rows={rows}
        highlight={same ? { row: rows.length - 1, col: 2 } : undefined}
      />
    </div>
  );
}
