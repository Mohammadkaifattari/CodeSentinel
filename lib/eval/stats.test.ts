import { describe, expect, it } from "vitest";
import { rank, spearman, pearson } from "./stats";

describe("rank (tie-corrected average ranks)", () => {
  it("assigns sequential ranks without ties", () => {
    expect(rank([10, 20, 30])).toEqual([1, 2, 3]);
  });

  it("assigns average ranks for ties", () => {
    // values: [10, 20, 20, 30] -> ranks [1, 2.5, 2.5, 4]
    expect(rank([10, 20, 20, 30])).toEqual([1, 2.5, 2.5, 4]);
  });

  it("handles a full tie set", () => {
    expect(rank([5, 5, 5])).toEqual([2, 2, 2]);
  });

  it("preserves original index order", () => {
    // input order: 30, 10, 20 -> ranks: 3, 1, 2
    expect(rank([30, 10, 20])).toEqual([3, 1, 2]);
  });
});

describe("pearson", () => {
  it("returns 1 for a perfect positive linear relation", () => {
    expect(pearson([1, 2, 3], [2, 4, 6])).toBeCloseTo(1, 10);
  });

  it("returns -1 for a perfect negative linear relation", () => {
    expect(pearson([1, 2, 3], [3, 2, 1])).toBeCloseTo(-1, 10);
  });

  it("returns 0 for constant input", () => {
    expect(pearson([1, 1, 1], [1, 2, 3])).toBe(0);
  });

  it("returns 0 for empty input", () => {
    expect(pearson([], [])).toBe(0);
  });
});

describe("spearman", () => {
  it("returns 1 for perfectly monotonic data", () => {
    expect(spearman([1, 2, 3, 4, 5], [10, 20, 30, 40, 50])).toBeCloseTo(1, 10);
  });

  it("returns -1 for perfectly inverse monotonic data", () => {
    expect(spearman([1, 2, 3, 4, 5], [50, 40, 30, 20, 10])).toBeCloseTo(-1, 10);
  });

  it("handles ties with tie-corrected ranks", () => {
    // x: [1, 2, 2, 4, 5] -> ranks [1, 2.5, 2.5, 4, 5]
    // y: [5, 4, 3, 2, 1] -> ranks [5, 4, 3, 2, 1]
    // A near-perfect inverse ordering; the tie reduces |rho| slightly below 1.
    const rho = spearman([1, 2, 2, 4, 5], [5, 4, 3, 2, 1]);
    expect(rho).toBeLessThan(0);
    expect(rho).toBeGreaterThan(-1);
  });

  it("returns 0 for constant input", () => {
    expect(spearman([3, 3, 3], [1, 2, 3])).toBe(0);
  });

  it("returns 0 for mismatched lengths", () => {
    expect(spearman([1, 2], [1])).toBe(0);
  });
});
