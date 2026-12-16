// Grad clipping (3.3.1). scale = tau/norm only when norm > tau, else 1.
// clipByValue cuts each entry, so direction can change.

export const l2Norm = (g) => Math.sqrt(g.reduce((t, x) => t + x * x, 0));

export function clipByNorm(g, tau) {
  const norm = l2Norm(g);
  const didClip = norm > tau;
  const scale = didClip ? tau / norm : 1;
  return { norm, scale, clipped: g.map((x) => x * scale), didClip };
}

export const clipByValue = (g, tau) => g.map((x) => Math.max(-tau, Math.min(tau, x)));
