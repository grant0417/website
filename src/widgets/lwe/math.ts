/** Toy LWE arithmetic shared by the Learning With Errors widgets. */

/** Small seeded generator (mulberry32). */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Whole number in [lo, hi]. */
export const randInt = (r: () => number, lo: number, hi: number) =>
  lo + Math.floor(r() * (hi - lo + 1));

/** x mod q in [0, q). */
export const mod = (x: number, q: number) => ((x % q) + q) % q;

/** x mod q in (-q/2, q/2]: the distance-like view of a value. */
export const centered = (x: number, q: number) => {
  const m = mod(x, q);
  return m > q / 2 ? m - q : m;
};

export const dot = (a: number[], b: number[]) => {
  let t = 0;
  for (let i = 0; i < a.length; i++) t += a[i] * b[i];
  return t;
};

export function modInverse(a: number, q: number) {
  let [t, nt, r, nr] = [0, 1, q, mod(a, q)];
  while (nr) {
    const k = Math.floor(r / nr);
    [t, nt] = [nt, t - k * nt];
    [r, nr] = [nr, r - k * nr];
  }
  return mod(t, q);
}

/**
 * Gaussian elimination mod a prime q on rows off…off+n-1 of A·x = b.
 * Returns null if those rows are dependent.
 */
export function eliminate(A: number[][], b: number[], q: number, off = 0) {
  const n = A[0].length;
  if (A.length < off + n) return null;
  const T = Array.from({ length: n }, (_, i) => [...A[off + i], b[off + i]]);
  for (let col = 0; col < n; col++) {
    let p = -1;
    for (let r = col; r < n; r++)
      if (T[r][col] % q) {
        p = r;
        break;
      }
    if (p < 0) return null;
    [T[col], T[p]] = [T[p], T[col]];
    const inv = modInverse(T[col][col], q);
    const pr = T[col];
    for (let j = col; j <= n; j++) pr[j] = (pr[j] * inv) % q;
    for (let r = 0; r < n; r++) {
      if (r === col || !T[r][col]) continue;
      const f = T[r][col];
      for (let j = col; j <= n; j++) T[r][j] = mod(T[r][j] - f * pr[j], q);
    }
  }
  return T.map((r) => r[n]);
}

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const superscript = (n: number) =>
  String(n).replace(/\d/g, (d) => SUP[Number(d)]);

export const fmt = (n: number) => n.toLocaleString("en-US");

function erfc(z: number) {
  const t = 1 / (1 + 0.3275911 * z);
  return (
    t *
    (0.254829592 +
      t *
        (-0.284496736 +
          t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) *
    Math.exp(-z * z)
  );
}

/**
 * Chance a bit decrypts wrong when Bob sums about half of m rows, each with
 * noise uniform in [-w, w], against a budget of q/4.
 */
export function failureRate(w: number, m: number, q: number) {
  const budget = q / 4;
  if (w === 0) return "zero, but with no noise elimination recovers the key";
  if (m * w < budget)
    return `impossible: even all ${m} rows at ±${w} only add up to ${fmt(m * w)}, inside the ${Math.floor(budget)}-step budget`;
  const sigma = Math.sqrt(((m / 2) * w * (w + 1)) / 3);
  const z = budget / (sigma * Math.SQRT2);
  const lg =
    z < 5
      ? Math.log10(erfc(z))
      : -(z * z) / Math.LN10 - Math.log10(z * Math.sqrt(Math.PI));
  if (lg > -3)
    return `about ${(10 ** lg * 100).toFixed(lg > -1 ? 1 : 2)}% per bit`;
  return `about 1 in 10${superscript(Math.round(-lg))} per bit`;
}
