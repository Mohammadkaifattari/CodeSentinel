import { describe, expect, it } from "vitest";
import { extractList } from "./parse-list";

describe("extractList", () => {
  it("reads a bare array", () => {
    expect(extractList([{ id: 1 }, { id: 2 }])).toEqual([{ id: 1 }, { id: 2 }]);
  });

  it("reads a wrapped candidates array", () => {
    expect(
      extractList({ candidates: [{ id: 1 }] }),
    ).toEqual([{ id: 1 }]);
  });

  it("returns empty for invalid shapes", () => {
    expect(extractList(null)).toEqual([]);
    expect(extractList({})).toEqual([]);
    expect(extractList({ candidates: "nope" })).toEqual([]);
  });
});
