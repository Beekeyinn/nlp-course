// Shapley core. Pure, no DOM, no imports. Exact: every order of arrival is tried.

// MAX_PLAYERS = 6. 6! = 720 orders; more players throw RangeError (use sampling).

// shapley(players, v) -> { players, none, all, shift, phi[], sum, orders[] }. players: unique string[]; v(members) -> number.
// members keep the order of players; v([]) is the baseline. none = v([]), all = v(players), shift = all - none.

// shapley orders[k] = { order, steps: [{ player, before, after, gain }] }, one per permutation, in index order of players ([a,b] then [b,a]).
// gain = after - before; first before = none; last after = all.

// shapley phi[i] = mean gain of players[i] over all orders. sum(phi) = shift (efficiency).
// A null player (zero gain in every order) gets 0; symmetric players get equal phi.

// occlusion(players, v) -> number[]. v(all) - v(all without i), per player. Needs no baseline; the sum need not equal shift (interactions).

// coalitions(players, v) -> [{ members, value }]. Every subset, smallest first (empty set first), ties in player order.

export const MAX_PLAYERS = 6;

function permutations(xs) {
  if (xs.length <= 1) return [xs.slice()];
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((rest) => [x, ...rest]));
}

function guard(players) {
  if (players.length > MAX_PLAYERS) throw new RangeError(`shapley: at most ${MAX_PLAYERS} players, got ${players.length}`);
  if (new Set(players).size !== players.length) throw new RangeError("shapley: players must be unique");
}

// v memoised by member list: each coalition is asked once
const memoised = (v) => {
  const seen = new Map();
  return (members) => {
    const key = members.join("\u0001");
    if (!seen.has(key)) seen.set(key, v(members));
    return seen.get(key);
  };
};

export function shapley(players, v) {
  guard(players);
  const val = memoised(v);
  const none = val([]);
  const all = val(players.slice());
  const gains = players.map(() => 0);
  const orders = permutations(players).map((order) => {
    const present = new Set();
    let before = none;
    const steps = order.map((player) => {
      present.add(player);
      const after = val(players.filter((p) => present.has(p)));
      const step = { player, before, after, gain: after - before };
      before = after;
      gains[players.indexOf(player)] += step.gain;
      return step;
    });
    return { order, steps };
  });
  const phi = gains.map((g) => g / orders.length);
  return { players: players.slice(), none, all, shift: all - none, phi, sum: phi.reduce((a, b) => a + b, 0), orders };
}

export function occlusion(players, v) {
  guard(players);
  const val = memoised(v);
  const all = val(players.slice());
  return players.map((p) => all - val(players.filter((q) => q !== p)));
}

export function coalitions(players, v) {
  guard(players);
  const val = memoised(v);
  const n = players.length;
  const masks = Array.from({ length: 2 ** n }, (_, m) => m);
  const size = (m) => players.filter((_, i) => m & (1 << i)).length;
  masks.sort((a, b) => size(a) - size(b) || a - b);
  return masks.map((m) => {
    const members = players.filter((_, i) => m & (1 << i));
    return { members, value: val(members) };
  });
}
