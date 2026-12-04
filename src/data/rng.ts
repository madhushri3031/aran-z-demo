// Deterministic pseudo-random numbers. Same seed string => same sequence on every load.
// Only erasable TypeScript syntax, so Node can run it directly in unit tests.

export function hash32(text: string): number {
  // FNV-1a, 32-bit.
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export interface Rng {
  next(): number; // [0, 1)
  int(min: number, max: number): number; // inclusive
  float(min: number, max: number, digits?: number): number;
  pick<T>(items: readonly T[]): T;
  weighted<T>(items: readonly T[], weights: readonly number[]): T;
  shuffle<T>(items: readonly T[]): T[];
  chance(p: number): boolean;
  walk(n: number, start: number, drift: number, noise: number, min?: number, max?: number): number[];
  fork(label: string): Rng;
}

export function createRng(seed: string): Rng {
  // sfc32 seeded from four FNV hashes of the seed string.
  let a = hash32(seed + "#a"), b = hash32(seed + "#b"), c = hash32(seed + "#c"), d = hash32(seed + "#d");
  const next = (): number => {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) next(); // warm up

  const rng: Rng = {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    float: (min, max, digits = 1) => Number((min + next() * (max - min)).toFixed(digits)),
    pick: (items) => items[Math.floor(next() * items.length)],
    weighted: (items, weights) => {
      const total = weights.reduce((s, w) => s + w, 0);
      let r = next() * total;
      for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r < 0) return items[i]; }
      return items[items.length - 1];
    },
    shuffle: (items) => {
      const out = items.slice();
      for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
      return out;
    },
    chance: (p) => next() < p,
    walk: (n, start, drift, noise, min = -Infinity, max = Infinity) => {
      const out: number[] = [];
      let v = start;
      for (let i = 0; i < n; i++) {
        v = Math.min(max, Math.max(min, v + drift + (next() * 2 - 1) * noise));
        out.push(Math.round(v * 10) / 10);
      }
      return out;
    },
    fork: (label) => createRng(`${seed}/${label}`),
  };
  return rng;
}
