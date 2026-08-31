/**
 * Rank correlation stats, written from scratch. No jStat, no scipy.
 *
 * Implements tie-corrected Spearman rank correlation (rho). Tested against
 * hand-computed fixtures in the unit tests.
 */

/** Assign fractional (average) ranks to an array of values, handling ties. */
export function rank(values: number[]): number[] {
  const indexed = values.map((v, i) => ({ v, i }));
  indexed.sort((a, b) => a.v - b.v);

  const ranks: number[] = new Array(values.length);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) j++;
    const avg = (i + j) / 2 + 1; // average 1-based rank
    for (let k = i; k <= j; k++) ranks[indexed[k].i] = avg;
    i = j + 1;
  }
  return ranks;
}

/** Pearson correlation coefficient. Returns 0 when undefined (constant input). */
export function pearson(x: number[], y: number[]): number {
  if (x.length !== y.length || x.length === 0) return 0;
  const n = x.length;
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const a = x[i] - mx;
    const b = y[i] - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  }
  const denom = Math.sqrt(dx * dy);
  if (denom === 0) return 0;
  return num / denom;
}

/**
 * Spearman's rank correlation coefficient, tie-corrected via average ranks.
 * Returns a value in [-1, 1]. When either input is constant, returns 0.
 */
export function spearman(x: number[], y: number[]): number {
  if (x.length !== y.length || x.length === 0) return 0;
  const rx = rank(x);
  const ry = rank(y);
  return pearson(rx, ry);
}
