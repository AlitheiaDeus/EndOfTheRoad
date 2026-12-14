/**
 * Seedable deterministic PRNG (Mulberry32) advancing state.rngState in place.
 * Guarantees reproducible runs and JSON-serializable state.
 */
export function nextFloat(state) {
  let t = (state.rngState = (state.rngState + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function nextInt(state, min, max) {
  if (max <= min) return min;
  return min + Math.floor(nextFloat(state) * (max - min + 1));
}

export function pick(state, arr) {
  if (!arr || arr.length === 0) return null;
  return arr[Math.floor(nextFloat(state) * arr.length)];
}

export function shuffle(state, arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(nextFloat(state) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
