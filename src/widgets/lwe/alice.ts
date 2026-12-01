/**
 * Alice's key: one small LWE instance (n = 4, q = 97, eight equations) that
 * several figures share, so changing her noise in one updates the others.
 */
import { useSyncExternalStore } from "react";
import { dot, eliminate, mod, randInt, rng } from "./math";

export const Q = 97;
export const N = 4;
export const M = 8;
export const HALF = Math.floor(Q / 2);

export type Key = {
  seed: number;
  /** Noise bound: each e is in [-w, w]. */
  w: number;
  A: number[][];
  s: number[];
  e: number[];
  b: number[];
  /** What Gaussian elimination on equations 1–4 returns. */
  elim: number[] | null;
};

function generate(seed: number, w: number): Key {
  const r = rng(seed);
  let A: number[][];
  let tries = 0;
  do {
    A = Array.from({ length: M }, () =>
      Array.from({ length: N }, () => randInt(r, 0, Q - 1)),
    );
  } while (!eliminate(A, new Array(M).fill(0), Q) && ++tries < 40);
  const s = Array.from({ length: N }, () => randInt(r, 0, Q - 1));
  // Fixed shapes in [-1, 1] that the noise bound scales, so the noise
  // slider stretches the same errors rather than drawing new ones.
  const shape = Array.from({ length: M }, () => {
    let v = 0;
    while (Math.abs(v) < 0.4) v = r() * 2 - 1;
    return v;
  });
  const e = shape.map((v) => Math.round(v * w));
  const b = A.map((row, i) => mod(dot(row, s) + e[i], Q));
  return { seed, w, A, s, e, b, elim: eliminate(A, b, Q) };
}

let key = generate(7, 2);
const listeners = new Set<() => void>();
const set = (next: Key) => {
  key = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const setNoise = (w: number) => set(generate(key.seed, w));
export const newKey = () =>
  set(generate((key.seed * 48271) % 2147483647, key.w));

export const useAlice = () =>
  useSyncExternalStore(
    subscribe,
    () => key,
    () => key,
  );
