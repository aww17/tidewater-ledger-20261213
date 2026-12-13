// Deterministic randomness: one seeded stream derives every other stream, so the same URL seed
// gives the same day every load (and the same screenshot frame). Streams are separate so that, say,
// the ambient water bubbles never shift what the fish decide to bite.

export function mulberry32(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A labelled stream off `seed`: cheap, stable, and independent of the order streams are made. */
export function stream(seed, label) {
  let h = 2166136261 ^ (seed | 0);
  for (let i = 0; i < label.length; i += 1) {
    h ^= label.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return mulberry32(h);
}

/** A gaussian (Box-Muller) clamped to about two standard deviations, for believable weights. */
export function randBell(random, lo, hi) {
  const u = Math.max(1e-6, random());
  const v = random();
  const g = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  const mid = (lo + hi) / 2;
  const half = (hi - lo) / 2;
  return mid + Math.max(-1.8, Math.min(1.8, g)) * half * 0.5;
}
